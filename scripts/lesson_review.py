"""Local evidence for lesson work. No network, model calls, git changes or publishing."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ("app/src/data", "app/src/study-light/examples", "anki/cards", "labs", "case-studies")


def tracked(path):
    return any(path.startswith(folder + "/") for folder in SOURCES) and path.endswith(
        (".ts", ".tsx", ".json", ".md", ".css", ".svg")
    )


def snapshot():
    return {
        p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
        for folder in SOURCES for p in (ROOT / folder).rglob("*")
        if p.is_file() and not p.is_symlink() and tracked(p.relative_to(ROOT).as_posix())
    }


def directory(key):
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,120}", key):
        raise ValueError("作業IDが不正です")
    return ROOT / "local" / "learning" / key


def begin(key):
    d = directory(key)
    d.mkdir(parents=True, exist_ok=True)
    if not (d / "before.json").exists():
        (d / "before.json").write_text(json.dumps(snapshot()))
    return d


def present(path):
    return path.is_file() and path.read_text().strip() not in ("", "TODO", "TBD")


def check(key, text_only=False):
    d = directory(key)
    before = d / "before.json"
    if not before.exists():
        raise ValueError("作業IDを確認してください。開始記録がありません")
    now = snapshot()
    receipt = d / "checked.json"
    base = json.loads((receipt if receipt.exists() else before).read_text())
    changed = sorted(k for k in now.keys() | base.keys() if now.get(k) != base.get(k))
    plan = d / "plan.md"
    if not present(plan):
        raise ValueError("plan.md に設計判断または軽微な保守の対象と理由を記録してください")
    maintenance = plan.read_text().splitlines()[0].strip() == "# 保守"
    if maintenance and not "".join(plan.read_text().splitlines()[1:]).strip():
        raise ValueError("保守の理由がありません")
    if maintenance and any(k not in plan.read_text() for k in changed):
        raise ValueError("保守対象の変更ファイルをすべて plan.md に相対パスで記載してください")
    if maintenance and any(k not in base or k not in now for k in changed):
        raise ValueError("教材ファイルの新規作成・削除は保守扱いにできません")
    visual = any(k.startswith("app/src/study-light/examples/") for k in changed)
    if not maintenance:
        if visual and text_only:
            raise ValueError("図解の実装が変わったため読図が必要です")
        plan_mtime = plan.stat().st_mtime_ns
        edited = max([plan_mtime] + [
            (ROOT / k).stat().st_mtime_ns for k in changed if (ROOT / k).is_file()
        ])
        if not text_only:
            shots = [p for p in d.glob("blind-*.png") if p.is_file() and
                     p.stat().st_mtime_ns >= plan_mtime and p.read_bytes().startswith(b"\x89PNG\r\n\x1a\n")]
            if not shots:
                raise ValueError("説明文を隠した読図用画像 blind-*.png がありません")
        readers = {p.stem: p.stat().st_mtime_ns for p in d.glob("*.reader")}
        evidence = ["content.md"] if text_only else ["blind.md", "content.md"]
        for name in evidence:
            p = d / name
            if not present(p) or p.stat().st_mtime_ns < plan_mtime:
                raise ValueError(f"{name} が未作成または今回の計画より古いです。初見検証を記録してください")
            if (d / "antigravity").exists():
                result = p.read_text()
                matches = [rid for rid, started in readers.items()
                           if rid in result and plan_mtime <= started <= p.stat().st_mtime_ns]
                if len(matches) != 1:
                    raise ValueError(f"{name} に今回の制作で起動した新規 lesson-reader の会話IDを記録してください")
                started = readers.pop(matches[0])
                if name == "blind.md" and not any(s.stat().st_mtime_ns <= started for s in shots):
                    raise ValueError("画像を用意した後に読図を依頼してください")
        review = d / "review.md"
        latest = max([edited] + [(d / n).stat().st_mtime_ns for n in evidence])
        if (not present(review) or review.stat().st_mtime_ns < latest
                or review.read_text().strip().splitlines()[-1] != "学習者確認待ち"):
            raise ValueError("変更箇所の確認結果を review.md に残し、最終行に「学習者確認待ち」と記してください")
    (d / "checked.json").write_text(json.dumps(now))
    if maintenance:
        print("保守記録を確認しました。")
    else:
        print("記録を確認しました。学習者未確認（合否は学習後の本人の確認・作図・実測で判断してください）。")
    print(*changed, sep="\n")


def hook(event):
    kind = event["hookEventName"]
    key = event.get("rootConversationId") or event["conversationId"]
    path = f"local/learning/{key}"
    if kind == "PreToolUse":
        target = event["toolCall"]["args"].get("Path", "")
        file = (Path(event.get("cwd") or ROOT) / target).resolve()
        if file.is_relative_to(ROOT) and tracked(file.relative_to(ROOT).as_posix()):
            d = begin(key)
            plan = d / "plan.md"
            checked = d / "checked.json"
            if not present(plan) or (checked.exists() and plan.stat().st_mtime_ns <= checked.stat().st_mtime_ns):
                return {"decision": "deny", "reason": f"先に LEARNING_DESIGN.md を読み、{path}/plan.md を今回の設計に更新してください。誤字等は # 保守 と対象パス・理由だけで可。"}
        return {"decision": "allow"}
    if key != event["conversationId"]:
        return {}
    if kind == "SessionStart":
        (begin(key) / "antigravity").touch()
        msg = f"教材制作時の作業IDは {key}。設計は {path}/plan.md に保存。教材外の作業は対象外。"
        return {"injectSteps": [{"systemMessage": {"systemMessage": msg}}]}
    if kind == "PostToolUse":
        # Keep only reviewer IDs, never prompts, answers or conversation transcripts.
        args = event["toolCall"]["args"]
        specs = args.get("Subagents") or [args]
        ids = re.findall(r'"conversationId"\s*:\s*"([\da-fA-F-]{36})"', str(event.get("result", "")))
        if not event.get("error") and len(specs) == len(ids):
            for spec, rid in zip(specs, ids):
                if spec.get("TypeName") == "lesson-reader":
                    (begin(key) / (rid + ".reader")).touch()
        return {}
    if (kind == "Stop" and event.get("fullyIdle") and not event.get("continuationActive")
            and not event.get("executionNum") and event.get("terminationReason") in ("NO_TOOL_CALL", "TERMINAL_STEP_TYPE")):
        d = directory(key)
        record = d / "checked.json"
        if not record.exists():
            record = d / "before.json"
        if record.exists() and json.loads(record.read_text()) != snapshot():
            return {"decision": "continue", "reason": (
                f"教材に未検証の差分があります。自分の変更なら LEARNING_DESIGN.md に沿って検証し、"
                f"python3 scripts/lesson_review.py check {key} を実行してください。"
                "他者の変更、ユーザーによる中断、検証不能時は作業を広げず未確認の範囲を伝えて終了してください。")}
    return {"decision": "stop"} if kind == "Stop" else {}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("start")
    commands.add_parser("hook")
    verify = commands.add_parser("check")
    verify.add_argument("key")
    verify.add_argument("--text-only", action="store_true")
    args = parser.parse_args()
    try:
        if args.command == "hook":
            print(json.dumps(hook(json.load(sys.stdin)), ensure_ascii=False))
        elif args.command == "start":
            print(begin(uuid.uuid4().hex).name)
        else:
            check(args.key, args.text_only)
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(str(exc))
