# 学習進捗

## Last Session

- 日付：2026-11-29
- 実績：
  - 第2週（Cloud Run のサービス／ジョブ、リビジョン、スケール、Artifact Registry）のアプリ学習・事前予測・手書き作図添削・個人サンドボックス実測を完了した。
  - Week 2 未撮影の GCP Console スクショ 2 枚（[w02-p2-cloud-run-revisions.png](app/public/screenshots/week02/w02-p2-cloud-run-revisions.png)・[w02-p4-artifact-registry.png](app/public/screenshots/week02/w02-p4-artifact-registry.png)）を DOM マスク済みビューポートで保存し、[app/src/data/week02.ts](app/src/data/week02.ts) へ組み込んで本番ビルドを通した（実機確認を踏まえ `--tag=v2` → `--tag=ver2` へ教材コマンドも修正）。
  - **第2週振り返り＆第3週以降の制作基準アップデート**：Study Light 移行による読みやすさ向上を確認したうえで、Week 1・Week 2 実測＆疑問ログから見えた認知特性（時間軸フェーズの切り分け／横の箱境界と縦の入れ子／既定値・上限・厳密な発動条件／一段下の基礎語と似た 2 語の対比／よくある疑問・境界ケースの先回り Q&A）を [app/DESIGN_SYSTEM.md](app/DESIGN_SYSTEM.md) に「認知特性ベースの 7 ルール」として正式反映（長文 OK を解禁し、旧 3 ペイン記述も Study Light 基準へ整理）。
  - **第3週教材の作成・レビュー・デプロイ準備**：改訂 7 ルールに沿って第3週（Cloud Storage の版管理・Firestore・Cloud Tasks・Cloud Scheduler）の Web アプリ教材（Part 0〜4・図解・用語集 16 語・ラボ）と Anki カード 16 枚（[anki/cards/week03.json](anki/cards/week03.json)）を作成し、日本語表現・UI・ビルド・画面検証まで完了した。
  - **未実施**：第2週 Step 4（メモなし音声説明）は今回未実施。
- 学習・演習の実測：
  - **事前予測（5 問）**：Q1（0% デプロイ＆タグ URL の入口 403）・Q2（再ビルドなしロールバック＆処理中リクエスト完走）・Q3（不変 `@sha256:` ダイジェスト参照）は予想と実測が一致。Q4（`--max-instances` / `--concurrency` 変更で既存上書きではなく新リビジョンが 1 つ生成される点）と Q5（`$PORT` 未待ち受けの失敗はビルドではなく `Creating Revision` の Startup Probe 段階である点）を整理・実測で定着させた。
  - **作図で修正した点**：Builder SA と Service Agent（pull 主体）の分離は初回から描けていた。追加で「起動トリガー（Client / Cloud Scheduler の `roles/run.invoker`）」と「実行時 SA（Service / Job それぞれのデータ権限）」の分離、入口認証（Invoker 関門）、リビジョン（版）の中にインスタンス（稼働台数 0〜`max-instances`）が伸縮する入れ子構造、Job の並列タスク（Execution → Task → `exit 0`）を整理。
  - **個人サンドボックスでの実測（既存 `week01-manual-api` を継続）**：
    - 安定版 `v1`（200 OK）をデプロイ後、不具合版 `v2`（意図的 500）を `--no-traffic --tag=ver2` で 0% デプロイ。
    - 本番 URL（認証あり）→ `v1`（`200`）／タグ URL（認証なし）→ `403`（HTML・入口 IAM 停止）／タグ URL（認証あり）→ `v2`（`500`・Startup Probe 通過でも業務 500 になり得ることを確認）。
    - カナリア配信（`v1=90% / ver2=10%`）：再ビルドなし（`Routing traffic` のみ）約 3.8 秒で切替。30 回アクセスで `v1 (200)` 25 件・`v2 (500)` 5 件を観測。
    - ロールバック（`v1=100%`）：再ビルドなし約 4.0 秒で切替。直後の 20 回アクセスすべて `v1 (200)` に即時復旧。
    - Artifact Registry 確認：3 回のビルドで 3 つの固有 `sha256` ダイジェストが生成され、`latest` タグは最新 1 件のみへ貼り替わっていた一方、Cloud Run の各リビジョンは固有の `@sha256:...` で固定参照していることを突き合わせ確認。
    - 設定階層の実測：`--max-instances=2 --concurrency=40 --no-traffic` 更新でコンテナ再ビルドなしのまま同ダイジェストを参照する新リビジョン（`concurrency=40`）が 1 つ生成されることを観測。
  - **気づき**：`gcloud <サービス> <リソース> <操作>`（例：`gcloud run services update`）と IAM 権限（`service.resource.verb`）が同じリソース階層構造になっている点を掴んだ。
  - **後片付け状況**：`v1` が 100%・`min-instances=0`（スケール・トゥ・ゼロでアイドル課金なし）の状態で、第3週以降の継続演習用に残置。
- 詰まった点：
  - `--tag=v2` を指定したところ、`Validating configuration` 段階で `must be at least 3 characters long` エラーになった → Cloud Run のリビジョンタグは 3 文字以上（`--tag=ver2` 等）が必須であることを実測し、教材も修正した。

## Current State

- 対象：PCA。受験日は未定。
- 現在地：第2週の学習・作図・実測・スクショ反映まで完了（メモなし音声説明のみ残）。第3週（Cloud Storage の版、Firestore、Cloud Tasks、Cloud Scheduler）の Web アプリ教材＆Anki カード作成・レビュー完了。次は第3週の学習とハンズオン。
- 週あたりの学習時間：4〜6時間を仮置き。
- 既知の重点：実行とデプロイの権限区分、ネットワーク、障害時の判断。
- [完了条件](CHECKLIST.md)

## Next Session Should

1. **第2週の軽い締め（任意・5 分）**：未実施の Step 4（メモなし音声説明：サービス vs ジョブ／起動・認証・トラフィックの分離／コールドスタートとダイジェスト固定）を口頭で確認する。
2. **第3週のアプリ学習と事前予測・手書き作図**：公開済みの第3週 Web アプリ（`#w03-p0`〜`#w03-p4`）を読み進め、事前予測と横の箱境界・縦の入れ子の手書き作図を行う。
3. **第3週ハンズオン（4 ステップ定着ループ）**：個人サンドボックスでダミー文書のバージョンと Firestore 参照先を分け、Cloud Tasks の再試行・二重処理（冪等性）を実測する。
4. **（マイルストーン）第3週完了時**：Anki（`anki/`）の継続・運用方法を再評価する。

## Past Sessions

### 2026-11-28（第1週：IAM と Cloud Run 完了）
- 読解・作図・ハンズオン観測・口頭説明を完了し、第2週以降の教材設計基準を [app/DESIGN_SYSTEM.md](app/DESIGN_SYSTEM.md) と [labs/README.md](labs/README.md) へ確定。
- 事前予測 3 問すべて実測と一致。認証なし `GET /read` → 入口 403（HTML）、ID トークン付き `GET /read` → 200（ADC 短命トークン）、`POST /write` → 403（`storage.objects.create` 不足）。
- 詰まった点：`gcloud run deploy --source .` 時に裏側の Cloud Build ビルド用デフォルト SA に権限不足 → `roles/run.builder` と `roles/serviceusage.serviceUsageConsumer` を付与して解決。

## Context the Next Session Needs

- [ロードマップ](ROADMAP.md)の第3週。
- 公式教材リンクは[トップページ](README.md)。
- 用語を知っていること、説明できること、実際に観測したことを区別する。
- 次回以降は日付、学習時間、やったこと、観測結果、疑問、次回の一手を追記する。
