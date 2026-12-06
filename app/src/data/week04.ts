import type { FillInBlankItem, LabGuideData, LessonData } from '../types';

export const AUTH_FOUNDATION_FILL_ITEMS: FillInBlankItem[] = [
  {
    id: 'auth-1',
    category: '主体区分',
    prompt:
      '別プロジェクトの Artifact Registry から Cloud Run がイメージを pull するとき、`roles/artifactregistry.reader` を付ける対象は【　　】である。',
    choices: [
      '自分で作った Cloud Run 実行時 SA',
      'Google 管理の Cloud Run サービスエージェント（serverless-robot-prod）',
      'デプロイを実行する開発者の Google アカウント',
    ],
    answerIndex: 1,
    explanation:
      'コンテナ起動前にイメージを pull するのはアプリ自身（実行時 SA）ではなく、Google 管理の裏方配送員である Cloud Run サービスエージェント（`service-PROJECT_NUMBER@serverless-robot-prod.iam.gserviceaccount.com`）です。',
  },
  {
    id: 'auth-2',
    category: 'ADC の実体',
    prompt:
      'Cloud Run 上のアプリが Google Cloud クライアントライブラリ経由で Cloud Storage を読むとき、コードに鍵やトークン取得処理を書かなくてよい理由は【　　】である。',
    choices: [
      '同じプロジェクト内ならトークン認証自体が省略されるから',
      'ADC がメタデータサーバーから実行時 SA の短命 OAuth アクセストークンを自動取得して付けるから',
      'コンテナイメージの中に JSON キーが自動埋め込みされるから',
    ],
    answerIndex: 1,
    explanation:
      '同じプロジェクト内であってもすべての Google Cloud API 呼び出しにはトークンが必要です。ADC は「トークン不要」ではなく、実行環境のメタデータサーバーから短命の OAuth アクセストークンを自動取得してリクエストへ添付する仕組みです。',
  },
  {
    id: 'auth-3',
    category: 'トークン種別',
    prompt:
      'Cloud Tasks や Cloud Scheduler から、自分がデプロイした非公開の Cloud Run サービス（`https://...run.app`）を呼ぶときに指定するトークンは【　　】である。',
    choices: [
      'OIDC ID トークン（audience にサービス URL を指定）',
      'OAuth アクセストークン（scope に cloud-platform を指定）',
      'Cloud Storage の署名付き URL',
    ],
    answerIndex: 0,
    explanation:
      '自作の非公開 Cloud Run サービス（`*.run.app`）の入口認証には、「誰が・誰宛て（`aud`）に呼んだか」を示す OIDC ID トークンを使います。OAuth アクセストークンは Google Cloud API（`*.googleapis.com`）向けです。',
  },
  {
    id: 'auth-4',
    category: 'トークン種別',
    prompt:
      'Cloud Scheduler から Cloud Run ジョブ起動 API（`https://run.googleapis.com/v2/...:run`）を叩くときに指定するトークンは【　　】である。',
    choices: [
      'OIDC ID トークン（`--oidc-service-account-email`）',
      'OAuth アクセストークン（`--oauth-service-account-email`）',
      '認証なし（同じプロジェクト内なので不要）',
    ],
    answerIndex: 1,
    explanation:
      '宛先が `run.googleapis.com` という Google Cloud 自身の API であるため、Google API 用の入館証である OAuth アクセストークンを指定します。',
  },
  {
    id: 'auth-5',
    category: '取得方式の違い',
    prompt:
      'Cloud Scheduler や Cloud Tasks のように自分のアプリコードを書かないマネージドサービスから宛先を呼ぶとき、トークンの種類と名札（SA）は【　　】。',
    choices: [
      'ADC が宛先 URL を見て自動で選んでくれるので設定不要',
      'ジョブやタスクの設定側で起動用 SA とトークン種別（OIDC / OAuth）を明示指定する',
      'サービスエージェント自身に `roles/run.invoker` を直接付けて済ませる',
    ],
    answerIndex: 1,
    explanation:
      'コードの中で SDK が自動取得する ADC と違い、Scheduler や Tasks では設定（`--oidc-service-account-email` 等）で「どの起動用 SA の名札で」「どのトークンを付けるか」を明示します。`roles/run.invoker` はサービスエージェントではなく起動用 SA へ付けます。',
  },
  {
    id: 'auth-6',
    category: '設定時の権限',
    prompt:
      '開発者や CI が、Cloud Run や Cloud Build・Cloud Tasks に専用サービスアカウントを割り当てるとき、設定者側に必要な SA 上の権限は【　　】である。',
    choices: [
      '`roles/run.invoker`（呼び出し権限）',
      '`roles/iam.serviceAccountUser`（`iam.serviceAccounts.actAs`）',
      '`roles/storage.objectViewer`（バケット閲覧権限）',
    ],
    answerIndex: 1,
    explanation:
      'サービスアカウントを別のサービスへ「名札として紐づける」操作は Control Plane の権限チェックであり、紐づける側（開発者・CI・一部サービスエージェント）にその SA に対する `iam.serviceAccounts.actAs`（Service Account User）が必要です。',
  },
];

const WEEK04_LAB_FILL_ITEMS: FillInBlankItem[] = [
  {
    id: 'w4-lab-1',
    category: 'Cloud Build',
    prompt:
      '専用ビルド SA を `--service-account` で指定して `gcloud builds submit` を実行するとき、ログ出力設定を省略するとビルド開始前に失敗しやすい。防ぐには `cloudbuild.yaml` に【　　】を指定し、ビルド SA へ `roles/logging.logWriter` を付ける。',
    choices: [
      '`options.logging: CLOUD_LOGGING_ONLY`（またはユーザー所有ログバケット指定）',
      '`roles/run.invoker`',
      '`--allow-unauthenticated`',
    ],
    answerIndex: 0,
    explanation:
      '専用ビルド SA を使う場合、Google 管理の既定ログバケットは利用できないため、`CLOUD_LOGGING_ONLY` または `REGIONAL_USER_OWNED_BUCKET` 等の明示と `roles/logging.logWriter` が必要です。',
  },
  {
    id: 'w4-lab-2',
    category: 'Cloud Logging',
    prompt:
      'Cloud Run で HTTP 403 が返ったのにアプリの標準出力ログ（`stdout`）に何も残っていない。このとき確認すべきログと原因層は【　　】である。',
    choices: [
      '`run.googleapis.com/requests`（入口の IAM / Invoker / トークン検証で拒否）',
      'Artifact Registry のビルドログ（イメージ破損）',
      'Firestore の TTL 削除ログ（データ期限切れ）',
    ],
    answerIndex: 0,
    explanation:
      'コンテナへ到達する前の入口（IAM 認証・認可や `max-instances` による 429）はアプリログに出ません。Cloud Run が自動記録するリクエストログ（`run.googleapis.com/requests`）を見て入口層と実行層を切り分けます。',
  },
  {
    id: 'w4-lab-3',
    category: '監査ログと保持',
    prompt:
      '「誰が IAM や Cloud Run の設定を変えたか」を残す Admin Activity 監査ログの既定設定と保持期間は【　　】である。',
    choices: [
      '既定無効・`_Default` バケットで 30 日保持',
      '常に有効（無効化不可）・`_Required` バケットで 400 日保持・無料',
      '常に有効・7 日後に Soft Delete される',
    ],
    answerIndex: 1,
    explanation:
      'Admin Activity と System Event は常に有効で無効化できず、`_Required` バケットに 400 日間無料で保持されます。既定無効なのはデータ操作を記録する Data Access（BigQuery を除く）です。',
  },
  {
    id: 'w4-lab-4',
    category: 'Logging vs Monitoring',
    prompt:
      '「5xx エラー率が 5% を超えたら 5 分継続で通知する」に使う仕組みと、「どの `request_id` がなぜ落ちたか」を追う仕組みの正しい分担は【　　】である。',
    choices: [
      '両方とも Cloud Monitoring のメトリクスラベルに `request_id` を入れて処理する',
      '症状の常時検知と通知は Cloud Monitoring（メトリクス）、個別原因とトレース調査は Cloud Logging（構造化ログ）',
      '両方とも Cloud Logging を毎分人間が目視検索する',
    ],
    answerIndex: 1,
    explanation:
      'メトリクスに `request_id` のような高カーディナリティ値を入れると時系列数が爆発します。メトリクスは低カーディナリティで症状検知・アラートを担い、個別 ID の深掘りは構造化ログで行います。',
  },
  {
    id: 'w4-lab-5',
    category: 'ログシンク',
    prompt:
      'Log Router で Cloud Storage 宛てのログシンクを新しく作った直後、過去 30 日分の既存ログはどうなるか？また宛先バケットへ書き込み権限を付ける主体は誰か？',
    choices: [
      '過去 30 日分も自動コピーされる／権限は作成者ユーザーへ付ける',
      'シンク作成後の新規ログだけが転送される／権限はシンクが発行する `writerIdentity`（サービスエージェント等）へ付ける',
      '過去分も含め即時 BigQuery へ同期される／権限設定は不要',
    ],
    answerIndex: 1,
    explanation:
      'Log Router のシンクは作成以降に通過した新規ログだけを転送します。宛先への書き込み権限（例：`roles/storage.objectCreator`）はシンク固有の `writerIdentity` に対して付与します。',
  },
  {
    id: 'w4-lab-6',
    category: '復旧観測',
    prompt:
      'カナリア 10% で 5xx が急増し、旧リビジョンへ 100% 切り戻すコマンドが成功した。その直後に必須の行動は【　　】である。',
    choices: [
      'コマンド成功をもって復旧完了と宣言し調査を終了する',
      'メトリクス（5xx 率・レイテンシ）、直近ログ（エラー停止）、外形疎通の 3 点で実際に回復したか確認する',
      'コンテナイメージを再ビルドして `:latest` を上書きデプロイする',
    ],
    answerIndex: 1,
    explanation:
      'トラフィック割当コマンドの成功は「設定変更を受け付けた」だけであり、データ破損やリトライ嵐が残れば障害は続きます。必ず切り戻し後のメトリクス・ログ・疎通で実測確認して復旧を宣言します。',
  },
];

const WEEK04_CORE_LAB_GUIDE: LabGuideData = {
  title: '第4週ラボ：Cloud Build → 構造化ログ → メトリクス → 意図的エラーの切り分けと切り戻し復旧を実測する',
  sandboxSummary:
    'これまでと同じ個人サンドボックスで、① 専用ビルド SA を使った `cloudbuild.yaml` ビルドと `@sha256:` 固定デプロイ、② 正常応答・アプリ側 500（構造化 JSON ログ）・入口 403 の 3 パターン発生、③ Cloud Logging のリクエストログ vs コンテナログ切り分け、④ ログベースメトリクスと切り戻し後の復旧確認までを最小コマンドで実測します。',
  predictions: [
    {
      id: 'pred-1',
      question:
        '予測 1：専用ビルド SA を `--service-account` で指定して `gcloud builds submit` を走らせるとき、`cloudbuild.yaml` に `options.logging: CLOUD_LOGGING_ONLY` を書き忘れるとどの段階で失敗するか？また Artifact Registry へ push するにはどの主体に何のロールが必要か？',
      placeholder:
        '例：ビルドのステップ実行前にログ出力先エラーで弾かれるはず。AR push には専用ビルド SA に roles/artifactregistry.writer と roles/logging.logWriter が必要…',
    },
    {
      id: 'pred-2',
      question:
        '予測 2：非公開 Cloud Run サービスに対して、① トークンなしで `/ok` を叩いたとき（403）と、② ID トークン付きで意図的エラー `/boom` を叩いたとき（500）では、Cloud Logging の `run.googleapis.com/requests` と `run.googleapis.com/stdout` にそれぞれ何が記録されるか？',
      placeholder:
        '例：① は入口で止まるので requests にだけ 403 が記録され stdout には出ない。② はアプリまで届くので requests に 500、stdout に構造化 JSON（severity=ERROR）が両方出るはず…',
    },
    {
      id: 'pred-3',
      question:
        '予測 3：壊れたリビジョンへ 10% 振ったあと旧リビジョンへ 100% 切り戻したとき、コマンド成功だけで復旧と判断してはいけない理由は何か？切り戻し後に最低 3 つ何を確認すべきか？',
      placeholder:
        '例：設定変更の成功とサービス回復は別だから。切り戻し後の 5xx 率、直近エラーログの停止、本番 URL の疎通（200）とトラフィック 100% 割当を確認する…',
    },
  ],
  handDrawTheme:
    '【1 枚 1 テーマ（iPad 縦 1 面・箱 5 個まで）】「① ソースコード → ② Cloud Build（専用ビルド SA）→ ③ Artifact Registry（`@sha256`）→ ④ Cloud Run（実行時 SA・新旧リビジョン）→ ⑤ Cloud Logging / Cloud Monitoring」の 5 箱だけを手書きし、矢印の上に「誰の名札か」「ADC 自動か OIDC/OAuth 明示か」と「入口 403 vs アプリ 500 の観測場所」を書き込んで AI に添削してもらう。',
  handDrawChecklist: [
    '箱は 5 個以内に収まり、iPad 縦 1 面で余白を保って読める密度になっているか',
    'ビルド用 SA（AR 書き込み・ログ出力）と Cloud Run サービスエージェント（AR 読み取り pull）と実行時 SA（アプリ実行）の 3 主体が混ざっていないか',
    '入口 403（`requests` ログのみ）とアプリ 500（`requests`＋構造化 `stdout` ログ）の観測地点が矢印で区別できているか',
    '切り戻し時に再ビルドせず旧リビジョンへトラフィックを戻し、その後にログ・メトリクスで復旧確認する流れが示せているか',
  ],
  fillInBlanksTitle: 'Step 2B：穴埋めチェック（過密になりやすい論点：ビルド設定・監査ログ・切り分け）',
  fillInBlanks: WEEK04_LAB_FILL_ITEMS,
  commandScopeLegend:
    'コマンド内のコメントで **`[ローカル操作]`**（手元の作業ディレクトリ `$WORKDIR` 内のファイル作成や `curl` 実行）と **`[GCP 操作]`**（Cloud Build・Artifact Registry・Cloud Run・Logging・Monitoring への API 操作）を明示しています。',
  minimalCommands: [
    {
      title: '1. 変数設定・専用ビルド SA・Artifact Registry リポジトリとミニアプリを準備する',
      scopeNote: 'ローカル一時ファイル作成 ＋ GCP リソース作成（IAM / AR）',
      purpose:
        '個人サンドボックスのプロジェクトを確認したうえで、ラボ専用のビルド SA・実行時 SA・Artifact Registry リポジトリを作り、手元の `$WORKDIR` に構造化 JSON ログ対応のミニアプリと `cloudbuild.yaml` を作成します。',
      command:
        "# [ローカル操作] プロジェクト ID と共通変数・一時作業ディレクトリを定義\nPROJECT='YOUR-SANDBOX-PROJECT-ID'\ngcp() { gcloud --project=\"$PROJECT\" \"$@\"; }\ngcp projects describe \"$PROJECT\" --format='table(projectId,name)'\n\nREGION=asia-northeast1\nSUFFIX=$(date -u +%Y%m%d%H%M%S)\nREPO=\"w4-repo-$SUFFIX\"\nSERVICE=\"w4-obs-$SUFFIX\"\nBUILDER_ID=\"w4-builder-$SUFFIX\"\nRUNTIME_ID=\"w4-runtime-$SUFFIX\"\nWORKDIR=$(mktemp -d)\nOPERATOR=$(gcloud config get-value account)\n\n# [GCP 操作] 必要な API を有効化\ngcp services enable cloudbuild.googleapis.com artifactregistry.googleapis.com \\\n  run.googleapis.com logging.googleapis.com monitoring.googleapis.com iam.googleapis.com\n\n# [GCP 操作] 専用ビルド SA と専用実行時 SA を分けて作成\ngcp iam service-accounts create \"$BUILDER_ID\"\ngcp iam service-accounts create \"$RUNTIME_ID\"\nBUILDER_SA=\"$BUILDER_ID@$PROJECT.iam.gserviceaccount.com\"\nRUNTIME_SA=\"$RUNTIME_ID@$PROJECT.iam.gserviceaccount.com\"\n\n# [GCP 操作] 開発者に両 SA の actAs、ビルド SA に AR 書込＋ログ書込のみ付与\nfor SA in \"$BUILDER_SA\" \"$RUNTIME_SA\"; do\n  gcp iam service-accounts add-iam-policy-binding \"$SA\" \\\n    --member=\"user:$OPERATOR\" --role=roles/iam.serviceAccountUser\ndone\ngcp artifacts repositories create \"$REPO\" --repository-format=docker --location=\"$REGION\"\ngcp artifacts repositories add-iam-policy-binding \"$REPO\" --location=\"$REGION\" \\\n  --member=\"serviceAccount:$BUILDER_SA\" --role=roles/artifactregistry.writer\ngcp projects add-iam-policy-binding \"$PROJECT\" \\\n  --member=\"serviceAccount:$BUILDER_SA\" --role=roles/logging.logWriter\n\n# [ローカル操作] 構造化 JSON ログ対応アプリ・Dockerfile・cloudbuild.yaml を作成\nmkdir -p \"$WORKDIR/app\"\ncat > \"$WORKDIR/app/requirements.txt\" <<'EOF'\nFlask\ngunicorn\nEOF\ncat > \"$WORKDIR/app/main.py\" <<'PY'\nimport json\nimport os\nfrom flask import Flask, request\n\napp = Flask(__name__)\nAPP_VERSION = os.environ.get(\"APP_VERSION\", \"v1\")\nFAIL_MODE = os.environ.get(\"FAIL_MODE\", \"off\")\n\ndef log_json(severity, event, message, **extra):\n    trace_header = request.headers.get(\"X-Cloud-Trace-Context\", \"\")\n    trace_id = trace_header.split(\"/\")[0] if trace_header else \"\"\n    entry = {\n        \"severity\": severity,\n        \"event\": event,\n        \"message\": message,\n        \"appVersion\": APP_VERSION,\n        **extra,\n    }\n    if trace_id:\n        entry[\"logging.googleapis.com/trace\"] = f\"projects/{os.environ.get('PROJECT_ID', '')}/traces/{trace_id}\"\n    print(json.dumps(entry, ensure_ascii=False), flush=True)\n\n@app.get(\"/ok\")\ndef ok():\n    if FAIL_MODE == \"on\":\n        log_json(\"ERROR\", \"release_bug_500\", \"Simulated release regression on /ok\", path=\"/ok\")\n        return {\"status\": \"error\", \"version\": APP_VERSION}, 500\n    log_json(\"INFO\", \"manual_lookup_ok\", \"Handled request normally\", path=\"/ok\")\n    return {\"status\": \"ok\", \"version\": APP_VERSION}, 200\n\n@app.get(\"/boom\")\ndef boom():\n    log_json(\"ERROR\", \"manual_lookup_failed\", \"Intentional 500 for observability lab\", path=\"/boom\")\n    return {\"status\": \"boom\", \"version\": APP_VERSION}, 500\nPY\ncat > \"$WORKDIR/app/Dockerfile\" <<'EOF'\nFROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY main.py .\nCMD [\"gunicorn\", \"--bind\", \":8080\", \"main:app\"]\nEOF\ncat > \"$WORKDIR/app/cloudbuild.yaml\" <<'EOF'\nsteps:\n  - name: python:3.12-slim\n    id: syntax-check\n    entrypoint: python3\n    args: [\"-m\", \"py_compile\", \"main.py\"]\n  - name: gcr.io/cloud-builders/docker\n    id: build-image\n    args: [\"build\", \"-t\", \"$_IMAGE\", \".\"]\nimages:\n  - \"$_IMAGE\"\noptions:\n  logging: CLOUD_LOGGING_ONLY\nEOF",
      observe:
        'ビルド SA に付けた権限は「対象 AR リポジトリへの書き込み」と「プロジェクトへの `roles/logging.logWriter`」だけであり、本番の GCS や Firestore 権限を一切持たせていない点を確認します。また `cloudbuild.yaml` に `options.logging: CLOUD_LOGGING_ONLY` を明示しています。',
    },
    {
      title: '2. 専用ビルド SA で Cloud Build を実行し、@sha256 固定で安定版 v1 をデプロイする',
      scopeNote: 'GCP リソース操作（Cloud Build → Artifact Registry → Cloud Run）',
      purpose:
        '`gcloud builds submit` でテストとビルドを実行し、Artifact Registry から不変ダイジェスト（`@sha256:...`）を取り出して非公開 Cloud Run サービスへデプロイします。',
      command:
        "# [GCP 操作] 専用ビルド SA を明示して Cloud Build を実行（リージョンも明示）\nIMAGE_BASE=\"$REGION-docker.pkg.dev/$PROJECT/$REPO/manual-obs\"\ngcp builds submit \"$WORKDIR/app\" \\\n  --region=\"$REGION\" \\\n  --config=\"$WORKDIR/app/cloudbuild.yaml\" \\\n  --service-account=\"projects/$PROJECT/serviceAccounts/$BUILDER_SA\" \\\n  --substitutions=\"_IMAGE=$IMAGE_BASE:v1\"\n\n# [GCP 操作] タグではなく不変ダイジェスト（@sha256:...）を取得\nDIGEST=$(gcp artifacts docker images describe \"$IMAGE_BASE:v1\" \\\n  --format='value(image_summary.digest)')\nPINNED_IMAGE=\"$IMAGE_BASE@$DIGEST\"\necho \"Pinned image: $PINNED_IMAGE\"\n\n# [GCP 操作] 安定版 v1 を非公開 Cloud Run へデプロイし、自分に Invoker を付与\ngcp run deploy \"$SERVICE\" \\\n  --image=\"$PINNED_IMAGE\" --region=\"$REGION\" \\\n  --service-account=\"$RUNTIME_SA\" --no-allow-unauthenticated \\\n  --set-env-vars=\"APP_VERSION=v1,FAIL_MODE=off,PROJECT_ID=$PROJECT\"\ngcp run services add-iam-policy-binding \"$SERVICE\" --region=\"$REGION\" \\\n  --member=\"user:$OPERATOR\" --role=roles/run.invoker\nURL=$(gcp run services describe \"$SERVICE\" --region=\"$REGION\" --format='value(status.url)')\nREV_V1=$(gcp run services describe \"$SERVICE\" --region=\"$REGION\" --format='value(status.latestReadyRevisionName)')\necho \"URL=$URL  REV_V1=$REV_V1\"",
      observe:
        'ビルドログに `syntax-check` → `build-image` → `PUSH` が記録され、`@sha256:` が取得できることを確認します。もし IAM 付与直後にビルドが権限エラーになった場合は 30〜60 秒待って再実行します。',
    },
    {
      title: '3. 入口 403 とアプリ 500 を意図的に起こし、Cloud Logging で 2 層を見分ける',
      scopeNote: 'ローカル curl 実行 ＋ GCP 入口/実行ログ観測',
      purpose:
        '同じサービスに対して ① トークンなし（入口 403）、② ID トークン付き `/ok`（200）、③ ID トークン付き `/boom`（500・構造化 JSON エラー）を順に叩き、リクエストログとコンテナログの差を実測します。',
      command:
        "# [ローカル操作] 1. トークンなしで叩く（入口 403 を発生）\ncurl -i \"$URL/ok\"\n\n# [ローカル操作＋GCP トークン取得] 2. ID トークン付きで /ok (200) と /boom (500) を叩く\nID_TOKEN=$(gcloud auth print-identity-token)\ncurl -i -H \"Authorization: Bearer $ID_TOKEN\" \"$URL/ok\"\nfor i in 1 2 3; do\n  curl -i -H \"Authorization: Bearer $ID_TOKEN\" \"$URL/boom\"\ndone\n\n# [GCP 操作] リクエストログ（入口 403 も 500 もここに記録される）を確認\ngcp logging read \\\n  \"resource.type=\\\"cloud_run_revision\\\" AND resource.labels.service_name=\\\"$SERVICE\\\" AND logName:\\\"run.googleapis.com%2Frequests\\\"\" \\\n  --limit=10 --format='table(timestamp,httpRequest.status,httpRequest.requestUrl,resource.labels.revision_name)'\n\n# [GCP 操作] コンテナ構造化ログ（severity=ERROR かつ event=manual_lookup_failed のみ抽出）\ngcp logging read \\\n  \"resource.type=\\\"cloud_run_revision\\\" AND resource.labels.service_name=\\\"$SERVICE\\\" AND jsonPayload.event=\\\"manual_lookup_failed\\\"\" \\\n  --limit=10 --format='table(timestamp,severity,jsonPayload.event,jsonPayload.appVersion,resource.labels.revision_name)'",
      observe:
        '入口 403 は `requests` ログには出るがコンテナの `stdout` には一切出ない点、一方 `/boom` の 500 は `requests` ログと構造化 `stdout`（`severity=ERROR`・`jsonPayload.event`・`trace` 付き）の両方に出る点を見比べます。',
    },
    {
      title: '4. ログベースメトリクスを作り、壊れた新版 v2（0% → カナリア 10%）と切り戻し復旧を観測する',
      scopeNote: 'GCP 操作（Logging メトリクス・Cloud Run 段階リリース・切り戻し）＋ ローカル疎通確認',
      purpose:
        '構造化ログの `manual_lookup_failed` / `release_bug_500` を数えるカウンター型ログベースメトリクスを作成します。続いて壊れた新版（`FAIL_MODE=on`）を 0%＋`--tag=cand` で検証し、10% カナリアで異常を確認したあと、再ビルドなしで旧版 `v1` へ 100% 切り戻して復旧を実測します。',
      command:
        "# [GCP 操作] カウンター型ログベースメトリクスを作成\nMETRIC=\"w4_manual_error_count_${SUFFIX}\"\ngcp logging metrics create \"$METRIC\" \\\n  --description=\"Count intentional and regression 500 events for Week 4 lab\" \\\n  --log-filter=\"resource.type=\\\"cloud_run_revision\\\" AND resource.labels.service_name=\\\"$SERVICE\\\" AND severity>=ERROR\"\n\n# [GCP 操作] 壊れた設定の新リビジョン v2 を 0%（--no-traffic）＋ --tag=cand でデプロイ\ngcp run deploy \"$SERVICE\" \\\n  --image=\"$PINNED_IMAGE\" --region=\"$REGION\" \\\n  --service-account=\"$RUNTIME_SA\" --no-allow-unauthenticated \\\n  --set-env-vars=\"APP_VERSION=v2,FAIL_MODE=on,PROJECT_ID=$PROJECT\" \\\n  --no-traffic --tag=cand\nCAND_URL=$(gcp run services describe \"$SERVICE\" --region=\"$REGION\" \\\n  --format='value(status.traffic.filter(tag:cand).url)')\nREV_V2=$(gcp run services describe \"$SERVICE\" --region=\"$REGION\" --format='value(status.latestReadyRevisionName)')\n\n# [ローカル操作] 本番 URL（v1=200）とタグ URL（v2=500）を対比確認\ncurl -i -H \"Authorization: Bearer $ID_TOKEN\" \"$URL/ok\"\ncurl -i -H \"Authorization: Bearer $ID_TOKEN\" \"$CAND_URL/ok\"\n\n# [GCP 操作] 障害切り戻し演習：10% 振り分け → 異常確認 → 即 v1 へ 100% 切り戻し\ngcp run services update-traffic \"$SERVICE\" --region=\"$REGION\" \\\n  --to-revisions=\"$REV_V1=90,$REV_V2=10\"\ngcp run services update-traffic \"$SERVICE\" --region=\"$REGION\" \\\n  --to-revisions=\"$REV_V1=100\"\n\n# [GCP 操作＋ローカル操作] 復旧観測（割当 100%・本番疎通 200・直近エラーログ停止）\ngcp run services describe \"$SERVICE\" --region=\"$REGION\" --format='table(status.traffic[].revisionName,status.traffic[].percent,status.traffic[].tag)'\nfor i in 1 2 3; do\n  curl -s -o /dev/null -w \"HTTP %{http_code}\\n\" -H \"Authorization: Bearer $ID_TOKEN\" \"$URL/ok\"\ndone\ngcp logging read \\\n  \"resource.type=\\\"cloud_run_revision\\\" AND resource.labels.service_name=\\\"$SERVICE\\\" AND severity>=ERROR\" \\\n  --limit=5 --format='table(timestamp,resource.labels.revision_name,jsonPayload.event)'",
      observe:
        '本番 URL が全件 `HTTP 200` に戻り、エラーログの `revision_name` が `$REV_V2` だけで止まっていることを確認します。あわせて Cloud Monitoring の Metrics Explorer で `logging.googleapis.com/user/<METRIC>` と `run.googleapis.com/request_count`（`response_code_class` 別）を開いてグラフ化されることも確認します。',
    },
    {
      title: '5. ラボで作ったリソースとローカル一時ファイルを片付ける',
      scopeNote: 'GCP リソース削除 ＋ ローカル一時ディレクトリ削除',
      purpose:
        'ラボ専用のログベースメトリクス・Cloud Run サービス・Artifact Registry リポジトリ・IAM バインディング・専用 SA 2 つと、ローカルの一時ディレクトリ `$WORKDIR` を削除します（継続用の `week01-manual-api` は残します）。',
      command:
        "# [ローカル操作] 削除対象の名前を確認\nprintf '%s\\n' \"$PROJECT\" \"$METRIC\" \"$SERVICE\" \"$REPO\" \"$BUILDER_SA\" \"$RUNTIME_SA\"\n\n# [GCP 操作] ラボ専用リソースを削除\ngcp logging metrics delete \"$METRIC\"\ngcp run services delete \"$SERVICE\" --region=\"$REGION\"\ngcp artifacts repositories delete \"$REPO\" --location=\"$REGION\"\ngcp projects remove-iam-policy-binding \"$PROJECT\" \\\n  --member=\"serviceAccount:$BUILDER_SA\" --role=roles/logging.logWriter\nfor SA in \"$BUILDER_SA\" \"$RUNTIME_SA\"; do\n  gcp iam service-accounts delete \"$SA\"\ndone\n\n# [ローカル操作] ローカルの一時作業ディレクトリを削除\nrm -rf \"$WORKDIR\"",
      observe:
        'Cloud Run・Artifact Registry・Logging Metrics・IAM SA が削除され、プロジェクト全体の IAM に不要なバインディングが残っていないことを確認します。',
    },
  ],
  voiceExplainPrompts: [
    '【認証・ID 基盤の総復習】「ユーザー管理 SA と Google 管理サービスエージェントの違い」「ADC はトークン不要ではなく自動取得であること」「OIDC ID トークンと OAuth アクセストークンの使い分け」をメモなしで 45 秒説明する。',
    '【第4週の核心】「テスト → Cloud Build（専用ビルド SA）→ Artifact Registry（`@sha256`）→ Cloud Run（0%＋タグ検証→カナリア→切り戻し）→ ログ・メトリクスでの切り分けと復旧確認」の流れを 60 秒説明する。',
    '【第1段階 1〜4 週の到達基準】「リクエスト 1 件について、入口（認証・Invoker）→ 実行（実行時 SA・ADC）→ 保存先（GCS / Firestore）→ 非同期（Tasks / Scheduler）→ 失敗時に見るログ（`requests` vs `stdout`）とメトリクス」を手元のメモなしで通して説明する。',
  ],
  hiddenActorsTitle: '実機で踏みがちな「裏の登場人物」（第4週で絡む 4 主体）',
  hiddenActors: [
    {
      label: '① 専用ビルド用 SA（ユーザー管理 SA）',
      detail:
        '`w4-builder@PROJECT.iam.gserviceaccount.com`。`--service-account` で明示したとき、テスト・ビルド・AR push・ビルドログ書き込みを行う名札。既定 SA に頼らず最小権限（`roles/artifactregistry.writer` ＋ `roles/logging.logWriter`）だけを渡す。',
    },
    {
      label: '② Cloud Build サービスエージェント（Google 管理）',
      detail:
        '`service-PROJECT_NUMBER@gcp-sa-cloudbuild.iam.gserviceaccount.com`。リポジトリ接続やビルド基盤の裏方制御を担う Google 管理 ID。ビルドステップ本体を動かすビルド用 SA とは役割が別。',
    },
    {
      label: '③ Cloud Run サービスエージェント（Google 管理）',
      detail:
        '`service-PROJECT_NUMBER@serverless-robot-prod.iam.gserviceaccount.com`。ビルドが終わって Artifact Registry に置かれたイメージを、Cloud Run 起動前に pull してくる配送員。',
    },
    {
      label: '④ Log Router シンクのライター ID（Google 管理 `writerIdentity`）',
      detail:
        'Cloud Logging から GCS・BigQuery・Pub/Sub へログを転送するシンクを作ると自動割り当てされる専用 ID。転送先バケットやデータセットへ書き込み権限を付ける相手は「シンクを作った人間」ではなく、この `writerIdentity`。',
    },
  ],
  hierarchyLevelsTitle: '実機で整理すべき「第4週 3 サービスの階層構造（親と子）」',
  hierarchyLevels: [
    {
      label: 'Cloud Build：プロジェクト ＞ ロケーション（グローバル／リージョン）＞ トリガー ／ ビルド実行（Build ID）＞ ステップ（Step）',
      detail:
        '同じビルド内のステップは `/workspace` を共有して順番に動く。専用ビルド SA を使うときはリージョンとログ出力先（`CLOUD_LOGGING_ONLY` 等）を明示する。',
    },
    {
      label: 'Cloud Logging：プロジェクト ＞ ログ ルーター（シンク・除外）＞ ログ バケット（`_Required` / `_Default` / カスタム）＞ ログエントリ',
      detail:
        '`_Required`（Admin Activity 等）は 400 日保持・無料・除外不可。`_Default`（アプリ・リクエストログ等）は既定 30 日（1〜3650 日変更可）。シンクは作成後の新規ログから効く。',
    },
    {
      label: 'Cloud Monitoring：メトリクススコープ（プロジェクト）＞ 指標（Metric Type × Monitored Resource）＞ アラートポリシー（条件・持続時間・通知チャネル）',
      detail:
        'メトリクスは「リソース種別（例：`cloud_run_revision`）× 指標名（例：`request_count`）× ラベル（例：`response_code_class`）」の組み合わせで集計される。',
    },
  ],
  milestoneNote: {
    title: '第1段階（1〜4 週）完了時マイルストーン：Anki 運用の判断',
    body: '第4週の実測と音声説明を終えたタイミングで、第1〜4 週（全 60 枚超）の Anki カード運用について「そのまま継続する／形式や枚数を絞る／休止して Web アプリ＋実測ログに一本化する」をまとめて判断し、`PROGRESS.md` と `CHECKLIST.md` に記録します。',
  },
};

export const WEEK04_LESSONS: LessonData[] = [
  {
    id: 'w04-p0',
    week: 4,
    part: 0,
    domain: '認証基盤・全体図',
    shortTitle: '認証基盤 1 枚整理 ＆ 全体マップ',
    title: '第4週 準備＆全体マップ：認証・ID 基盤の 1 枚整理とビルド〜監視の全体像',
    tagline:
      '第1〜3週を貫く「SA vs サービスエージェント」「ADC の自動取得」「OIDC vs OAuth」を 1 枚で固めてから、Cloud Build・Logging・Monitoring・リリース検証の地図を掴む',
    story: {
      episodeLabel: '第4週プロローグ',
      hookTitle: '第1段階の総仕上げに入る前に、認証・ID の土台を 1 枚でクリアにする',
      request:
        '第3週までで Cloud Run・Cloud Storage・Firestore・Cloud Tasks・Cloud Scheduler がすべて繋がった。いよいよ第4週は「自動ビルド（Cloud Build）→ 観測（Logging / Monitoring）→ 安全なリリース検証と切り戻し」で第1段階を締めくくる。ただ、第3週で裏方主体（サービスエージェント）やトークン指定が重なったことで、「誰の名札で、どのトークンが自動で付くのか・明示するのか」を一度整理しておきたい。',
      goal:
        '① ユーザー管理 SA vs Google 管理サービスエージェント、② ADC（自動取得） vs マネージドサービス明示設定、③ OIDC ID トークン vs OAuth アクセストークンの 3 軸を対比表と穴埋めで腹落ちさせ、そのまま第4週の全体マップ（4 層＋階層構造）へ接続する。',
      challenge:
        '第4週でも「専用ビルド SA」「Cloud Build サービスエージェント」「Cloud Run サービスエージェント」「Log Router のライター ID」と複数の名札が並ぶ。ここを先に整理しておけば、今後の 403 エラー切り分けが一気に楽になる。',
      nextBridge: {
        nextLessonId: 'w04-p1',
        nextLabel: '第13話：Cloud Build とビルド用 SA・再現性あるコンテナ作成へ',
        teaser:
          '認証・ID 基盤の 3 軸と第4週の全体地図が揃いました。最初の実務テーマは、手動デプロイを卒業して `cloudbuild.yaml` と専用ビルド SA で再現可能なコンテナ作成ラインを組むことです。',
      },
    },
    visualTypeLabel: '認証・ID 基盤 1 枚整理（3 軸対比表＋穴埋め 6 問）＋ 第4週全体構成図',
    estimatedMinutes: 8,
    identityFlows: [
      {
        flow: 'アプリ実行時（Cloud Run → Cloud Storage / Firestore）',
        principalType: '自作 SA',
        principalDetail: '実行時 SA（例：`manual-runtime@PROJECT.iam.gserviceaccount.com`）',
        tokenMechanism: 'ADC 自動取得（SDK がメタデータサーバーから OAuth アクセストークンを自動取得して添付）',
      },
      {
        flow: 'マネージド基盤からの呼び出し（Cloud Tasks / Scheduler → 非公開 Cloud Run サービス）',
        principalType: '自作 SA',
        principalDetail: '起動用 SA（例：`tasks-caller@PROJECT.iam.gserviceaccount.com`、`roles/run.invoker` を付与）',
        tokenMechanism: '明示設定の OIDC ID トークン（`--oidc-service-account-email` と `audience=サービス URL`）',
      },
      {
        flow: 'マネージド基盤から Google API 呼び出し（Cloud Scheduler → Cloud Run ジョブ `:run`）',
        principalType: '自作 SA',
        principalDetail: '起動用 SA（例：`scheduler-caller@PROJECT.iam.gserviceaccount.com`、`roles/run.invoker` を付与）',
        tokenMechanism: '明示設定の OAuth アクセストークン（`--oauth-service-account-email`、宛先は `run.googleapis.com`）',
      },
      {
        flow: 'Google 基盤の裏方作業（Cloud Run 起動前のイメージ pull 等）',
        principalType: 'Google 管理サービスエージェント',
        principalDetail: 'Cloud Run サービスエージェント（`service-NUMBER@serverless-robot-prod.iam.gserviceaccount.com`）',
        tokenMechanism: 'Google 内部管理トークン（API 有効化で自動作成。クロス PJ 時のみ対象 AR へ閲覧権限を付与）',
      },
    ],
    examQuiz: {
      title: '第4週ウォーミングアップ：認証と観測の 2 軸を混ぜずに判定できるか？',
      scenario:
        '非公開の Cloud Run サービス（`https://manual-api.run.app`）が Cloud Storage を読み、さらに Cloud Build で毎日コンテナを作って Artifact Registry へ push し、本番の異常を検知・調査したい。次のうち最も正確な説明はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: 'Cloud Run と Cloud Storage は同じプロジェクトなので認証トークンは使われず、Cloud Logging も常に 400 日間すべて無料で保持される。',
          correct: false,
          rationale:
            '2 点とも誤りです。同じプロジェクトでも ADC が OAuth アクセストークンを自動取得して送ります。また 400 日・無料は `_Required`（Admin Activity 等）だけで、アプリログが入る `_Default` は既定 30 日・従量課金対象です。',
        },
        {
          id: 'B',
          label: 'B',
          text: 'ビルドは専用ビルド SA、イメージ pull は Cloud Run サービスエージェント、実行時の GCS 読み取りは実行時 SA（ADC 自動取得）が担い、異常検知は Cloud Monitoring、個別原因調査は Cloud Logging が担う。',
          correct: true,
          rationale:
            '正解。3 つの名札（ビルド SA／サービスエージェント／実行時 SA）と、ADC の裏側、そしてメトリクス（検知）とログ（原因調査）の役割分担がすべて正しく整理されています。',
        },
        {
          id: 'C',
          label: 'C',
          text: '開発者・ビルド・実行・呼び出しのすべてで同じ 1 つのサービスアカウントに `Editor` を付けておけば、トークンの違いを気にせず安全に運用できる。',
          correct: false,
          rationale:
            '最小権限の原則に反し、ビルド環境の侵害や 1 か所の不備が本番データ改ざんへ直結します。またトークン種別（OIDC vs OAuth）は宛先で決まるため、SA を 1 つにしても解消しません。',
        },
      ],
      summary:
        '第1〜4週を通した土台は「① どの名札か（自作 SA か Google 管理サービスエージェントか）」「② トークンはどう付くか（ADC 自動か明示設定か／OIDC か OAuth か）」「③ 症状は Monitoring、個別原因は Logging で追う」の 3 本柱です。',
    },
    thinkingChart: [
      {
        label: '1. まず「誰の名札か」を 2 種類に分ける',
        detail:
          'アプリやビルド・起動に割り当てる「自作 SA（ユーザー管理）」と、API 有効化時に Google が自動作成して裏方処理を担う「Google 管理サービスエージェント」を明確に区別する。',
      },
      {
        label: '2. 次に「トークンはどう付くか」と「宛先は何か」を揃える',
        detail:
          '自分のコード内は ADC がメタデータサーバー等から自動取得。Scheduler や Tasks のように設定で呼ぶときは明示指定。宛先が自作サービス（`*.run.app`）なら OIDC ID トークン、Google API（`*.googleapis.com`）なら OAuth アクセストークン。',
      },
      {
        label: '3. 第4週のパイプラインを「作る → 見る → 検証して戻す」の順で捉える',
        detail:
          'Cloud Build で `@sha256:` を作り、Cloud Logging（構造化ログ・監査ログ）と Cloud Monitoring（メトリクス・アラート）で観測し、0% → タグ検証 → カナリア → 切り戻し＋復旧観測で安全に届ける。',
      },
    ],
    decisionPrinciple:
      '**ADC は「トークン不要」ではなく「コード内で自動取得」。** 宛先が自作サービスなら OIDC ID トークン、Google API なら OAuth アクセストークン。異常の検知は Monitoring、個別原因の特定は Logging が受け持つ。',
    deepDiveParagraphs: [
      {
        heading: '第1〜3週を貫く認証・ID 基盤の 3 つの軸',
        body: '第3週で急にややこしく見えやすかったのは、「同じプロジェクト内なら動く」ように見えていた第1週の裏側と、第3週で増えた裏方主体が一度に重なったためです。ここで 3 つの軸を完全に固定します。\n第1の軸は **自作 SA（ユーザー管理） vs Google 管理サービスエージェント** です。自作 SA は自分が作成し、実行時 ID・ビルド ID・起動用 ID として最小権限を付けます。一方、サービスエージェント（`service-NUMBER@gcp-sa-...` や `@serverless-robot-prod`）は Google が裏方の配送やトークン発行のために自動生成する主体です。普段は同じプロジェクト内の基本権限を自動で持ちますが、別プロジェクトの Artifact Registry から pull するときや、Log Router シンクで外部バケットへ書くときなど「境界をまたぐ瞬間」に表へ出てきます。\n第2の軸は **ADC（自動取得） vs マネージドサービス設定（明示指定）** です。Cloud Run や Cloud Build 上のコードから Google Cloud SDK を呼ぶときは、ADC が裏側でメタデータサーバーへ取りに行って短命の OAuth アクセストークンを自動で添付します。一方、Cloud Scheduler や Cloud Tasks には自分のコードがないため、「どの起動用 SA で、OIDC と OAuth のどちらを付けるか」を設定で明示します。\n第3の軸は **OIDC ID トークン vs OAuth アクセストークン** です。OIDC ID トークンは `aud`（宛先 URL）が刻まれた「宛先付き身分証」で、自作の非公開 Cloud Run サービス（`*.run.app`）の入口で使います。OAuth アクセストークンは Google Cloud の公式 API（`*.googleapis.com`）を叩くための「入館証」です。',
        callout:
          '第4週以降のすべての単元では、新しい連携が出るたびに「誰の名札か」「トークンはどう付くか」の 2 行フォーマットで毎回第1週の土台と接続します。',
      },
      {
        heading: '第4週の全体地図：作る（Build）・見る（Logging / Monitoring）・守って届ける（検証と復旧）',
        body: '第4週は第1段階（1〜4 週）の締めくくりです。ここまで作ってきた社内マニュアル回答アプリに、本番運用に不可欠な「自動ビルド」と「可観測性（Observability）」と「リリース検証手順」を載せます。\n流れは時間軸で 4 段階です。① **Cloud Build** がソースコードをテスト・コンテナ化し、Artifact Registry へ不変の `@sha256:` ダイジェストで登録します。② **Cloud Run** がそのダイジェストを 0% トラフィック＋リビジョンタグで受け取り、事前検証を行います。③ **Cloud Logging** がリクエストログ（入口）と構造化アプリログ（実行）、さらに設定変更の監査ログを記録し、**Cloud Monitoring** がエラー率・レイテンシ・インスタンス数・ログベースメトリクスを監視してアラートを出します。④ 異常を検知したら再ビルドせず旧リビジョンへ即切り戻し、メトリクスとログで実際にエラーが止まったことを確認して復旧を完了します。',
      },
    ],
    boundaryQa: [
      {
        question: 'Cloud Run のアプリコードから別の非公開 Cloud Run サービス（`*.run.app`）を呼ぶときは、ADC が自動で OIDC ID トークンも付けてくれる？',
        answer:
          'いいえ、GCS や Firestore の公式クライアントライブラリと違い、一般的な HTTP クライアント（`requests` や `fetch`）は自動で ID トークンを付けてくれません。同じメタデータサーバー（`.../instance/service-accounts/default/identity?audience=https://target.run.app`）または Google Auth ライブラリの `fetch_id_token` を使って、宛先 URL を指定した OIDC ID トークンを取得し `Authorization: Bearer <token>` へ載せて送ります。',
        takeaway: 'Google API 向け SDK は ADC が OAuth を自動添付。自作 Cloud Run 間の HTTP 呼び出しは宛先 `aud` を指定して ID トークンを取得して添付する。',
      },
      {
        question: 'サービスエージェントの権限が足りないのか、自作 SA の権限が足りないのか、どう見分ける？',
        answer:
          '「その操作をどのタイミングで誰が実行しているか」で切り分けます。コンテナ起動前のイメージ pull や、Scheduler/Tasks がトークンを発行する裏方処理、Log Router シンクの転送は Google 管理のサービスエージェント（または `writerIdentity`）。一方、コンテナ起動後のアプリ処理や、宛先 Cloud Run 入口での呼び出し元チェック、ビルドステップ内のコマンド実行は自作 SA（実行時 SA・起動用 SA・ビルド SA）です。',
        takeaway: '「基盤の裏方操作」はサービスエージェント、「設定で割り当てた処理・呼び出し」は自作 SA。',
      },
    ],
    miniQuiz: {
      prompt: '「ADC を使うと同じプロジェクト内ではトークン認証が不要になる」という説明は正しいですか？',
      answer:
        '誤りです。同じプロジェクト内でもすべての Google Cloud API 呼び出しにはトークン認証が行われます。ADC はコードに鍵や取得処理を書かなくても、クライアントライブラリが実行環境のメタデータサーバー等から短命の OAuth アクセストークンを自動取得して添付してくれる仕組みです。',
    },
    flipCondition:
      'もし呼び出し元が Google Cloud の外（GitHub Actions やオンプレミスなど、メタデータサーバーが届かない環境）なら、メタデータサーバー経由の ADC ではなく Workload Identity Federation（WIF）で外部 OIDC トークンを Google の短命トークンへ交換します。',
    docLinks: [
      { label: 'Application Default Credentials（ADC）の仕組み', url: 'https://docs.cloud.google.com/docs/authentication/application-default-credentials' },
      { label: 'サービスエージェントとサービスアカウントの違い', url: 'https://docs.cloud.google.com/iam/docs/service-account-types' },
      { label: '認証トークンの種類（ID トークン vs アクセストークン）', url: 'https://docs.cloud.google.com/docs/authentication/token-types' },
    ],
    ankiCardIds: ['pca-w04-001', 'pca-w04-002', 'pca-w04-003'],
    labPredictionPrompt: '自分の言葉で「自作 SA」「Google 管理サービスエージェント」「ADC」「OIDC」「OAuth」の関係を 3 行で書くとどうなるか？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
  {
    id: 'w04-p1',
    week: 4,
    part: 1,
    domain: 'ビルド・CI',
    shortTitle: 'Cloud Build とビルド用 SA',
    title: 'Cloud Build：テストからコンテナ作成までの権限と再現性',
    tagline:
      '`cloudbuild.yaml` のステップ実行・専用ビルド SA の最小権限・ログバケット制約・`@sha256:` 固定出力を時間軸で整理する',
    story: {
      episodeLabel: '第13話',
      hookTitle: '手元の `--source .` を卒業し、再現できるビルドラインを専用 SA で組む',
      request:
        '社内マニュアル回答アプリの開発メンバーが 2 人に増えた。これまで各自の Mac から `gcloud run deploy --source .` を叩いていたが、テストを通さずにデプロイされたり、誰がどのコミットから作ったイメージか追えなくなったりした。ソースコードの構文チェック・ユニットテスト・Docker ビルド・Artifact Registry への push を Cloud Build の `cloudbuild.yaml` にまとめ、専用ビルド SA で安全に回したい。',
      goal:
        'テスト合格後にだけイメージを Artifact Registry へ登録し、不変ダイジェスト（`@sha256:`）を次工程へ渡せる Cloud Build 構成を、最小権限の専用ビルド SA で構築する。',
      challenge:
        '既定のビルド SA をやめて専用ビルド SA（`--service-account`）を指定した途端、「ビルドログの保存先設定がない」とビルド開始前にエラーが出た。さらに「ビルド用 SA」「Cloud Build サービスエージェント」「実行時 SA」の 3 つの違いも整理が必要になった。',
      nextBridge: {
        nextLessonId: 'w04-p2',
        nextLabel: '第14話：Cloud Logging の構造化ログ・監査ログ・ログ ルーターへ',
        teaser:
          'テスト済みのコンテナを `@sha256:` で再現性高く作れるようになりました。ところがリリース後、本番で一部ユーザーがエラーを踏んだのに、アプリのログが平文で追えず原因特定に 1 時間かかってしまいます。',
      },
    },
    visualTypeLabel: 'Cloud Build ライフサイクル図 ＋ 主体・トークン定型チェック ＋ 既定 SA vs 専用 SA 対比',
    estimatedMinutes: 7,
    identityFlows: [
      {
        flow: 'ビルド投入（開発者 / トリガー → Cloud Build API）',
        principalType: '開発者 / 呼び出し元',
        principalDetail: '開発者アカウント（`roles/cloudbuild.builds.editor` ＋ 専用ビルド SA への `roles/iam.serviceAccountUser`）',
        tokenMechanism: 'OAuth アクセストークン（`gcloud` が自動で `cloudbuild.googleapis.com` へ送信）',
      },
      {
        flow: 'ステップ実行・イメージ push（Cloud Build → Artifact Registry）',
        principalType: '自作 SA',
        principalDetail: '専用ビルド SA（例：`cb-builder@PROJECT.iam.gserviceaccount.com`、`roles/artifactregistry.writer`）',
        tokenMechanism: 'ADC 自動取得（ビルドワーカー内のメタデータサーバーから OAuth アクセストークンを自動取得）',
      },
      {
        flow: 'ビルドログ出力（Cloud Build → Cloud Logging）',
        principalType: '自作 SA',
        principalDetail: '専用ビルド SA（`roles/logging.logWriter` ＋ `options.logging: CLOUD_LOGGING_ONLY`）',
        tokenMechanism: 'ADC 自動取得（ビルド基盤が専用ビルド SA の権限で Cloud Logging へ書き込み）',
      },
      {
        flow: 'リポジトリ接続・裏方管理（Cloud Build 基盤）',
        principalType: 'Google 管理サービスエージェント',
        principalDetail: 'Cloud Build サービスエージェント（`service-NUMBER@gcp-sa-cloudbuild.iam.gserviceaccount.com`）',
        tokenMechanism: 'Google 内部管理トークン（GitHub 接続や Secret Manager 連携などの裏方制御を担当）',
      },
    ],
    examQuiz: {
      title: '専用ビルド SA で Cloud Build を組むときの正しい構成は？',
      scenario:
        'セキュリティ要件で「既定の強いサービスアカウントを使わず、ユーザー管理の専用ビルド SA でテスト・コンテナビルド・Artifact Registry への push・Cloud Logging へのビルドログ保存だけを行わせたい」と求められました。本番の Cloud Storage や Firestore はビルド中に触らせません。最も適切な設定はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '専用ビルド SA に `roles/artifactregistry.writer` と `roles/logging.logWriter` を付与し、`cloudbuild.yaml` に `options.logging: CLOUD_LOGGING_ONLY`（またはユーザー所有ログバケット）を明示して `--service-account` で実行する。',
          correct: true,
          rationale:
            '正解。専用ビルド SA にはビルドとログ出力に必要な最小権限だけを付与し、Google 管理の既定ログバケットを使えない制約に対して `CLOUD_LOGGING_ONLY` 等を明示するのが公式ベストプラクティスです。',
        },
        {
          id: 'B',
          label: 'B',
          text: '専用ビルド SA に Cloud Run の実行時 SA と同じロール（Firestore・本番 GCS 権限）をまとめ、`options.logging` は省略して既定に任せる。',
          correct: false,
          rationale:
            'ビルド SA に本番データ権限を混ぜるのは最小権限違反です。また `--service-account` 指定時にログ出力先を省略すると、Google 管理ログバケットへの書き込みが許可されずビルド開始前にエラーになります。',
        },
        {
          id: 'C',
          label: 'C',
          text: '専用ビルド SA の JSON キーを発行してリポジトリの `cloudbuild.yaml` にコミットし、ステップ内で `gcloud auth activate-service-account` する。',
          correct: false,
          rationale:
            '長期 JSON キーをリポジトリへ置くのは重大なセキュリティ事故の原因です。Cloud Build ワーカー内では割り当てた専用ビルド SA の短命トークンを ADC で自動取得できます。',
        },
      ],
      summary:
        'Cloud Build は「専用ビルド SA に最小権限（AR 書込＋ログ書込のみ）」＋「`options.logging` 明示」＋「テスト合格後だけイメージを push して `@sha256:` を出力」の 3 点で安全な CI ラインになります。',
    },
    thinkingChart: [
      {
        label: '1. 時間軸でビルドの各フェーズを切り分ける',
        detail:
          '① 事前準備（SA・AR・権限）→ ② 投入（`gcloud builds submit` / Git トリガー）→ ③ ステップ順次実行（`/workspace` 共有でテスト → ビルド）→ ④ Artifact Registry へ push（`@sha256:` 確定）→ ⑤ 次工程デプロイ。',
      },
      {
        label: '2. ビルド SA・サービスエージェント・実行時 SA を絶対に混ぜない',
        detail:
          'ビルド SA は「箱を作って倉庫へ入れる職人」、Cloud Run サービスエージェントは「倉庫から運ぶ配送員」、実行時 SA は「本番で接客する店員」。職人に本番データベースの鍵は渡さない。',
      },
      {
        label: '3. テスト失敗で止まる順番と、不変ダイジェスト出力を固定する',
        detail:
          'テストステップを `docker build` / `images:` より前に置けば、テスト失敗時点でビルドが中断されて壊れたイメージが倉庫へ入らない。',
      },
    ],
    decisionPrinciple:
      '専用ビルド SA には「AR 書き込み＋ログ書き込み」だけを与え、**`options.logging` を明示する**。テストをビルドより前に置き、次工程へはタグではなく `@sha256:` ダイジェストを渡す。',
    deepDiveParagraphs: [
      {
        heading: 'ライフサイクルと階層構造：`cloudbuild.yaml` は `/workspace` を引き継ぐコンテナのバトンリレー',
        body: 'Cloud Build の階層構造は **「プロジェクト ＞ ロケーション（グローバル または `asia-northeast1` 等のリージョン）＞ トリガー ／ ビルド実行（Build ID）＞ ステップ（Step）」** です。\n`cloudbuild.yaml` に書いた各 `steps` は、指定したコンテナイメージ（例：`python:3.12-slim` や `gcr.io/cloud-builders/docker`）として 1 つずつ順番に起動されます。重要なのは、同じビルド内の全ステップで作業ディレクトリ `/workspace` が引き継がれる点です。ステップ 1 で構文チェックやユニットテストを走らせ、失敗（終了コード 0 以外）すればその場でビルドが止まり、ステップ 2 の Docker ビルドも末尾の `images:` による Artifact Registry push も実行されません。\nなおビルド全体のタイムアウト既定値は **10 分**（設定上限は **24 時間**）です。また第1〜2週で使った `gcloud run deploy --source .` は、実はこの Cloud Build（ソースのアップロード → Buildpacks または Dockerfile でビルド → Artifact Registry へ push）を裏側で 1 コマンドにまとめて呼んでいるだけ、という構造的なつながりも押さえておきましょう。',
      },
      {
        heading: '既定 SA の落とし穴と、専用ビルド SA 指定時の必須設定（`options.logging`）',
        body: '実機で最も詰まりやすいのが **ビルド用 SA とログバケットの制約** です。以前の Google Cloud ではプロジェクト作成時に `PROJECT_NUMBER@cloudbuild.gserviceaccount.com`（レガシー Cloud Build SA）が既定で使われていましたが、2024 年以降の新規プロジェクトでは Compute Engine デフォルト SA（`PROJECT_NUMBER-compute@developer.gserviceaccount.com`）へ既定が移行するなど、時期や組織ポリシーによって既定 SA の挙動が変わります。\nそのため本番・学習とも、既定 SA 任せにせず **自分で作った専用ビルド SA を `--service-account`（トリガーなら `serviceAccount` フィールド）で明示する** のが確実です。ただし専用ビルド SA を指定した場合、Google 管理の既定ビルドログバケットは使えません。`cloudbuild.yaml` に **`options.logging: CLOUD_LOGGING_ONLY`**（Cloud Logging へ直接書く）または **`options.defaultLogsBucketBehavior: REGIONAL_USER_OWNED_BUCKET`**（自分所有のリージョンバケットを使う）を指定し、専用ビルド SA へ `roles/logging.logWriter`（GCS 出力を併用するならバケットへの書き込み権限）を付け忘れると、ビルド開始直前にエラーで止まります。',
        callout:
          'さらに専用ビルド SA を使って `gcloud builds submit` を実行する開発者・外部 CI 側には、その専用ビルド SA に対する `roles/iam.serviceAccountUser`（`iam.serviceAccounts.actAs`）が必要です。第1週の Cloud Run デプロイとまったく同じ文法です。',
      },
      {
        heading: '順番を飛ばしたときの壊れ方：テスト後回し・タグ固定・権限の混ぜすぎ',
        body: '工場の出荷ラインにたとえると、検品（テスト）を梱包・出荷（Artifact Registry への push）の後に回すと、不良品がすでに倉庫の棚（しかも `:latest` という同じ付箋）に並んでしまいます。Cloud Build では必ず **① 静的検査・ユニットテスト → ② コンテナビルド → ③ Artifact Registry へ push（コミット SHA タグ付与＆`@sha256:` 確認）→ ④ 0% デプロイ＆検証** の順を守ります。\nまた、ビルドの中で本番の DB 参照や本番デプロイまで 1 つの強い SA でやらせると、依存パッケージのインストール処理（`pip install` や `npm ci`）に悪意あるコードが紛れ込んだとき、ビルド SA の権限で本番データを抜き取られるサプライチェーン攻撃のリスクが生まれます。「ビルド SA（作るだけ）」と「デプロイ SA（配備するだけ）」と「実行時 SA（本番で動かすだけ）」を分けるのが PCA の標準設計です。',
      },
    ],
    boundaryQa: [
      {
        question: 'じゃあ Cloud Build のステップ内で `gcloud run deploy` まで一気に実行したいとき、ビルド SA にはどの権限を追加すればいい？',
        answer:
          'デプロイを同じビルド内で行うなら、ビルド SA に ① `roles/run.developer`（Cloud Run の更新権限）と、② Cloud Run の**実行時 SA に対する** `roles/iam.serviceAccountUser`（`actAs`）を追加します。ただし本番環境では、ビルド用 SA に本番デプロイ権限まで持たせず「ビルド（CI）とデプロイ（CD：Cloud Deploy や別ステップ）で SA を分ける」構成の方が安全です。',
        takeaway: 'ビルドとデプロイを同じ SA にまとめると最小権限が崩れやすい。分ける場合は CI 用 SA と CD 用 SA を独立させる。',
      },
      {
        question: 'Cloud Build のトリガー（GitHub push で自動起動）を使うとき、ビルドを高速化するキャッシュや機密値の扱いは？',
        answer:
          'ビルド中に必要なテスト用 API キーなどの秘密値は、`cloudbuild.yaml` に平文で書かず `availableSecrets` で Secret Manager から取得し、専用ビルド SA へ対象シークレット単体の `roles/secretmanager.secretAccessor` を付けます。またビルドの高速化には Artifact Registry をキャッシュ先にした Kaniko / Docker Buildx キャッシュや、依存関係変更の少ないレイヤーを Dockerfile の上部に置く工夫が効きます。',
        takeaway: 'ビルド時の秘密値も平文・JSON キー厳禁。Secret Manager ＋ 対象シークレット単体の `secretAccessor` を使う。',
      },
    ],
    miniQuiz: {
      prompt: 'ユーザー管理の専用ビルド SA で Cloud Build を実行するとき、Artifact Registry 書き込み権限以外に忘れがちな 2 つの必須設定は何ですか？',
      answer:
        '① `cloudbuild.yaml` でのログ出力先明示（`options.logging: CLOUD_LOGGING_ONLY` またはユーザー所有バケット設定）と専用ビルド SA への `roles/logging.logWriter`、② ビルド投入者側への専用ビルド SA に対する `roles/iam.serviceAccountUser`（`actAs`）です。',
    },
    flipCondition:
      'もし組織の既存 CI が GitHub Actions で完結しており、Google Cloud 側へはビルド済みイメージの push とデプロイだけを行いたい場合は、Cloud Build を使わず GitHub Actions ＋ Workload Identity Federation（WIF・第1週 Part 2）でキーレス連携する構成へ反転します。',
    docLinks: [
      { label: 'Cloud Build の概要とビルド構成ファイル（cloudbuild.yaml）', url: 'https://docs.cloud.google.com/build/docs/build-config-file-schema' },
      { label: 'ユーザー指定のサービスアカウントでビルドを実行する', url: 'https://docs.cloud.google.com/build/docs/securing-builds/configure-user-specified-service-accounts' },
      { label: 'Cloud Build のビルドログの保存設定', url: 'https://docs.cloud.google.com/build/docs/securing-builds/store-manage-build-logs' },
    ],
    ankiCardIds: ['pca-w04-004', 'pca-w04-005', 'pca-w04-006'],
    labPredictionPrompt: '専用ビルド SA を指定した Cloud Build で、ログ設定を省略した場合と `roles/artifactregistry.writer` を外した場合で、エラーの起きるタイミングはどう違うか？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
  {
    id: 'w04-p2',
    week: 4,
    part: 2,
    domain: 'ログ・監査',
    shortTitle: 'Cloud Logging と監査・保持',
    title: 'Cloud Logging：構造化ログ・監査ログ・ログ ルーターと保持設計',
    tagline:
      'リクエストログ vs 構造化コンテナログの切り分け、4 種の監査ログ、`_Required`（400日）と `_Default`（30日）・シンク転送を整理する',
    story: {
      episodeLabel: '第14話',
      hookTitle: '平文 `print()` を卒業し、1 分で原因層と操作履歴を追えるログ基盤を作る',
      request:
        'マニュアル回答 API で「たまにエラー画面になる」と問い合わせが来た。ところが Cloud Logging を開くと、`print("error occurred")` のような平文ログばかりで、重要度（`severity`）もすべて `DEFAULT` 扱いのまま埋もれていた。しかも「誰が先月 IAM 設定を変更したか 1 年分保存してほしい」という監査要件も追加された。',
      goal:
        '① 入口エラー（401/403/429）とアプリエラー（500）をログ種別で即座に見分け、② 構造化 JSON ログ＋トレース相関で 1 リクエストの全ログを束ね、③ 監査ログ（Admin Activity / Data Access）と Log Router（保持期間・シンク・除外）を要件通りに設計する。',
      challenge:
        '「Data Access 監査ログは最初から全部取れているはず」「シンクを作れば過去ログも GCS にコピーされるはず」と思い込むと、本番監査や障害調査の当日に記録が空で詰んでしまう。',
      nextBridge: {
        nextLessonId: 'w04-p3',
        nextLabel: '第15話：Cloud Monitoring のメトリクス・ログベース指標・アラート設計へ',
        teaser:
          '障害が起きた後に 1 分で原因を追える構造化ログと監査ログが整いました。次の課題は「ユーザーから問い合わせが来る前に、システム自身が異常に気づいて通知する」監視とアラートの設計です。',
      },
    },
    visualTypeLabel: 'Cloud Logging 経路図（2 種の Run ログ・4 種の監査ログ・Log Router 分岐）',
    estimatedMinutes: 7,
    identityFlows: [
      {
        flow: 'コンテナ標準出力の自動収集（Cloud Run → Cloud Logging）',
        principalType: 'Google 管理サービスエージェント',
        principalDetail: 'Cloud Run ランタイム基盤が `stdout` / `stderr` と入口リクエストログを自動収集',
        tokenMechanism: 'アプリコード側のトークン実装不要（実行基盤が自動で Cloud Logging へ送信）',
      },
      {
        flow: 'ログシンクによる外部転送（Log Router → Cloud Storage / BigQuery / Pub/Sub）',
        principalType: 'Google 管理サービスエージェント',
        principalDetail: 'シンク固有のライター ID（`writerIdentity`：`service-NUMBER@gcp-sa-logging.iam.gserviceaccount.com` 等）',
        tokenMechanism: 'Google 管理トークン（宛先バケットへの `roles/storage.objectCreator` 等を `writerIdentity` に付与）',
      },
      {
        flow: 'SDK から Cloud Logging API へ直接書き込む場合（任意）',
        principalType: '自作 SA',
        principalDetail: '実行時 SA（`roles/logging.logWriter` を付与）',
        tokenMechanism: 'ADC 自動取得（メタデータサーバーから OAuth アクセストークンを取得して `logging.googleapis.com` へ送信）',
      },
    ],
    examQuiz: {
      title: '監査ログの長期保管とコスト最適化、どちらの設定が正しい？',
      scenario:
        'コンプライアンス要件で「① 誰が IAM や Cloud Run の設定を変更したかの記録（Admin Activity）を 5 年間安価に改ざん防止つきで保管したい」「② 毎秒大量に発生するヘルスチェックの正常アプリログは課金を抑えるため保管不要」「③ Cloud Storage のオブジェクト読み取り履歴も本番バケットだけ記録したい」。最適な設計はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: 'Admin Activity を Log Router シンクで保持ポリシーロック付き Cloud Storage バケットへ転送し（`writerIdentity` へ書込権限付与）、ヘルスチェックログは `_Default` の除外フィルタで省き、Cloud Storage の Data Access 監査ログを明示的に有効化する。',
          correct: true,
          rationale:
            '正解。`_Required` の 400 日を超える 5 年保管＋改ざん防止は GCS（保持ポリシーロック）へのシンクが定石。不要な正常ログは除外フィルタで課金削減、Data Access は既定無効なので対象サービスだけ明示有効化します。',
        },
        {
          id: 'B',
          label: 'B',
          text: '`_Required` バケットの保持期間を 5 年（1825 日）へ延長し、Admin Activity 以外のログはすべて `_Required` の除外フィルタで落とす。Data Access は既定で有効なので設定不要。',
          correct: false,
          rationale:
            '3 点とも仕様と逆です。`_Required` の保持期間 400 日は変更不可で除外フィルタも使えません。また Data Access 監査ログは BigQuery を除き既定無効です。',
        },
        {
          id: 'C',
          label: 'C',
          text: '5 年後に必要になったらその時点で Cloud Storage 宛てのログシンクを作り、過去 5 年分のログをまとめて転送する。',
          correct: false,
          rationale:
            'ログシンクは作成以降に Log Router を通過した新規ログだけを転送します。過去ログは遡って転送されないため、最初からシンクを作って流しておく必要があります。',
        },
      ],
      summary:
        'Cloud Logging は「構造化 JSON＋トレース相関（調査速度）」「4 種の監査ログの既定有効・保持日数の差」「Log Router（シンク宛先選定＋`writerIdentity`＋除外フィルタ）」の 3 点が設計の核です。',
    },
    thinkingChart: [
      {
        label: '1. Cloud Run のログは「入口（requests）」と「中身（stdout/stderr）」の 2 層で見る',
        detail:
          '入口で止まった 401/403/429 は `requests` にしか出ない。アプリまで届いた処理は `stdout` に構造化 JSON で出し、`logging.googleapis.com/trace` で 1 件のリクエストに紐づける。',
      },
      {
        label: '2. 監査ログは「変更（Admin Activity）」と「データ閲覧（Data Access）」で既定値が真逆',
        detail:
          'Admin Activity と System Event は常に有効・400 日・無料。Data Access は BigQuery を除き既定無効で、必要なサービスだけ有効化する（課金と量に注意）。',
      },
      {
        label: '3. 保持と転送先は「目的（検索・長期保管・SQL 分析・即時連携）」で Log Router を分岐させる',
        detail:
          '短期調査は `_Default`（既定 30 日・延長可）、長期安価・WORM 保管は GCS シンク、SQL 集計分析は BigQuery シンク、外部 SIEM 連携は Pub/Sub シンク。',
      },
    ],
    decisionPrinciple:
      '**入口エラーは `requests` ログ、アプリ内部は構造化 `stdout`（JSON＋`severity`＋`trace`）。** 変更の監査（Admin Activity）は常時 400 日無料、データ閲覧（Data Access）は既定無効で必要時のみ有効化する。',
    deepDiveParagraphs: [
      {
        heading: '構造化 JSON ログとトレース相関：なぜ `print()` 平文ではなく 1 行 JSON なのか',
        body: 'Cloud Run のコンテナが標準出力（`stdout`）へ普通の文字列を出すと、Cloud Logging はそれを `textPayload` として保存し、重要度（`severity`）も既定の `DEFAULT` になります。これでは「エラーだけ絞る」「特定イベント名で集計する」ことが難しくなります。\n一方、アプリ側で **`{"severity":"ERROR","event":"manual_lookup_failed","message":"...","logging.googleapis.com/trace":"projects/PROJECT/traces/TRACE_ID"}`** のように 1 行の JSON で `stdout` へ出力すると、Cloud Logging が自動解析して `jsonPayload` へ格納し、`severity` フィールドも正式なエラー重要度として認識します。さらにリクエストヘッダー `X-Cloud-Trace-Context` から取り出したトレース ID を `logging.googleapis.com/trace` へ入れておくと、Cloud Logging 画面で入口の `requests` ログを展開したときに、その 1 件のリクエスト内で起きたアプリログだけが子要素としてまとまって表示されます。',
        callout:
          '重要：Cloud Run では Cloud Logging の専用クライアントライブラリで API を直接叩かなくても、`stdout` へ 1 行 JSON を書き出すだけで非同期・低レイテンシに構造化ログとして取り込まれます（ネットワーク遅延をアプリ処理へ載せない実務ベストプラクティス）。',
      },
      {
        heading: '4 種の Cloud Audit Logs と、`_Required` vs `_Default` バケットの正確な既定値',
        body: 'Google Cloud の操作履歴を残す Cloud Audit Logs には 4 種類あり、既定の有効状態と保管先バケットが明確に分かれています。\n・**Admin Activity（管理アクティビティ）**：IAM 変更、Cloud Run デプロイ、バケット作成などの設定変更。**常に有効・無効化不可・無料**で、`_Required` バケットに **400 日間**保持されます。\n・**System Event（システムイベント）**：Google 側の自動メンテナンスやライブマイグレーション等。**常に有効・無料**で、`_Required` バケットに **400 日間**保持されます。\n・**Data Access（データアクセス）**：Cloud Storage のオブジェクト読み取り、Firestore の読み書き、Secret Manager のシークレット値アクセスなど。件数が膨大になり得るため **BigQuery を除き既定は無効** です。必要なサービスだけ明示的に有効化し、`_Default` バケット（**既定 30 日保持・1 日〜3650 日まで変更可**・取り込み量に応じた課金対象）へ入ります。\n・**Policy Denied（ポリシー拒否）**：VPC Service Controls や組織ポリシー等で拒否された記録。既定有効で `_Default` へ入ります。',
      },
      {
        heading: 'Log Router の仕組み：シンク（宛先 3 択）と除外フィルタ、順番を飛ばすと壊れる点',
        body: 'すべてのログはまず **Log Router** を通過し、設定されたルール（シンクと除外フィルタ）で振り分けられます。宛先の使い分けは PCA 試験の定番です。\n・**Cloud Storage シンク**：数年間の安価な長期アーカイブ、コンプライアンス要件（保持ポリシーロックによる改ざん防止＝WORM）。\n・**BigQuery シンク**：大量ログに対する SQL での横断検索・月次集計・セキュリティ分析。\n・**Pub/Sub シンク**：外部 SIEM（Splunk / Datadog 等）や Cloud Run / Dataflow へのリアルタイム連携。\nここで手順を飛ばして壊れやすい点が 2 つあります。1 つ目は **シンク作成時に自動生成される `writerIdentity` への宛先書き込み権限付与** を忘れると、シンクが存在しても転送がサイレントに失敗し続ける点です。2 つ目は **「除外フィルタはシンクより後、対象バケット（`_Default` 等）への取り込み前」に効く** 点です。そのため「`_Default` には入れず課金を抑えたいが、長期保管のため GCS シンクへは流したい」という構成が実現できます（ただし `_Required` バケットは除外不可）。',
      },
    ],
    boundaryQa: [
      {
        question: 'ログにユーザーのメールアドレスや API キー、認証ヘッダー（`Authorization: Bearer ...`）をそのまま出してもいい？',
        answer:
          '絶対に出してはいけません。ログは運用者や分析基盤へ広く閲覧・転送されるため、トークンや秘密値、不要な個人情報（PII）をログへ書くと二次漏えいの温床になります。ログへ載せるのは `request_id`・`revision_name`・`event`・HTTP ステータス・エラーコードなど調査に必要な最小限の識別子に留めます。',
        takeaway: '構造化ログは「原因特定に必要な識別子だけ」を出し、トークン・秘密値・生の個人情報は絶対に記録しない。',
      },
      {
        question: '複数プロジェクト（本番・開発・共有基盤）の監査ログを 1 か所へ集めたいときは、プロジェクトごとにシンクを 50 個作るの？',
        answer:
          'いいえ。Log Router のシンクはプロジェクト単位だけでなく、**組織（Organization）やフォルダ（Folder）単位で集約シンク（Aggregated Sink）** を作れます（`--include-children`）。第1週のリソース階層と同じ構造で、上位に 1 つ集約シンクを置けば将来追加される配下プロジェクトのログも漏れなく集約できます。',
        takeaway: '全社・部門横断のログ集約は「組織／フォルダの集約シンク（`--include-children`）」を使う。',
      },
    ],
    miniQuiz: {
      prompt: 'Cloud Storage のバケットから誰がどのオブジェクトを読み取ったかを監査したいとき、初期状態のまま Cloud Logging を見れば記録されていますか？',
      answer:
        '記録されていません。オブジェクトの読み取りは「Data Access 監査ログ」に該当し、BigQuery を除くほとんどのサービスで既定無効のため、IAM の監査ログ設定で Cloud Storage の DATA_READ を明示的に有効化する必要があります。',
    },
    flipCondition:
      'もし「過去の個別ログを 1 件ずつ検索する」のではなく、「毎分の 5xx エラー率や p95 レイテンシをリアルタイムにグラフ化し、しきい値超過でアラートを鳴らす」のが目的なら、Cloud Logging 単体ではなく次話の Cloud Monitoring（システムメトリクス／ログベースメトリクス）を組み合わせる設計へ移ります。',
    docLinks: [
      { label: 'Cloud Run のロギングと構造化ログ（トレース相関）', url: 'https://docs.cloud.google.com/run/docs/logging' },
      { label: 'Cloud Audit Logs の種類と既定設定', url: 'https://docs.cloud.google.com/logging/docs/audit' },
      { label: 'Log Router の概要（シンク・バケット・除外フィルタ）', url: 'https://docs.cloud.google.com/logging/docs/routing/overview' },
    ],
    ankiCardIds: ['pca-w04-007', 'pca-w04-008', 'pca-w04-009', 'pca-w04-010'],
    labPredictionPrompt: 'Cloud Run の `stdout` へ 1 行 JSON で `severity: "ERROR"` を出した場合と、平文 `print("ERROR: ...")` を出した場合で、Cloud Logging のフィルタ検索性はどう変わるか？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
  {
    id: 'w04-p3',
    week: 4,
    part: 3,
    domain: '監視・アラート',
    shortTitle: 'Cloud Monitoring とアラート',
    title: 'Cloud Monitoring：メトリクス・ログベース指標・アラート設計',
    tagline:
      '「メトリクスで検知 → ログで原因特定」の分業、p95 レイテンシ、ログベースメトリクスの高カーディナリティ罠、ノイズを抑えるアラート設計を掴む',
    story: {
      episodeLabel: '第15話',
      hookTitle: '問い合わせが来る前に気づき、しかも誤報で疲弊しない監視を組む',
      request:
        '構造化ログで調査は速くなったが、障害に気づくきっかけが「ユーザーからのチャット連絡」のままでは本番運用として不十分だ。運用チームから「① 5xx エラー率や応答遅延（p95）の異常を自動検知したい」「② アプリが出した特定の業務エラー JSON（`event="manual_lookup_failed"`）をグラフ化してアラートにしたい」「③ 一瞬の通信揺らぎで夜中に何度も起こされるアラート疲れは避けたい」と要望を受けた。',
      goal:
        'Cloud Run の標準システムメトリクスとログベースメトリクスを正しく使い分け、持続時間（Duration）や適切なラベル設計で信頼できるアラートポリシーを組む。',
      challenge:
        '最初は「平均レイテンシ」だけ見ていて 5% のユーザーが 10 秒待たされている異常を見逃したり、ログベースメトリクスのラベルへ `request_id` を入れて時系列数が上限突破しかけたりした。',
      nextBridge: {
        nextLessonId: 'w04-p4',
        nextLabel: '第16話：リリース検証・障害切り分け・切り戻しと復旧観測（第1段階総仕上げ）へ',
        teaser:
          'ビルド（Part 1）・ログ（Part 2）・メトリクスとアラート（Part 3）の三種の神器が揃いました。最終話では、意図的に壊したリビジョンを使って段階リリース → 異常検知 → 切り分け → 切り戻し → 復旧確認までを一気通貫でリハーサルします。',
      },
    },
    visualTypeLabel: 'Logging vs Monitoring 役割分担表 ＋ 指標選択シミュレータ ＋ アラートノイズ制御図',
    estimatedMinutes: 7,
    identityFlows: [
      {
        flow: '標準システムメトリクス送信（Cloud Run → Cloud Monitoring）',
        principalType: 'Google 管理サービスエージェント',
        principalDetail: 'Cloud Run 基盤がリクエスト数・レイテンシ・インスタンス数・CPU/メモリを自動送信',
        tokenMechanism: 'アプリコード側のトークン実装不要（Google 管理基盤が自動収集）',
      },
      {
        flow: 'ログベースメトリクス集計（Cloud Logging → Cloud Monitoring）',
        principalType: 'Google 管理サービスエージェント',
        principalDetail: 'Cloud Logging 基盤がフィルタ一致ログを自動カウント・分布集計して Monitoring へ供給',
        tokenMechanism: 'Google 内部連携（追加のアプリ権限やトークン実装不要）',
      },
      {
        flow: 'カスタムメトリクス直接送信（アプリ SDK → Cloud Monitoring API・必要時のみ）',
        principalType: '自作 SA',
        principalDetail: '実行時 SA（`roles/monitoring.metricWriter` を付与）',
        tokenMechanism: 'ADC 自動取得（メタデータサーバーから OAuth アクセストークンを取得して `monitoring.googleapis.com` へ送信）',
      },
    ],
    examQuiz: {
      title: '特定の業務エラーログを監視したいとき、最も安全で低コストな設計は？',
      scenario:
        'Cloud Run 上のマニュアル回答 API が出す構造化ログ（`jsonPayload.event="manual_lookup_failed"`）の発生件数をグラフ化し、5 分間連続で 1 分あたり 10 件を超えたら Slack へ通知したい。なおログには `request_id`（毎回固有）と `error_code`（5 種類）が含まれます。適切な設計はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: 'カウンター型のログベースメトリクスを作成し、ラベルには `error_code` だけを採用（`request_id` はラベルにしない）。アラートポリシーに持続時間（5 分）と通知チャネルを設定する。',
          correct: true,
          rationale:
            '正解。構造化ログからコード変更なしで集計できるカウンター型ログベースメトリクスが最適です。ラベルは値の種類が少ない `error_code` に絞り、`request_id` のような高カーディナリティ値はログ調査時に参照します。',
        },
        {
          id: 'B',
          label: 'B',
          text: 'カウンター型のログベースメトリクスを作成し、あとで個別リクエストを追えるように `request_id` をメトリクスラベルへ登録する。持続時間は 0 秒にして 1 件でも出たら即通知する。',
          correct: false,
          rationale:
            '毎回異なる `request_id` をメトリクスラベルにすると時系列数（カーディナリティ）が爆発して上限到達・高額課金の原因になります。また持続時間 0 秒は一瞬のノイズで誤報を連発します。',
        },
        {
          id: 'C',
          label: 'C',
          text: 'Cloud Billing の予算アラートを 100% に設定して、エラーが増えたときの課金増加で障害を検知する。',
          correct: false,
          rationale:
            '第1週 Part 4 で学んだ通り、予算アラートは数分〜数時間の非同期ラグがあるコスト通知であり、リアルタイムの障害検知には使えません。',
        },
      ],
      summary:
        'Cloud Monitoring は「システムメトリクス（まず最初に見る 4 指標）」「ログベースメトリクス（低カーディナリティラベル厳守）」「持続時間つきアラートポリシー」で、異常の早期発見とノイズ抑制を両立します。',
    },
    thinkingChart: [
      {
        label: '1. まず「メトリクスで症状を検知 → ログで 1 件の原因を特定」の順を固定する',
        detail:
          'メトリクスは「どれくらいの割合・速さ・台数か（傾向）」、ログは「どのリクエストで何が起きたか（個別事実）」。この 2 つを混ぜない。',
      },
      {
        label: '2. 最初に見るべき Cloud Run の 4 大システムメトリクス（Golden Signals）を揃える',
        detail:
          '① リクエスト数とステータス分類（`request_count` / `response_code_class`）、② レイテンシ（`request_latencies` の p50 / p95 / p99）、③ 稼働インスタンス数（`instance_count`）、④ CPU / メモリ利用率。',
      },
      {
        label: '3. 業務固有の指標はログベースメトリクスで補い、アラートには必ず「持続時間」と「行動基準」を付ける',
        detail:
          'ラベルは低カーディナリティ（数〜数十種類）に絞り、アラートには持続時間（Duration）と「鳴ったら何を確認して戻すか」の対応手順を紐づける。',
      },
    ],
    decisionPrinciple:
      '**メトリクスで症状を検知し、ログで個別原因を特定する。** 遅延は平均値ではなく p95/p99 を見て、メトリクスラベルに `request_id` のような無数に増える値は絶対に入れない。',
    deepDiveParagraphs: [
      {
        heading: 'ログ vs メトリクス：なぜ両方必要で、何を見分けるのか',
        body: '運用初心者が陥りやすいのが「ログがあれば監視も全部できる」「メトリクスがあればログはいらない」という極端な割り切りです。この 2 つは役割がまったく異なります。\n・**Cloud Monitoring（メトリクス）**：数値の時系列データです。「今 5xx が全体の何 % か」「応答時間の 95 パーセンタイル（p95）が 200ms から 3 秒へ跳ね上がったか」「インスタンス数が `max-instances` の上限に張り付いて 429 が出始めているか」という**全体の症状と変化**を低コストに常時監視・可視化・アラート発火するのに向いています。\n・**Cloud Logging（ログ）**：1 件ごとのイベント記録です。メトリクスで「14:05 から新リビジョン `v2` で 5xx が増えた」と検知した直後に、Logging を開いて `revision_name="v2" AND severity>=ERROR` で絞り込み、スタックトレースや `event`・`request_id` から**具体的なバグや権限不足の箇所**を特定します。',
        callout:
          '平均レイテンシの罠：100 件中 95 件が 50ms、残り 5 件が 10 秒（10,000ms）かかっても、平均値は約 547ms と一見平穏に見えます。ユーザーが体感する遅さを逃さないために、必ず **p95 や p99（パーセンタイル）** を監視します。',
      },
      {
        heading: 'ログベースメトリクス（カウンター型 vs 分布型）と高カーディナリティの罠',
        body: 'Cloud Run の標準メトリクスだけでは「特定の業務ロジックエラー（例：`manual_lookup_failed`）が何件起きたか」や「ログに記録した外部 API 応答時間の分布」は直接見えません。そこで使うのが **ログベースメトリクス（Log-based Metrics）** です。\n・**カウンター型（Counter）**：指定したログフィルタに一致したログの**件数**を数えます（例：`severity>=ERROR AND jsonPayload.event="manual_lookup_failed"`）。\n・**分布型（Distribution）**：一致したログの中の**数値フィールド**（例：`jsonPayload.externalApiMs`）を抽出し、ヒストグラムとして p50 / p95 / p99 を集計します。\nここで最も注意すべき仕様が **カーディナリティ（ラベルの組み合わせ数）** です。メトリクスは「ラベル値の組み合わせごと」に別々の時系列（Time Series）を作ります。`error_code`（5 種類）× `revision_name`（直近数個）なら安全ですが、`request_id` や `user_id` やフル URL パスをラベルにすると時系列数が数万〜数百万へ爆発し、課金急増や指標の切り捨て（ドロップ）を引き起こします。',
      },
      {
        heading: 'ノイズを抑えるアラート設計・Uptime Check・SLO の入口',
        body: 'アラートポリシーには「しきい値（例：5xx 率 > 5%）」だけでなく、**アライメント期間（データをまとめる時間幅：例 1 分）** と **持続時間（Duration：例 5 分間連続で超過したら発火）** を設定します。持続時間を 0 秒にすると、デプロイ切替の一瞬のエラーや一時的なネットワーク瞬断のたびに通知が飛び、運用者がアラートを無視する「アラート疲れ」を招きます。\nあわせて **Uptime Check（外形監視）** を使うと、Google の複数リージョンから定期的に HTTPS 疎通を確認し、「アプリが 1 件もトラフィックを受けていない夜間に実は落ちていた」という無通信障害も検知できます（ただし非公開 Cloud Run を監視する場合は認証設定やヘルスチェック専用経路の設計が必要）。\nさらに複数のプロジェクトをまとめて監視したいときは、監視用プロジェクトの **メトリクススコープ（Metrics Scope）** へ対象プロジェクトを追加するだけで 1 つのダッシュボードとアラート基盤から横断監視できます。なお、ここで学ぶ「5xx 率・p95 レイテンシ」は、第13週で詳しく扱う **SLO（サービスレベル目標）とエラーバジェット** の直接の土台になります。',
      },
    ],
    boundaryQa: [
      {
        question: 'ログベースメトリクスを作ったら、過去のログを遡って昨日の分もグラフに表示される？',
        answer:
          'いいえ。Log Router のシンクと同様、ユーザー定義のログベースメトリクスも**作成した時点以降に新しく届いたログ**から集計が始まります。過去のログ件数を振り返りたい場合は、Cloud Logging の Log Analytics（SQL クエリ）や BigQuery シンク側で集計します。',
        takeaway: 'ログベースメトリクスは「作成後」の新規ログから集計開始。過去分の集計は Log Analytics / BigQuery を使う。',
      },
      {
        question: '「CPU 使用率が 80% を超えたら即ページャー通知（深夜呼び出し）」というアラートは良い設計？',
        answer:
          '原則として良い設計ではありません。CPU 80% は Cloud Run が効率よく仕事をしている正常状態かもしれないからです。深夜に人を起こす高優先度アラートは「ユーザー体験が壊れている症状（5xx 率急増・p95 レイテンシ大幅悪化・外形疎通断）」に絞り、CPU やメモリ高騰のような原因系指標はダッシュボード確認や低優先度通知へ分けるのが SRE の基本です。',
        takeaway: 'アラートは「原因（CPU 等）」ではなく「ユーザーへの症状（エラー率・遅延・疎通断）」で鳴らす。',
      },
    ],
    miniQuiz: {
      prompt: 'ログベースメトリクスのラベルに `request_id` を指定してはいけない理由は何ですか？',
      answer:
        'リクエストごとに毎回異なる値が増え続ける（高カーディナリティ）ため、メトリクスの時系列数が爆発して上限到達・データ欠損・課金急増を引き起こすからです。個別 ID は Cloud Logging 側で検索し、メトリクスラベルには値の種類が限られる項目（`error_code` 等）だけを使います。',
    },
    flipCondition:
      'もし「アプリ内のどの関数や外部呼び出し（GCS・Firestore・外部 API）で何ミリ秒かかっているか」という 1 リクエスト内部の遅延内訳を見たい場合は、メトリクスやログだけでなく **Cloud Trace（分散トレース）** を併用してスパン単位でボトルネックを特定します。',
    docLinks: [
      { label: 'Cloud Monitoring の概要とメトリクススコープ', url: 'https://docs.cloud.google.com/monitoring/docs/monitoring-overview' },
      { label: 'Cloud Run のシステムメトリクス一覧', url: 'https://docs.cloud.google.com/monitoring/api/metrics_gcp#gcp-run' },
      { label: 'ログベースメトリクスの構成（カウンター型・分布型）', url: 'https://docs.cloud.google.com/logging/docs/logs-based-metrics' },
      { label: 'アラートポリシーの設計と持続時間', url: 'https://docs.cloud.google.com/monitoring/alerts' },
    ],
    ankiCardIds: ['pca-w04-011', 'pca-w04-012', 'pca-w04-013'],
    labPredictionPrompt: 'Cloud Run のエラー監視で、`request_count`（システムメトリクス）と `w4_manual_error_count`（ログベースメトリクス）はそれぞれどんな異常を補い合うか？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
  {
    id: 'w04-p4',
    week: 4,
    part: 4,
    domain: 'リリース検証',
    shortTitle: 'リリース検証・障害切り分け・復旧観測',
    title: 'リリース検証と復旧観測：意図的エラーをログとメトリクスで見分け、安全に戻す',
    tagline:
      '0% タグ検証 → カナリア → 4 層エラー切り分け → 即時切り戻し → 復旧後の 3 点観測までを統合し、第1段階（1〜4 週）を総仕上げする',
    story: {
      episodeLabel: '第16話（第1段階最終回）',
      hookTitle: '「壊れたリビジョン」を本番手順で迎え撃ち、切り分けから復旧確認までやり切る',
      request:
        'いよいよ第1段階（1〜4 週）の総仕上げ。社内マニュアル回答アプリの新バージョンをリリースするにあたり、本番で障害が起きたときに慌てないよう「意図的に 500 エラーを返す壊れたリビジョン」と「入口 403」を使った運用リハーサルを実施する。リリース前の合格条件、異常時の切り分け手順、切り戻しコマンド実行後に何を見て復旧完了と判断するかまでを標準手順書として固めたい。',
      goal:
        '① ビルド〜リリース検証の安全ゲート（0%＋`--tag` → カナリア 10% → 100%）、② 4 つの層でのエラー切り分け（入口 401/403 vs 実行時権限 403 vs アプリ 500 vs キャパシティ 429）、③ 切り戻し後の復旧観測チェック（メトリクス・ログ・疎通）を自分の言葉と実測で説明できるようにする。',
      challenge:
        '現場で最も多い失敗は「切り戻しコマンドが成功した瞬間に安心し、実はエラーが止まっていない（またはタグ URL 経由で壊れた版が呼ばれ続けている）ことに気づかない」こと。また、入口 403 と実行時 403 を見分けられず的外れな IAM 修正に時間を溶かすことも頻発する。',
      nextBridge: {
        nextLabel: '第1段階（1〜4 週）完了！次は第2段階（第5週：VPC とネットワーク設計）へ',
        teaser:
          'リクエスト 1 件の入口・認証・実行・保管・非同期・ビルド・ログ・監視・切り戻し復旧まで、第1段階の土台が 1 本の線で繋がりました。第4週ラボ完了後に Anki 運用方針を判断し、第5週からネットワーク設計へ進みます。',
      },
    },
    visualTypeLabel: 'リリース検証ゲート図 ＋ 4 層エラー切り分け診断 ＋ 復旧後観測チェックリスト',
    estimatedMinutes: 8,
    identityFlows: [
      {
        flow: '段階リリース操作（運用者 / CD → Cloud Run API）',
        principalType: '開発者 / 呼び出し元',
        principalDetail: '運用者または CD 用 SA（`roles/run.developer` ＋ 実行時 SA への `roles/iam.serviceAccountUser`）',
        tokenMechanism: 'OAuth アクセストークン（`gcloud run deploy` / `update-traffic` が `run.googleapis.com` へ送信）',
      },
      {
        flow: '0% タグ URL へのスモーク検証（検証者 → 非公開 Cloud Run `--tag=cand`）',
        principalType: '開発者 / 呼び出し元',
        principalDetail: '検証者または検証用 SA（対象 Cloud Run サービスの `roles/run.invoker`）',
        tokenMechanism: 'OIDC ID トークン（`gcloud auth print-identity-token` 等を `Authorization: Bearer` へ添付）',
      },
      {
        flow: '新旧リビジョンからのデータ参照（Cloud Run → Cloud Storage / Firestore）',
        principalType: '自作 SA',
        principalDetail: '実行時 SA（最小権限の `roles/storage.objectViewer`・`roles/datastore.user` 等）',
        tokenMechanism: 'ADC 自動取得（メタデータサーバーから OAuth アクセストークンを自動取得）',
      },
    ],
    examQuiz: {
      title: '本番カナリア 10% でエラーが増えたときの正しい切り分けと復旧手順は？',
      scenario:
        '新リビジョン `rev-v2` を 10% カナリア配信した直後、Cloud Monitoring で 5xx エラー率が 8% に跳ね上がりました。Cloud Logging を確認すると `resource.labels.revision_name="rev-v2"` だけで `severity=ERROR` の構造化 JSON ログが出ており、旧版 `rev-v1` の 5xx は 0% です。取るべき正しい順番はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: 'まず `rev-v1=100` へトラフィックを即時切り戻し（再ビルド不要）、その後に Cloud Monitoring の 5xx 率低下・Logging の直近エラー停止・本番 URL の 200 応答を確認して復旧を確定してから、`rev-v2` の原因修正へ進む。',
          correct: true,
          rationale:
            '正解。障害対応の第一優先は「止血（既存安定リビジョンへの即時切り戻し）」と「切り戻し後の実測による復旧確認」です。原因修正と再ビルドは本番を回復させたあとで落ち着いて行います。',
        },
        {
          id: 'B',
          label: 'B',
          text: '10% 配信のままソースコードを急いで修正し、Cloud Build で再ビルドして `:latest` を本番 100% へ上書きデプロイする。',
          correct: false,
          rationale:
            'ビルドとテストには数分かかるため、その間ずっと 10% のユーザーが 500 エラーを踏み続けます。また未検証の修正を `:latest` で 100% 投入すると二次障害のリスクが高まります。',
        },
        {
          id: 'C',
          label: 'C',
          text: '`update-traffic` で `rev-v1=100` を実行した瞬間（コマンド終了コード 0）をもって復旧完了とし、ログやメトリクスは確認せず終了する。',
          correct: false,
          rationale:
            'トラフィック割当コマンドの成功は設定反映の受付にすぎません。切り戻し後に本当に 5xx が 0% へ戻ったか、DB やキャッシュに影響が残っていないかをメトリクスとログで必ず実測確認します。',
        },
      ],
      summary:
        '安全なリリースは「0% タグ検証 → 少量カナリア → リビジョン別の観測比較 → 異常時は即止血（旧版 100%）→ 復旧後の 3 点実測確認」の順で回します。',
    },
    thinkingChart: [
      {
        label: '1. リリース前：0%（`--no-traffic`）＋ `--tag=cand` で本番無影響のスモークテストを通す',
        detail:
          '起動確認（Startup Probe 通過＝Ready）だけでなく、タグ URL へ実際にリクエストを送って期待する 200 応答と構造化ログが出ることを先に確かめる。',
      },
      {
        label: '2. 異常発生時：4 つの層（入口／実行時権限／アプリ／キャパシティ）で 1 分切り分けする',
        detail:
          '`requests` ログだけか `stdout` にも出るか、HTTP ステータス（401/403/500/429）、`revision_name`（新版固有か共通か）の 3 点を見れば原因層が即座に決まる。',
      },
      {
        label: '3. 切り戻し後：コマンド成功で終わらず「3 点の復旧観測」で回復を証明する',
        detail:
          '① トラフィック割当が旧版 100% か、② Monitoring の 5xx 率と p95 レイテンシが正常値へ戻ったか、③ 直近の Logging でエラーが止まり本番 URL が 200 を返すか。',
      },
    ],
    decisionPrinciple:
      '**障害時は「再ビルド修正」より先に「旧リビジョン 100% への即時切り戻し」で止血し、切り戻し後のメトリクス・ログ・疎通の 3 点実測で初めて復旧を宣言する。**',
    deepDiveParagraphs: [
      {
        heading: '4 層エラー切り分けマップ：ログとメトリクスで 1 分以内に犯人を絞る',
        body: '第1〜4週の知識がすべて繋がるのが障害切り分けの場面です。Cloud Run でエラーが起きたら、次の 4 パターンに当てはめると迷いません。\n1. **入口の認証・認可エラー（HTTP 401 / 403、`stdout` にログなし）**：`run.googleapis.com/requests` にだけ記録されます。原因は呼び出し元への `roles/run.invoker` 不足、OIDC トークン未添付または `audience` 不一致、あるいは IAM 付与直後の反映遅延（約 1 分）です。\n2. **実行時のデータ権限エラー（HTTP 403 / 500、`stdout` に `PERMISSION_DENIED`）**：入口は通過しているため、`requests` と `stdout` の両方に出ます。原因は Cloud Run 実行時 SA の GCS / Firestore / Secret Manager 権限不足です。\n3. **アプリバグ・設定ミス・下流障害（HTTP 500 / 503、`stdout` に構造化 `severity=ERROR`）**：まず `resource.labels.revision_name` を確認します。新リビジョンだけで出ていればリリース起因（即切り戻し対象）、新旧両方で同時に出ていれば下流サービス（外部 API・DB 障害・データ破損）が原因です。\n4. **キャパシティ・スケール上限エラー（HTTP 429、`instance_count` が上限張り付き）**：Cloud Monitoring でコンテナインスタンス数が `max-instances` に達しているか、処理遅延で同時実行枠（Concurrency）が詰まっている状態（第2週 Part 3）です。',
      },
      {
        heading: '手順を飛ばすと壊れるリリースと、「復旧後の観測項目」を定義する理由',
        body: '飛行機の離陸前チェックにたとえると、滑走路へ出る前（0% タグ検証）にエンジン不調を見つければ乗客（本番ユーザー）への被害はゼロです。ところが「テスト通ったから一気に 100% デプロイ」をすると、環境変数ミスや本番データとの不整合が全ユーザーへ直撃します。\nさらに見落としがちなのが **切り戻し後の観測（Post-Rollback Verification）** です。切り戻しコマンド（`update-traffic --to-revisions=REV_V1=100`）は数秒で終わりますが、次の 4 点を必ず実測記録します。\n・**① トラフィック割当**：`status.traffic` で旧版が 100% になり、壊れた新版が 0% になっているか（不要な `--tag` URL が外部監視や社内ブックマークから叩かれ続けていないかも確認）。\n・**② エラー率メトリクス**：`run.googleapis.com/request_count`（`response_code_class="5xx"`）およびログベースメトリクス（`w4_manual_error_count`）が切り戻し時刻を境に 0 へ落ちたか。\n・**③ レイテンシとインスタンス数**：`request_latencies`（p95）と `instance_count` が平常レンジへ戻ったか（旧版への瞬間集中でコールドスタートやリトライ嵐が起きていないか）。\n・**④ 直近ログと実リクエスト疎通**：切り戻し後のタイムスタンプで `severity>=ERROR` が止まり、代表エンドポイント（`/ok` 等）が 200 を返すか。',
        callout:
          'もし切り戻しても 5xx が止まらない場合は、「アプリコード」ではなく「新リビジョンが壊したデータ（Firestore スキーマ・GCS ポインタ）や外部依存先」が原因だと即座に切り分けられます。だから第2週の Expand and Contract と第3週の不変スナップショット＋ポインタ分離が効いてきます。',
      },
      {
        heading: '第1段階（1〜4 週）の到達基準を 1 本の線で結ぶ',
        body: '第1週から第4週までで、社内マニュアル回答アプリの 1 リクエストを入口から裏側まで完全に説明できる道具が揃いました。\n① **作る**：Cloud Build（専用ビルド SA・ADC 自動 OAuth）がテスト＆ビルドし、Artifact Registry へ `@sha256:` で登録。Cloud Run サービスエージェントが pull。\n② **呼ぶ**：クライアント・Cloud Tasks・Cloud Scheduler が宛先に応じたトークン（自作サービス＝OIDC ID トークン／Google API＝OAuth アクセストークン）と `roles/run.invoker` で入口を通過。\n③ **動かす・守る**：Cloud Run（サービス／ジョブ）が実行時 SA（ADC 自動 OAuth）で Cloud Storage（不変スナップショット＋版管理）・Firestore（ポインタ・リース・証跡）・Secret Manager へ最小権限アクセスし、`max-instances` とクォータで暴走を同期停止。\n④ **見る・戻す**：Cloud Monitoring で症状（5xx 率・p95・ログベース指標）を検知し、Cloud Logging（`requests` vs 構造化 `stdout`・監査ログ）で原因層を特定、旧リビジョンへ即切り戻して 3 点観測で復旧を確認する。',
      },
    ],
    boundaryQa: [
      {
        question: '切り戻したあと、壊れた新リビジョンに付けていた `--tag=cand` はそのままでいい？',
        answer:
          '社内の検証用 URL（`https://cand---...run.app`）が残ったままだと、誰かや自動テストがタグ URL を叩いた際に再び 500 エラーが発生し、エラーログやログベースメトリクスへ混ざり続けます（第2週 Part 2 で学んだ通り、トラフィック 0% でもタグ URL は到達可能です）。調査が終わったら `--remove-tags=cand` で外すか、監視フィルタで本番リビジョンと区別します。',
        takeaway: 'トラフィック 0% でも `--tag` URL は生きている。切り戻し後のエラー混入を防ぐためタグの扱いまで確認する。',
      },
      {
        question: '本番リビジョン切替の自動化や承認ゲート（dev → staging → prod の昇格）までやりたくなったら、Cloud Build だけで組む？',
        answer:
          '開発初期は Cloud Build のみでも動かせますが、複数環境への段階昇格・カナリア自動化・承認ゲート・ワンクリック切り戻しを継続運用したい場合は **Cloud Deploy**（第13週で詳しく学習）を CD 専用サービスとして組み合わせるのが Google Cloud の推奨パターンです。',
        takeaway: 'CI（テスト・ビルド）は Cloud Build、複数環境への高度な CD 昇格と段階ロールアウト管理は Cloud Deploy。',
      },
    ],
    miniQuiz: {
      prompt: '壊れた新リビジョンから旧リビジョンへ 100% 切り戻したのに、5xx エラーがまったく減りません。考えられる原因の切り分け方向は何ですか？',
      answer:
        '原因が「新リビジョンのアプリコード単体」ではない可能性が高いです。① 新リビジョンが書き換えた共有データ（Firestore のポインタやスキーマ変更、GCS データ）、② 下流サービス・外部 API の障害、③ 壊れたリビジョンの `--tag` URL へ外部からリクエストが飛び続けているケース、の 3 方向をログの `revision_name` とエラー内容から即切り分けます。',
    },
    flipCondition:
      'もし「アプリのリビジョン切替」ではなく「Cloud Storage の検索スナップショット破損」が原因なら、Cloud Run のトラフィック切り戻しではなく、第3週で学んだ Firestore の `pointers/active_snapshot` を旧世代スナップショットへ戻す操作が正解に反転します。',
    docLinks: [
      { label: 'Cloud Run の段階ロールアウト・タグ・ロールバック', url: 'https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration' },
      { label: 'Cloud Run のトラブルシューティング（入口 403 / 実行 500 / 429）', url: 'https://docs.cloud.google.com/run/docs/troubleshooting' },
      { label: 'Cloud Deploy（今後の CD 拡張・第13週への接続）', url: 'https://docs.cloud.google.com/deploy/docs/overview' },
    ],
    ankiCardIds: ['pca-w04-014', 'pca-w04-015', 'pca-w04-016'],
    labPredictionPrompt: '切り戻しコマンドが成功した直後に確認すべき「復旧観測 3 点セット」を自分の言葉で挙げると何か？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
];
