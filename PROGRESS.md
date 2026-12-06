# 学習進捗

## Last Session

- 日付：2026-12-06
- 実績：
  - **第3週（Cloud Storage 版管理・Firestore 参照先分離・Cloud Tasks 再試行と冪等性・Cloud Scheduler 定期起動）の 4 ステップ定着ループ（Web 学習・事前予測・手書き作図添削・個人サンドボックス実測・後片付け・メモなし音声説明）を完了した。**
  - **UI・演習ルールの改善反映**：
    - Web アプリの「図解」タブでストーリーを一番上（既定で展開・折りたたみ可）へ移動（[Shell.tsx](app/src/study-light/ui/Shell.tsx)・[extras.css](app/src/study-light/extras.css)）。
    - 手書き作図の過密さを解消するため、[labs/README.md](labs/README.md) の Step 2 を「1 枚 1 テーマ（iPad 縦 1 面・箱 4〜5 個まで）の手書き＋階層・比較軸は穴埋め形式」へ改訂。
    - 実機観測で踏んだ IAM 反映遅延と Cloud Scheduler 作成直後の未試行挙動を [week03.ts](app/src/data/week03.ts) のラボ観測メモへ反映。
  - **第4週教材と認証・ID 基盤 1 枚整理の作成・デプロイ**：
    - 第3週振り返りの 4 方針（① 冒頭の認証・ID 基盤 1 枚整理［3 軸対比表＋穴埋め 6 問］、② 主体とトークンの 2 行定型フォーマット、③ 1 枚 1 テーマ手書き＋過密論点の穴埋め分業＆ラボコマンドのローカル／GCP 操作注釈、④ Anki 運用判断の第4週完了時マイルストーン明記）を反映した第4週 5 単元（[week04.ts](app/src/data/week04.ts)・[Week4Patterns.tsx](app/src/study-light/examples/Week4Patterns.tsx)）と Anki カード 16 枚（[week04.json](anki/cards/week04.json)）を作成し、本番ビルド・PC/モバイル検証を経て GitHub Pages へ反映。
  - **第3週マイルストーン（Anki 運用判断）**：未着手で判断材料が足りないため、第4週完了時（第1段階の締め）へ持ち越し。
- 学習・演習の実測：
  - **事前予測（3 問）**：Q1（`generation` 指定で `v1` 返却／Soft Delete 7 日との違い）・Q2（`2xx` 以外で再試行／タスク名はキュー二重登録防止のみ／ワーカー＋Firestore 側で冪等性）・Q3（既定 UTC で `0 2 * * *` は JST 11:00／サービス＝OIDC・ジョブ API＝OAuth）の 3 問とも本質が予測と一致。
  - **手書き作図で修正した点**：① Cloud Tasks の受け先ワーカーは Cloud Run ジョブではなく **Cloud Run サービス**（処理完了・重複確認後に `200`/`204` を返す）、② `roles/run.invoker` を付ける相手はサービスエージェントではなく **起動用 SA**、③ Firestore には冪等性状態管理に加えて **GCS スナップショットの参照ポインタ** の役割がある点、④ Tasks ワーカー（Service / OIDC）と夜間バッチ（Job / OAuth）の分離。
  - **個人サンドボックスでの実測（ラボ専用 `w3-*` / `week03-*` で実施）**：
    - **GCS 版管理・Soft Delete**：`versioning_enabled: true` と `soft_delete_policy.retentionDurationSeconds: '604800'`（既定 7 日）が別枠で有効化され、バケット更新で `metageneration: 2` を確認。
    - **参照ポインタ分離**：`v1` → `v2` 上書き後、Firestore `pointers/active_snapshot` の世代指定（`#generation`）で `v1`（返品期限は14日）、名前のみで `v2`（返品期限は30日）を読み分け確認。
    - **Cloud Tasks 二重登録防止・IAM 反映遅延・指数バックオフ・冪等性**：
      - 同名タスク 2 回目投入 → `ALREADY_EXISTS`（第 1 段階防御）。
      - `roles/run.invoker` 付与から約 1 分間は入口で `403`（`PERMISSION_DENIED`）が返り、Cloud Tasks が `5s → 10s` の指数バックオフで再試行し、3 回目で IAM が反映されて入口通過 → `recorded_then_failed 500` を観測（`403` も `maxAttempts=3` にカウントされる実測）。
      - IAM 反映後の `req2` 投入 → 初回 `recorded_then_failed 500`（Firestore 書き込み）→ 5 秒後に再試行 `already_recorded 204`（`Conflict` で二重処理停止、Firestore の `createTime` / `updateTime` は初回のまま 1 件のみ）。
    - **Cloud Scheduler**：`Asia/Tokyo`・`0 2 * * *` で `scheduleTime` が UTC `17:00:00Z`（JST 翌朝 02:00）になることを確認。作成直後の `run` は `status.code: -1`（未試行）となったが、`resume` → 再度 `run` で `status: {}`・`POST 204`・`scheduler_trigger_received` を観測後に `pause`。
  - **後片付け状況**：ラボ専用の Scheduler ジョブ・Cloud Tasks キュー・Cloud Run ワーカー・Firestore DB・GCS バケット（全世代込み）・プロジェクト IAM バインディング・専用 SA 3 つ・Artifact Registry のラボ用コンテナイメージをすべて削除完了（`week01-manual-api` は継続演習用に残置）。
- 気づき・今後の課題：
  - 第1週で学んだ基盤概念（**自分で作るサービスアカウント vs Google 管理のサービスエージェント**、**ADC はトークン不要ではなく自動取得する仕組み**、**OIDC ID トークン＝宛先付き身分証 vs OAuth アクセストークン＝Google API 用入館証**）の解像度が不足していたことに気づいた。第4週に進む前にここを 1 枚で固めておくと第4週以降の理解負荷が下がる。
  - Cloud Scheduler の前回ジョブ未完了時の挙動（既定では止まらず重複起動するため、必要ならアプリ側で排他制御）と、Cloud Tasks（1対1・宛先明示） vs Pub/Sub（1対多・疎結合、Push/Pull 両対応）の軸を整理した。

## Current State

- 対象：PCA。受験日は未定。
- 現在地：第3週の学習・作図・実測・後片付け・音声説明まで完了（[完了条件](CHECKLIST.md) の第3週項目をチェック済み）。認証・ID 基盤の 1 枚整理を含む第4週教材（Cloud Build・Logging・Monitoring・リリース検証）を作成・デプロイ済み。次は第4週の学習・演習・実測へ進む。
- 週あたりの学習時間：4〜6時間を仮置き。
- 既知の重点：実行とデプロイと裏方の ID 区分（SA vs サービスエージェント／OIDC vs OAuth）、ネットワーク、障害時の判断。
- [完了条件](CHECKLIST.md)

## Next Session Should

1. **第4週 Part 0（認証・ID 基盤の 1 枚整理）の確認**：3 軸対比表と穴埋め 6 問で、ユーザー管理 SA vs サービスエージェント・ADC 自動取得・OIDC vs OAuth を固める。
2. **第4週の学習・演習・実測（Part 1〜4）**：事前予測 3 問 → 1 枚 1 テーマ手書き（5 箱）＋穴埋め 6 問 → サンドボックス実測（専用ビルド SA・入口 403 vs アプリ 500 切り分け・ログベースメトリクス・切り戻し復旧観測）→ 音声説明まで完了する。
3. **（第4週完了時マイルストーン）Anki 運用の判断**：第1段階（1〜4週）の総仕上げとして、`anki/` の継続・形式変更・休止をまとめて判断し記録する。

## Past Sessions

### 2026-11-29（第2週：Cloud Run リビジョン・スケール・Artifact Registry 完了＆第3週教材作成）
- 第2週のアプリ学習・事前予測（5 問）・手書き作図添削・個人サンドボックス実測（0% デプロイ・`--tag=ver2`・カナリア 90/10・再ビルドなしロールバック 4 秒・`@sha256:` 固定参照・設定変更による新リビジョン生成）と未撮影スクショ 2 枚反映を完了（第2週 Step 4 音声説明のみ未実施）。
- 認知特性ベースの 7 ルールを [app/DESIGN_SYSTEM.md](app/DESIGN_SYSTEM.md) へ反映し、第3週の Web アプリ教材と Anki カード 16 枚を作成・レビュー完了。

### 2026-11-28（第1週：IAM と Cloud Run 完了）
- 読解・作図・ハンズオン観測・口頭説明を完了し、第2週以降の教材設計基準を [app/DESIGN_SYSTEM.md](app/DESIGN_SYSTEM.md) と [labs/README.md](labs/README.md) へ確定。
- 事前予測 3 問すべて実測と一致。認証なし `GET /read` → 入口 403（HTML）、ID トークン付き `GET /read` → 200（ADC 短命トークン）、`POST /write` → 403（`storage.objects.create` 不足）。
- 詰まった点：`gcloud run deploy --source .` 時に裏側の Cloud Build ビルド用デフォルト SA に権限不足 → `roles/run.builder` と `roles/serviceusage.serviceUsageConsumer` を付与して解決。

## Context the Next Session Needs

- [ロードマップ](ROADMAP.md)の第4週（＋第1〜3週の認証・ID 基盤のミニ補強）。
- 公式教材リンクは[トップページ](README.md)。
- 用語を知っていること、説明できること、実際に観測したことを区別する。
- 次回以降は日付、学習時間、やったこと、観測結果、疑問、次回の一手を追記する。
