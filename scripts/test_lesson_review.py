"""Run with python3 -B -m unittest discover -s scripts -p test_lesson_review.py."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import lesson_review as gate


class LessonReviewTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        mock = patch.object(gate, "ROOT", self.root)
        mock.start()
        self.addCleanup(mock.stop)
        self.file = self.root / "app/src/study-light/examples/Diagram.tsx"
        self.file.parent.mkdir(parents=True)
        self.file.write_text("preexisting user work")
        self.key = "course"
        self.d = gate.directory(self.key)
        self.event("SessionStart")

    def event(self, kind, **args):
        return gate.hook(dict(hookEventName=kind, conversationId=self.key, **args))

    def edit(self, path):
        return self.event("PreToolUse", toolCall={"args": {"Path": str(path)}})["decision"]

    def stop(self, **kwargs):
        return self.event("Stop", fullyIdle=True, terminationReason="NO_TOOL_CALL", **kwargs)["decision"]

    def reader(self, rid):
        self.event("PostToolUse", toolCall={"args": {"TypeName": "lesson-reader"}},
                   result='{"conversationId": "' + rid + '"}')

    def test_pre_edit_and_unrelated(self):
        self.assertEqual(self.edit(self.file), "deny")
        self.assertEqual(self.edit("PROGRESS.md"), "allow")
        self.assertEqual(self.edit(self.d / "plan.md"), "allow")
        (self.d / "plan.md").write_text("予測する参照と根拠")
        self.assertEqual(self.edit(self.file), "allow")
        self.assertEqual(self.stop(), "stop")

    def test_shell_change_and_resume(self):
        self.file.write_text("new graph")
        self.assertEqual(self.stop(), "continue")
        self.assertEqual(self.stop(continuationActive=True), "stop")
        self.assertEqual(self.event("Stop", fullyIdle=True, terminationReason="USER_CANCELED")["decision"], "stop")
        self.assertEqual(self.event("Stop", rootConversationId="parent"), {})

    def test_independent_and_current(self):
        (self.d / "plan.md").write_text("タグと固定参照を区別できるか")
        self.file.write_text("edited")
        with self.assertRaisesRegex(ValueError, "読図"):
            gate.check(self.key, text_only=True)
        with self.assertRaisesRegex(ValueError, "png"):
            gate.check(self.key)
        (self.d / "blind-01.png").write_bytes(b"\x89PNG\r\n\x1a\n")
        a, b = "a" * 36, "b" * 36
        self.reader(a)
        (self.d / "blind.md").write_text(a + " 一方の参照のみ移動")
        (self.d / "content.md").write_text(a + " 誤答の理由")
        with self.assertRaisesRegex(ValueError, "会話ID"):
            gate.check(self.key)
        self.reader(b)
        (self.d / "content.md").write_text(b + " 誤答の理由")
        with self.assertRaisesRegex(ValueError, "学習者確認待ち"):
            gate.check(self.key)
        (self.d / "review.md").write_text("指摘反映済み\n判定 OK")
        with self.assertRaisesRegex(ValueError, "学習者確認待ち"):
            gate.check(self.key)
        (self.d / "review.md").write_text("指摘反映済み\n学習者確認待ち")
        gate.check(self.key)
        self.assertEqual(self.stop(), "stop")
        self.assertEqual(self.edit(self.file), "deny")

    def test_partial_recheck_after_edit(self):
        (self.d / "plan.md").write_text("到達点と未見の問い")
        self.file.write_text("v1")
        (self.d / "blind-01.png").write_bytes(b"\x89PNG\r\n\x1a\n")
        a, b = "c" * 36, "d" * 36
        self.reader(a)
        (self.d / "blind.md").write_text(a + " 読図観察")
        self.reader(b)
        (self.d / "content.md").write_text(b + " 閲覧順の観察")
        # Fix after initial pass: no need to spawn 2 new readers, but review.md must be newer than the edit.
        self.file.write_text("v2")
        (self.d / "review.md").write_text("v1 確認\n学習者確認待ち")
        os.utime(self.d / "review.md", (1, 1))
        with self.assertRaisesRegex(ValueError, "学習者確認待ち"):
            gate.check(self.key)
        (self.d / "review.md").write_text("v2 の変更箇所を確認\n学習者確認待ち")
        gate.check(self.key)

    def test_next_plan_requires_fresh_evidence(self):
        (self.d / "plan.md").write_text("第1回")
        self.file.write_text("v1")
        (self.d / "blind-01.png").write_bytes(b"\x89PNG\r\n\x1a\n")
        a, b = "e" * 36, "f" * 36
        self.reader(a)
        (self.d / "blind.md").write_text(a + " 観察")
        self.reader(b)
        (self.d / "content.md").write_text(b + " 観察")
        (self.d / "review.md").write_text("確認\n学習者確認待ち")
        gate.check(self.key)
        # Start a second task in the same conversation
        (self.d / "plan.md").write_text("第2回")
        self.file.write_text("v2")
        os.utime(self.d / "blind-01.png", (1, 1))
        with self.assertRaisesRegex(ValueError, "png"):
            gate.check(self.key)

    def test_maintenance_scoped(self):
        plan = self.d / "plan.md"
        plan.write_text("# 保守\nリンクの修正")
        self.file.write_text("typo fix")
        with self.assertRaisesRegex(ValueError, "対象"):
            gate.check(self.key)
        plan.write_text("# 保守\napp/src/study-light/examples/Diagram.tsx 誤字修正")
        gate.check(self.key)
        self.assertEqual(self.stop(), "stop")

    def test_new_lesson_is_not_maintenance(self):
        (self.d / "plan.md").write_text("# 保守\napp/src/data/week05.ts 追加")
        new = self.root / "app/src/data/week05.ts"
        new.parent.mkdir(parents=True)
        new.write_text("new lesson")
        with self.assertRaisesRegex(ValueError, "新規作成"):
            gate.check(self.key)

    def test_standalone_text(self):
        d = gate.begin("manual")
        (d / "plan.md").write_text("新しい問題で検証")
        (d / "content.md").write_text("別環境の読者による確認")
        (d / "review.md").write_text("解説を照合\n学習者確認待ち")
        gate.check("manual", text_only=True)
        with self.assertRaises(ValueError):
            gate.directory("../invalid")
