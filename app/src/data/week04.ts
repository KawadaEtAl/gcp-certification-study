import type { FillInBlankItem, LabGuideData, LessonData } from '../types';

export const AUTH_FOUNDATION_FILL_ITEMS: FillInBlankItem[] = [
  {
    id: 'auth-1',
    category: '主体区分',
    prompt:
      'デプロイ担当者の権限は確認済み。別プロジェクトの Artifact Registry から Cloud Run 基盤がイメージを取得するとき、`roles/artifactregistry.reader` を付ける対象は【　　】である。',
    choices: [
      '自分で作った Cloud Run 実行時 SA',
      'Google 管理の Cloud Run サービスエージェント（`serverless-robot-prod`）',
      'デプロイを実行する開発者の Google アカウント',
    ],
    answerIndex: 1,
    explanation:
      'コンテナ起動前にイメージを pull するのはアプリ自身（実行時 SA）ではなく、Google 管理の裏方主体である Cloud Run サービスエージェント（`service-PROJECT_NUMBER@serverless-robot-prod.iam.gserviceaccount.com`）です。',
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
      '同じプロジェクト内でも、非公開バケットへのアクセスには認証が必要です。ADC は「トークン不要」ではなく、実行環境のメタデータサーバーから実行時 SA の短命 OAuth アクセストークンを自動取得してリクエストへ添付する仕組みです。',
  },
  {
    id: 'auth-3',
    category: 'トークン種別',
    prompt:
      'Cloud Tasks や Cloud Scheduler から、自分がデプロイした非公開の Cloud Run サービス（`https://...run.app`）を呼ぶときに指定するトークンは【　　】である。',
    choices: [
      'OIDC ID トークン（`audience` にサービス URL を指定）',
      'OAuth アクセストークン（`scope` に `cloud-platform` を指定）',
      'Cloud Storage の署名付き URL',
    ],
    answerIndex: 0,
    explanation:
      '自作の非公開 Cloud Run サービス（`*.run.app`）の入口認証には、「誰が・どの宛先（`aud`）に向けて呼んだか」を示す OIDC ID トークンを使います。OAuth アクセストークンは Google Cloud 公式 API（`*.googleapis.com`）向けです。',
  },
  {
    id: 'auth-4',
    category: 'トークン種別',
    prompt:
      'Cloud Scheduler から Cloud Run ジョブ起動 API（`https://run.googleapis.com/v2/...:run`）を呼び出すときに指定するトークンは【　　】である。',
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
      'コードの中でライブラリが自動取得する ADC と違い、Cloud Scheduler や Cloud Tasks では設定（`--oidc-service-account-email` 等）で「どの起動用 SA の名札で」「どのトークンを付けるか」を明示します。`roles/run.invoker` を付与するのもサービスエージェントではなく起動用 SA です。',
  },
  {
    id: 'auth-6',
    category: '設定時の権限',
    prompt:
      '開発者や CI が、Cloud Run・Cloud Build・Cloud Tasks に専用サービスアカウントを割り当てるとき、設定者側に必要な SA 上の権限は【　　】である。',
    choices: [
      '`roles/run.invoker`（呼び出し権限）',
      '`roles/iam.serviceAccountUser`（`iam.serviceAccounts.actAs`）',
      '`roles/storage.objectViewer`（バケット閲覧権限）',
    ],
    answerIndex: 1,
    explanation:
      'サービスアカウントを別のサービスへ「名札として紐づける」操作は Control Plane の権限チェックであり、設定する側（開発者・CI・一部サービスエージェント）にその SA に対する `iam.serviceAccounts.actAs`（Service Account User）が必要です。',
  },
];

const WEEK04_LAB_FILL_ITEMS: FillInBlankItem[] = [
  {
    id: 'w4-lab-1',
    category: 'Cloud Build',
    prompt:
      '専用ビルド SA で Cloud Logging だけにビルドログを残したい。`cloudbuild.yaml` に【　　】を指定し、ビルド SA へ `roles/logging.logWriter` を付ける。',
    choices: ['`options.logging: CLOUD_LOGGING_ONLY`', '`roles/run.invoker`', '`--allow-unauthenticated`'],
    answerIndex: 0,
    explanation:
      '専用ビルド SA を使う場合、Google 管理の既定ログバケットは利用できないため、Cloud Logging へ送るなら `options.logging: CLOUD_LOGGING_ONLY` の明示と `roles/logging.logWriter` の付与が必要です（ユーザー所有のログバケットへ保存する構成は別途設定します）。',
  },
  {
    id: 'w4-lab-2',
    category: 'Cloud Logging',
    prompt:
      'Cloud Run で HTTP `403` が返ったのにアプリの標準出力ログ（`stdout`）に何も残っていない。最初に調べるログと原因候補は【　　】である。',
    choices: [
      '`run.googleapis.com/requests`（入口の IAM / Invoker / トークン検証で拒否された可能性）',
      'Artifact Registry のビルドログ（イメージ破損）',
      'Firestore の TTL 削除ログ（データ期限切れ）',
    ],
    answerIndex: 0,
    explanation:
      'コンテナへ到達する前の入口（IAM 認証・認可や `max-instances` による `429`）はアプリログに出ません。Cloud Run が自動記録するリクエストログ（`run.googleapis.com/requests`）を見て入口層と実行層を切り分けます。',
  },
  {
    id: 'w4-lab-3',
    category: '監査ログと保持',
    prompt:
      '「誰が IAM や Cloud Run の設定を変えたか」を残す Admin Activity 監査ログの既定設定と保持期間は【　　】である。',
    choices: [
      '既定で無効・`_Default` バケットで 30 日保持',
      '常に有効（無効化不可）・`_Required` バケットで 400 日保持・無料',
      '常に有効・7 日後に Soft Delete される',
    ],
    answerIndex: 1,
    explanation:
      'Admin Activity と System Event は常に有効で無効化できず、`_Required` バケットに 400 日間無料で保持されます。既定で無効なのはデータ操作を記録する Data Access（BigQuery 等を除く）です。',
  },
  {
    id: 'w4-lab-4',
    category: 'Logging vs Monitoring',
    prompt:
      '「`5xx` エラー率が 5% を超えたら 5 分継続で通知する」に使う仕組みと、「どの `request_id` がなぜ落ちたか」を追う仕組みの正しい分担は【　　】である。',
    choices: [
      '両方とも Cloud Monitoring のメトリクスラベルに `request_id` を入れて処理する',
      '症状の常時検知と通知は Cloud Monitoring（メトリクス）、個別原因とトレース調査は Cloud Logging（構造化ログ）',
      '両方とも Cloud Logging を毎分人間が目視検索する',
    ],
    answerIndex: 1,
    explanation:
      'メトリクスに `request_id` のような高カーディナリティ値を入れると時系列数が急増します。メトリクスは低カーディナリティな項目で症状検知・アラートを担い、個別 ID の深掘りは構造化ログで行います。',
  },
  {
    id: 'w4-lab-5',
    category: 'ログシンク',
    prompt:
      'Log Router で Cloud Storage 宛てのログシンクを新しく作った直後、過去 30 日分の既存ログはどうなりますか？また、宛先バケットへの書き込み権限は誰に付与しますか？',
    choices: [
      '過去 30 日分も自動コピーされる／権限は作成者ユーザーへ付ける',
      'シンク作成後の新規ログだけが転送される／権限はシンクが発行する `writerIdentity`（サービスエージェント等）へ付ける',
      '過去分も含め即時 BigQuery へ同期される／権限設定は不要',
    ],
    answerIndex: 1,
    explanation:
      'Log Router のシンクは、作成以降に通過した新規ログだけを転送します。宛先への書き込み権限（例：`roles/storage.objectCreator`）はシンク設定に表示された `writerIdentity` へ付与します。',
  },
  {
    id: 'w4-lab-6',
    category: '復旧観測',
    prompt:
      'カナリア 10% で `5xx` が急増し、旧リビジョンへ 100% 切り戻すコマンドが成功した。その直後に必須の行動は【　　】である。',
    choices: [
      'コマンド成功をもって復旧完了と宣言し調査を終了する',
      '反映後の通常 URL への新規要求が旧版に届くことをログで確認し、`5xx` 率・遅延と実際の応答内容を平常時と比べる',
      'コンテナイメージを再ビルドして `:latest` を上書きデプロイする',
    ],
    answerIndex: 1,
    explanation:
      '検証用のタグ URL は、切り戻し後も新版へ直接届き続けます。通常 URL と分けてログを調べ、メトリクスと利用者と同じ経路での疎通結果を平常時と照合します。非同期処理がある場合は、受付済み依頼の滞留や保存結果まで確かめます。',
  },
];

const WEEK04_CORE_LAB_GUIDE: LabGuideData = {
  title: '第4週ラボ：Cloud Build → 構造化ログ → メトリクス → 意図的エラーの切り分けと切り戻し復旧を実測する',
  sandboxSummary:
    '他の利用者がいない個人用サンドボックスで、ラボ専用の非公開サービスを作成します。同じ Bash セッションのまま進め、最初に請求先・操作アカウント・プロジェクト名を照合してください。途中でコマンドが失敗したら後続の手順は止めて原因を確認します。稼働中の実サービスへ意図的な障害を入れることは絶対にしないでください。',
  predictions: [
    {
      id: 'pred-1',
      question:
        '予測 1：専用ビルド SA で Cloud Build を動かすとき、ソースの取得・イメージの保存・ログ出力のそれぞれについて、どの権限をどのリソース上で確認すべきですか？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
    {
      id: 'pred-2',
      question:
        '予測 2：認証なしの `/ok` と認証済みの `/boom` にそれぞれアクセスしたとき、Cloud Run の入口リクエストログ（`requests`）とアプリの標準出力ログ（`stdout`）には何がどう残ると予想しますか？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
    {
      id: 'pred-3',
      question:
        '予測 3：壊れたリビジョンへ 10% 配分したあと旧リビジョンへ 100% 切り戻したとき、コマンド成功だけで復旧と判断してはいけない理由は何ですか？切り戻し後に最低 3 つ何を確認すべきですか？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
  ],
  handDrawTheme:
    '依頼を 1 件だけ選び、呼び出し元・入口プロキシ・アプリコンテナ・Cloud Logging の 4 か所を紙に描きます。認証なしで拒否される場合と、アプリが意図的に `500` を返す場合で、それぞれどこまで到達しどこにログが残るかを書き込んでください。',
  handDrawChecklist: [
    'HTTP の結果を自動記録する側（`requests`）と、失敗理由を構造化 JSON で書く側（`stdout`）を分けて描けましたか？',
    '紙の図と実測ログを見比べ、「ログが見えないだけでは未到達と断定できない理由」に印を付けましたか？',
  ],
  fillInBlanksTitle: 'ビルド設定・監査ログ・切り分けの穴埋め確認',
  commandScopeLegend:
    'コマンドはこの週に 1 度だけ順番に実行します。ローカル端末でのファイル作成と GCP 上の設定変更を区別して読み、各ステップの開始時刻と結果を控えてください。',
  fillInBlanks: WEEK04_LAB_FILL_ITEMS,
  minimalCommands: [
    {
      title: '1. 変数設定・専用ビルド SA・Artifact Registry リポジトリとミニアプリを準備する',
      scopeNote: 'ローカル一時ファイル作成 ＋ GCP リソース作成（IAM / AR / GCS）',
      purpose:
        '個人サンドボックスのプロジェクトを確認したうえで、ラボ専用のビルド SA・実行時 SA・Artifact Registry リポジトリ・ソース用バケットを作り、手元の `$WORKDIR` に構造化 JSON ログ対応のミニアプリと `cloudbuild.yaml` を作成します。',
      command:
        '# [ローカル操作] プロジェクト ID と共通変数・一時作業ディレクトリを定義\nPROJECT=\'YOUR-SANDBOX-PROJECT-ID\'\ngcp() { gcloud --project="$PROJECT" "$@"; }\ngcp billing projects describe "$PROJECT"\ngcp projects describe "$PROJECT" --format=\'table(projectId,name)\'\n\nREGION=asia-northeast1\nSUFFIX=$(date -u +%Y%m%d%H%M%S)\nREPO="w4-repo-$SUFFIX"\nSERVICE="w4-obs-$SUFFIX"\nBUILDER_ID="w4-builder-$SUFFIX"\nRUNTIME_ID="w4-runtime-$SUFFIX"\nWORKDIR=$(mktemp -d "${TMPDIR:-/tmp}/w4.XXXXXXXX")\nSTAGE="$PROJECT-w4-$SUFFIX"\nOPERATOR=$(gcloud config get-value account)\n\n# [GCP 操作] 必要な API を有効化\ngcp services enable cloudbuild.googleapis.com artifactregistry.googleapis.com \\\n  run.googleapis.com logging.googleapis.com monitoring.googleapis.com iam.googleapis.com storage.googleapis.com\n\n# [GCP 操作] 専用ビルド SA と専用実行時 SA を分けて作成\ngcp iam service-accounts create "$BUILDER_ID"\ngcp iam service-accounts create "$RUNTIME_ID"\nBUILDER_SA="$BUILDER_ID@$PROJECT.iam.gserviceaccount.com"\nRUNTIME_SA="$RUNTIME_ID@$PROJECT.iam.gserviceaccount.com"\n\n# [GCP 操作] 開発者に両 SA の actAs、ビルド SA に AR 書込＋ログ書込＋ソース読取付与\nfor SA in "$BUILDER_SA" "$RUNTIME_SA"; do\n  gcp iam service-accounts add-iam-policy-binding "$SA" \\\n    --member="user:$OPERATOR" --role=roles/iam.serviceAccountUser\ndone\ngcp artifacts repositories create "$REPO" --repository-format=docker --location="$REGION"\ngcp artifacts repositories add-iam-policy-binding "$REPO" --location="$REGION" \\\n  --member="serviceAccount:$BUILDER_SA" --role=roles/artifactregistry.writer\ngcp projects add-iam-policy-binding "$PROJECT" \\\n  --member="serviceAccount:$BUILDER_SA" --role=roles/logging.logWriter\n\ngcp storage buckets create "gs://$STAGE" --location="$REGION" --uniform-bucket-level-access --public-access-prevention\ngcp storage buckets add-iam-policy-binding "gs://$STAGE" \\\n  --member="serviceAccount:$BUILDER_SA" --role=roles/storage.objectViewer\n\n# [ローカル操作] 構造化 JSON ログ対応アプリ・Dockerfile・cloudbuild.yaml を作成\nmkdir -p "$WORKDIR/app"\ncat > "$WORKDIR/app/requirements.txt" <<\'EOF\'\nFlask\ngunicorn\nEOF\ncat > "$WORKDIR/app/main.py" <<\'PY\'\nimport json\nimport os\nfrom flask import Flask, request\n\napp = Flask(__name__)\nAPP_VERSION = os.environ.get("APP_VERSION", "v1")\nFAIL_MODE = os.environ.get("FAIL_MODE", "off")\n\ndef log_json(severity, event, message, **extra):\n    trace_header = request.headers.get("X-Cloud-Trace-Context", "")\n    trace_id = trace_header.split("/")[0] if trace_header else ""\n    entry = {\n        "severity": severity,\n        "event": event,\n        "message": message,\n        "appVersion": APP_VERSION,\n        **extra,\n    }\n    if trace_id:\n        entry["logging.googleapis.com/trace"] = f"projects/{os.environ.get(\'PROJECT_ID\', \'\')}/traces/{trace_id}"\n    print(json.dumps(entry, ensure_ascii=False), flush=True)\n\n@app.get("/ok")\ndef ok():\n    if FAIL_MODE == "on":\n        log_json("ERROR", "release_bug_500", "Simulated release regression on /ok", path="/ok")\n        return {"status": "error", "version": APP_VERSION}, 500\n    log_json("INFO", "manual_lookup_ok", "Handled request normally", path="/ok")\n    return {"status": "ok", "version": APP_VERSION}, 200\n\n@app.get("/boom")\ndef boom():\n    log_json("ERROR", "manual_lookup_failed", "Intentional 500 for observability lab", path="/boom")\n    return {"status": "boom", "version": APP_VERSION}, 500\nPY\ncat > "$WORKDIR/app/Dockerfile" <<\'EOF\'\nFROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY main.py .\nCMD ["gunicorn", "--bind", ":8080", "main:app"]\nEOF\ncat > "$WORKDIR/app/cloudbuild.yaml" <<\'EOF\'\nsteps:\n  - name: python:3.12-slim\n    id: syntax-check\n    entrypoint: python3\n    args: ["-c", "import py_compile, pathlib; py_compile.compile(\'main.py\', doraise=True); pathlib.Path(\'/workspace/report\').write_text(\'ok\')"]\n  - name: gcr.io/cloud-builders/docker\n    id: build-image\n    entrypoint: sh\n    args: ["-c", "test -s /workspace/report && docker build -t $_IMAGE ."]\nimages:\n  - "$_IMAGE"\noptions:\n  logging: CLOUD_LOGGING_ONLY\nEOF',
      observe:
        'ビルド用 SA には「ソース用ステージングバケットへの読み取り」「対象リポジトリへの書き込み」「プロジェクトでのログ出力」の 3 つだけを許可しています。実行時 SA はこのミニアプリでは外部データを読み書きしないため、データ権限を一切付けていません。',
    },
    {
      title: '2. 専用ビルド SA で Cloud Build を実行し、`@sha256` 固定で安定版 `v1` をデプロイする',
      scopeNote: 'GCP リソース操作（Cloud Build → Artifact Registry → Cloud Run）',
      purpose:
        '`gcloud builds submit` で構文検査とイメージビルドを実行し、Artifact Registry から不変ダイジェスト（`@sha256:...`）を取り出して非公開 Cloud Run サービスへデプロイします。',
      command:
        '# [GCP 操作] 専用ビルド SA を明示して Cloud Build を実行（リージョンも明示）\nIMAGE_BASE="$REGION-docker.pkg.dev/$PROJECT/$REPO/manual-obs"\ngcp builds submit "$WORKDIR/app" \\\n  --region="$REGION" \\\n  --gcs-source-staging-dir="gs://$STAGE/source" --suppress-logs \\\n  --config="$WORKDIR/app/cloudbuild.yaml" \\\n  --service-account="projects/$PROJECT/serviceAccounts/$BUILDER_SA" \\\n  --substitutions="_IMAGE=$IMAGE_BASE:v1"\n\n# [GCP 操作] タグではなく不変ダイジェスト（@sha256:...）を取得\nDIGEST=$(gcp artifacts docker images describe "$IMAGE_BASE:v1" \\\n  --format=\'value(image_summary.digest)\')\nPINNED_IMAGE="$IMAGE_BASE@$DIGEST"\necho "Pinned image: $PINNED_IMAGE"\n\n# [GCP 操作] 安定版 v1 を非公開 Cloud Run へデプロイし、自分に Invoker を付与\ngcp run deploy "$SERVICE" \\\n  --image="$PINNED_IMAGE" --region="$REGION" \\\n  --service-account="$RUNTIME_SA" --no-allow-unauthenticated \\\n  --set-env-vars="APP_VERSION=v1,FAIL_MODE=off,PROJECT_ID=$PROJECT"\ngcp run services add-iam-policy-binding "$SERVICE" --region="$REGION" \\\n  --member="user:$OPERATOR" --role=roles/run.invoker\nURL=$(gcp run services describe "$SERVICE" --region="$REGION" --format=\'value(status.url)\')\nREV_V1=$(gcp run services describe "$SERVICE" --region="$REGION" --format=\'value(status.latestReadyRevisionName)\')\necho "URL=$URL  REV_V1=$REV_V1"',
      observe:
        'Cloud Build の実行履歴（コンソールまたは `gcloud builds describe`）で `syntax-check` → `build-image` → `PUSH` の順に通ったことを確認します。`syntax-check` が成功したときだけ `/workspace/report` を書き出し、次のステップはそのファイルに中身があるときだけイメージを組み立てます（※ここで検査しているのは Python の構文だけです）。\n取得した `PINNED_IMAGE`、`URL`、`REV_V1` がいずれも空でないことを確かめてください。途中で失敗した場合は、最初に失敗したステップ・対象リソースと権限・IAM 反映の遅れを確認します。',
    },
    {
      title: '3. エラーを起こす前にログベースメトリクス（カウンター）を用意する',
      scopeNote: 'GCP でログベースメトリクスを作成',
      purpose:
        'アプリが構造化ログへ出力した 2 種類の業務失敗イベントだけを数えるカウンターを作ります。入口の HTTP `500` リクエストログまで含めると、同じ 1 回の失敗を二重に数えてしまうため `stdout` に限定します。',
      command:
        'METRIC="w4_manual_error_count_${SUFFIX}"\nBASE="resource.type=\\"cloud_run_revision\\" AND resource.labels.service_name=\\"$SERVICE\\""\nEVENTS=\'log_id("run.googleapis.com/stdout") AND (jsonPayload.event="manual_lookup_failed" OR jsonPayload.event="release_bug_500")\'\ngcp logging metrics create "$METRIC" --log-filter="$BASE AND $EVENTS" \\\n  --description="Week 4 application failure events"\ngcp logging metrics describe "$METRIC"',
      observe:
        'フィルタ条件の対象サービス名と `jsonPayload.event` の条件が意図どおりであることを確認して次へ進みます。\nログベースメトリクスは作成後に到着したログから集計され、作成前のログは遡って数えません。またグラフへ反映されるまで数分かかることがあります。',
    },
    {
      title: '4. 認証なし・正常・意図的な失敗を送り、2 層のログを照合する',
      scopeNote: '端末から HTTP 要求を送り、GCP のログを照合',
      purpose:
        '`curl` は指定した URL へ HTTP リクエストを送るコマンドです。`-i` で応答ヘッダーも表示し、`-H` で送信ヘッダー（ここでは `Authorization: Bearer ...`）を添えます。',
      command:
        'curl -i "$URL/ok"\nID_TOKEN=$(gcloud auth print-identity-token)\ncall_lab() {\n  curl --max-time 20 -sS -w \' HTTP %{http_code}\\n\' -H "Authorization: Bearer $ID_TOKEN" "$1"\n}\ncall_lab "$URL/ok"\nfor i in 1 2 3; do call_lab "$URL/boom"; done\ngcp logging read "$BASE AND log_id(\\"run.googleapis.com/requests\\")" \\\n  --limit=10 --format=\'table(timestamp,httpRequest.status,httpRequest.requestUrl,trace)\'\ngcp logging read "$BASE AND log_id(\\"run.googleapis.com/stdout\\")" \\\n  --limit=10 --format=\'table(timestamp,jsonPayload.event,resource.labels.revision_name,trace)\' ',
      observe:
        '認証なしの拒否（`403`）と、認証ありの `200`（`/ok`）・`500`（`/boom`）を `requests` と `stdout` で見比べます。`stdout` には `manual_lookup_ok` が 1 行、`manual_lookup_failed` が 3 行出る想定で、それぞれの `trace` が `requests` 側の該当行と一致します。\nログの反映が遅れているときは末尾 2 つの `logging read` だけ再実行してください。なお、入口で拒否されたリクエストはアプリに届かないため `stdout` に残らず、検索範囲によってはリクエストログ側にもすぐ表れない場合があります。URL・権限・時刻範囲も合わせて確認します。',
    },
    {
      title: '5. 同じイメージで環境変数だけを変え、タグ URL で新版 `v2` を試す',
      scopeNote: '専用サービスに通常配信 0% の新版を作成',
      purpose:
        '通常 URL（`v1`）に影響を与えずに `FAIL_MODE=on` の新版 `v2` を `--no-traffic --tag=cand` でデプロイし、通常 URL とタグ URL の応答を比較します。',
      command:
        'gcp run deploy "$SERVICE" --image="$PINNED_IMAGE" --region="$REGION" \\\n  --service-account="$RUNTIME_SA" --no-allow-unauthenticated \\\n  --set-env-vars="APP_VERSION=v2,FAIL_MODE=on,PROJECT_ID=$PROJECT" \\\n  --no-traffic --tag=cand\nCAND_URL=$(gcp run services describe "$SERVICE" --region="$REGION" --format=json |\n  python3 -c \'import json,sys; print(next(t["url"] for t in json.load(sys.stdin)["status"]["traffic"] if t.get("tag")=="cand"))\')\nREV_V2=$(gcp run services describe "$SERVICE" --region="$REGION" --format=\'value(status.latestReadyRevisionName)\')\nprintf \'%s\\n\' "$SERVICE" "$REV_V1" "$REV_V2" "$URL" "$CAND_URL"\ncall_lab "$URL/ok"\ncall_lab "$CAND_URL/ok"',
      observe:
        '通常 URL は `v1` の `200`、タグ URL（`CAND_URL`）は `v2` の `500` が返ることを確認します。\n図解タブの例と違い、このラボでは必ず失敗する設定にしてあります。実際のリリースであればこの時点で配信を中止します。想定外の結果や空の変数があれば次へ進まないでください。',
    },
    {
      title: '6. ラボ限定で 10% カナリア配信を試し、すぐ旧版 100% へ切り戻す',
      scopeNote: 'GCP のトラフィック配分を変更し、端末から観測後に切り戻し',
      purpose:
        '他の利用者がいない専用サービス限定で、一時的に `v1=90% / v2=10%` へ振り分けて通常 URL へ最大 30 件送り、直後に再ビルドなしで `v1=100%` へ戻します。配分は確率的なため、30 件中に `v2` が 0 件になることもあります。',
      command:
        'rollback_lab() {\n  gcp run services update-traffic "$SERVICE" --region="$REGION" --to-revisions="$REV_V1=100"\n}\nif [[ "$SERVICE" == "w4-obs-$SUFFIX" && -n "$SUFFIX" && -n "$REV_V1" && -n "$REV_V2" && "$REV_V1" != "$REV_V2" ]]; then\n  ID_TOKEN=$(gcloud auth print-identity-token)\n  if gcp run services update-traffic "$SERVICE" --region="$REGION" \\\n      --to-revisions="$REV_V1=90,$REV_V2=10"; then\n    for i in {1..30}; do call_lab "$URL/ok" || break; done\n  fi\n  rollback_lab\nfi',
      observe:
        '端末に出た通常 URL の総件数と、`v2` が返した失敗件数を控えておきます。配信中のログを後から見返したい場合は、次手順のログ照会で時間範囲を配信中に広げ、表示上限も増やしてください。\nもし `v2` が 1 回も出なければ「0 件（未観測）」として記録します。途中で中断したり切り戻しが失敗したりした場合は、対象サービス名を確認したうえで `rollback_lab` を実行してください。',
    },
    {
      title: '7. 切り戻し反映後の時間帯だけで復旧を確かめる',
      scopeNote: '端末と Cloud Logging・Metrics Explorer で照合',
      purpose:
        'トラフィック配分が `v1=100%` に反映されたことを確認してから時刻 `SINCE` を取り、それ以降の新規リクエストが旧版に届いて正常応答することを、発生時刻・受信時刻・URL・遅延・トレースで照合します。',
      command:
        'gcp run services describe "$SERVICE" --region="$REGION" --format=\'yaml(status.traffic)\'\nSINCE=$(date -u +%Y-%m-%dT%H:%M:%SZ)\nfor i in {1..10}; do call_lab "$URL/ok"; done\ngcp logging read "$BASE AND timestamp>=\\"$SINCE\\" AND (log_id(\\"run.googleapis.com/requests\\") OR ($EVENTS))" \\\n  --limit=30 --format=\'table(timestamp,receiveTimestamp,httpRequest.status,httpRequest.requestUrl,httpRequest.latency,trace,resource.labels.revision_name,jsonPayload.event)\' ',
      observe:
        '配分が `v1=100%` であること、通常 URL の応答本文が `v1` で HTTP `200` であること、`SINCE` 以降のログに `v2` や `5xx` が混じっていないことを確認します（切り戻し直後の数秒は配分反映の時間差で `v2` が混ざる場合があるため、反映を確認してから `SINCE` を取り直します。ログ到着が遅いときは `SINCE` を変えず `logging read` だけ再実行します）。\n今回のログベースメトリクスには手順 5 でタグ URL から発生させた `500` も入ります。また `run.googleapis.com/request_count` には URL 別のラベルがないため、通常 URL の失敗率を正確に求めるときは時刻と URL を照合し、通常 URL 宛てのリクエストログだけで版ごとに全件数と `5xx` 件数を数えます。切り戻し前のログの遅延到着を調べたいときは、別の照会で開始時刻を前へ広げ、`timestamp`（発生時刻）と `receiveTimestamp`（受信時刻）を比べます。\nあわせて Metrics Explorer で `logging.googleapis.com/user/<METRIC名>` と `run.googleapis.com/request_count` をサービス・リビジョン・時間で絞り、後者を `response_code_class` 別に確認します。エラーがない時間帯は欠測になることもあるため、グラフが空であることだけを根拠に復旧完了と判断しないでください。',
    },
    {
      title: '8. 記録を終えたら専用リソースを片付ける',
      scopeNote: 'GCP リソース削除 ＋ ローカル一時ディレクトリ削除',
      purpose:
        'ラボ専用のステージングバケット・ログベースメトリクス・Cloud Run サービス・Artifact Registry リポジトリ・IAM バインディング・専用 SA 2 つと、ローカルの一時ディレクトリ `$WORKDIR` を削除します（継続用の `week01-manual-api` は残します）。',
      command:
        '# [ローカル操作] 削除対象の名前を確認\nprintf \'%s\\n\' "$PROJECT" "$STAGE" "$METRIC" "$SERVICE" "$REPO" "$BUILDER_SA" "$RUNTIME_SA"\n\n# [GCP 操作] ラボ専用リソースを削除\ngcp storage rm --recursive "gs://$STAGE"\ngcp logging metrics delete "$METRIC"\ngcp run services delete "$SERVICE" --region="$REGION"\ngcp artifacts repositories delete "$REPO" --location="$REGION"\ngcp projects remove-iam-policy-binding "$PROJECT" \\\n  --member="serviceAccount:$BUILDER_SA" --role=roles/logging.logWriter\nfor SA in "$BUILDER_SA" "$RUNTIME_SA"; do\n  gcp iam service-accounts delete "$SA"\ndone\n\n# [ローカル操作] ローカルの一時作業ディレクトリを削除\ncase "$WORKDIR" in */w4.????????) rm -r -- "$WORKDIR" ;; esac\nunset ID_TOKEN',
      observe:
        '専用バケット・サービス・リポジトリ・メトリクス・SA・IAM バインディングがすべて削除されたことを確認します。Soft Delete の保持期間中は削除済みデータにも保管料がかかる場合があります。なお、有効化した API とすでに Cloud Logging に保存済みのログ自体はそのまま残ります。',
    },
  ],
  voiceExplainPrompts: [
    'ソースコードからコンテナイメージを作り、Cloud Run で配信するまでの流れを描き、誰がどこへ書き込み、誰が何を読み取るかを説明してください。',
    '1 回の失敗でリクエストログとアプリログの 2 行が出ても、業務エラーを重複せず 1 件と数えるには、どの条件でログベースメトリクスを作りますか？',
    '通常 URL の復旧を確認したあとも依頼 42 だけが未完了のままなら、何をどの順にたどりますか？今回実測した範囲と、図解から考えた範囲を分けて説明してください。',
  ],
  hiddenActorsTitle: '実機で見落としやすい「裏の登場人物」（第4週で関わる 4 つの主体）',
  hiddenActors: [
    {
      label: '① 専用ビルド用 SA（ユーザー管理 SA）',
      detail:
        'ソース用ステージングバケットの読み取り、対象 Artifact Registry リポジトリへの書き込み、Cloud Logging へのログ出力を担う SA です。実行時の本番データ権限は一切持たせません。',
    },
    {
      label: '② Cloud Build サービスエージェント（Google 管理）',
      detail:
        '`service-PROJECT_NUMBER@gcp-sa-cloudbuild.iam.gserviceaccount.com`。リポジトリ接続やビルド基盤の裏方制御を担う Google 管理 ID であり、ステップ本体を動かすビルド用 SA とは役割が別です。',
    },
    {
      label: '③ Cloud Run サービスエージェント（Google 管理）',
      detail:
        '`service-PROJECT_NUMBER@serverless-robot-prod.iam.gserviceaccount.com`。ビルドが終わって Artifact Registry に置かれたイメージを、Cloud Run コンテナ起動前に pull してくる裏方主体です。',
    },
    {
      label: '④ Log Router シンクのライター ID（Google 管理 `writerIdentity`）',
      detail:
        '外部宛てのログシンクを作成したときに表示される書き込み主体です。宛先のバケット・BigQuery・Pub/Sub へ必要な書き込み権限をここに付与します（このラボではシンクは作成しません）。',
    },
  ],
  hierarchyLevelsTitle: '設定を探す場所（3 サービスの階層構造）',
  hierarchyLevels: [
    {
      label:
        'Cloud Build：プロジェクト ＞ ロケーション（グローバル／リージョン）＞ トリガー ／ ビルド実行（Build ID）＞ ステップ（Step）',
      detail:
        'ビルド実行ごとに各ステップの終了コードとログを確認します。同じビルド内では `/workspace` が共有されます。ラボではリージョンとログ保存先（`CLOUD_LOGGING_ONLY`）を明示します。',
    },
    {
      label: 'Cloud Logging：Log Router（シンク・除外フィルタ）＞ ログバケット（`_Required` / `_Default` 等）と外部宛先',
      detail:
        '`_Required`（Admin Activity 等）は 400 日保持・無料・除外不可。`_Default`（アプリ・リクエストログ等）は既定 30 日（1〜3650 日に変更可）。シンクは作成後に到着した新規ログから適用されます。',
    },
    {
      label: 'Cloud Monitoring：メトリクススコープ ＞ リソース種別 × 指標名 × ラベル（時系列）＞ アラートポリシー',
      detail:
        'メトリクスは「リソース種別（例：`cloud_run_revision`）× 指標名（例：`request_count`）× ラベル（例：`response_code_class`）」の組み合わせごとに時系列として集計されます。',
    },
  ],
  milestoneNote: {
    title: '第1段階（1〜4 週）完了時マイルストーン：Anki 運用の判断',
    body: '第4週の実測とメモなし説明を終えたら、Anki カードで思い出せた判断と、図解に戻る必要があった判断を比べてみてください。そのうえで、今後の Anki を継続・絞り込み・休止のどれにするかを決め、実測した範囲と一緒に記録します。',
  },
};

export const WEEK04_LESSONS: LessonData[] = [
  {
    id: 'w04-p0',
    week: 4,
    part: 0,
    domain: '認証基盤・全体図',
    estimatedMinutes: 8,
    docLinks: [
      {
        label: 'Application Default Credentials（ADC）の仕組み',
        url: 'https://docs.cloud.google.com/docs/authentication/application-default-credentials',
      },
      {
        label: 'サービスエージェントとサービスアカウントの違い',
        url: 'https://docs.cloud.google.com/iam/docs/service-account-types',
      },
      {
        label: '認証トークンの種類（ID トークン vs アクセストークン）',
        url: 'https://docs.cloud.google.com/docs/authentication/token-types',
      },
      {
        label: 'サービス ID と ADC',
        url: 'https://docs.cloud.google.com/run/docs/securing/service-identity',
      },
    ],
    ankiCardIds: ['pca-w04-001', 'pca-w04-002', 'pca-w04-003'],
    shortTitle: '認証基盤の整理と第4週全体マップ',
    title: '第4週 全体マップ：認証・ID 基盤の整理とビルド〜監視・復旧の流れ',
    tagline:
      '第1〜3週で増えた SA・サービスエージェント・OIDC / OAuth を 1 枚にまとめ、自動ビルドから切り戻し復旧までの全体像を掴む',
    visualTypeLabel: '2 段階認証の切り替え図 ＋ 第4週全体マップ ＋ 6 問穴埋め',
    story: {
      episodeLabel: '第4週プロローグ',
      hookTitle: '「403 が出た」の一言から、誰の名札が拒否されたか切り分けよ',
      request:
        '第3週までで受付・キュー・ワーカー・夜間改訂がつながり、社内マニュアル回答アプリはいよいよ本番運用前の総合テストに入った。ところが開始直後、サポート担当から「問い合わせの受付は通ったのに回答が届かない。エラー画面には『`403` で拒否された』とだけ出ている」と連絡が入った。しかも直前に新しいビルドをデプロイしたばかりだ。',
      goal: '第1〜3週で登場した自作 SA・Google 管理サービスエージェント・ADC・OIDC / OAuth を 1 枚で整理し、「どの通信区間の誰の権限か」を切り分けたうえで、第4週の自動ビルド〜監視・復旧の全体像を掴む。',
      challenge:
        'ワーカーを呼ぶ権限（`run.invoker`）は付けたはずなのに `403` が返る。さらに新版リリース直後のタイミングとも重なり、権限不足なのか新版のバグなのかを勘ではなく証拠で切り分ける仕組みがまだ揃っていない。',
      nextBridge: {
        nextLessonId: 'w04-p1',
        nextLabel: '第13話：Cloud Build と成果物・専用ビルド SA へ',
        teaser: '認証の 2 つの段階と第4週の全体像が繋がった。次はチーム開発に向けた最初の壁――手元の PC からの手動デプロイをやめ、Cloud Build で安全に自動化する。',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '1 件の依頼の中に、別々の 2 つの通信がある',
        body: '依頼 42 が回答にたどり着くまでには、大きく 2 つの通信が順番に発生します。1 つ目は **Cloud Tasks → 非公開ワーカー（Cloud Run サービス）**、2 つ目は **ワーカー → 保存先（Cloud Storage）** です。\nHTTP は「1 回のリクエストと 1 回のレスポンス」の組であり、返ってきたステータスコードはあくまで **その通信区間だけの結果** を示します。たとえば下流の Cloud Storage から `403` が返ったとしても、ワーカーの実装次第では上流の Cloud Tasks に `500` を返すことがあります。「`403` が出た」と聞いただけで闇雲に権限を足さず、まず「どの URL 宛てに、誰が送った通信なのか」を特定するのが最初の一歩です。',
      },
      {
        heading: '最初の通信（Tasks → ワーカー入口）で名乗るのは誰か',
        body: 'HTTP 通信は、封筒の表書きにあたる **ヘッダー**（宛先や認証情報などを書く欄）と、中身にあたる **ボディ**（検索文や JSON データ）に分かれています。非公開サービスを呼ぶときは、`Authorization: Bearer <トークン文字列>` というヘッダーに、身元を証明する期限付きの文字列を貼って送ります。\nCloud Tasks から非公開の Cloud Run サービス（`*.run.app`）を呼ぶ設定では、**起動用 SA** と **OIDC ID トークン** を指定します（この例でのトークンの宛先 `aud` は、末尾のパスを除いたサービス URL です）。ここで混同しやすいのが 3 つの主体の役割です。裏側でトークンを発行するのは Google 管理の **Cloud Tasks サービスエージェント** ですが、Cloud Run の入口プロキシが照合するのはトークンに刻まれた **起動用 SA** の身元と `roles/run.invoker` 権限です。さらに、その起動用 SA をタスクへ紐づける設定者側には別の権限（`iam.serviceAccounts.actAs`）が必要になります。',
      },
      {
        heading: '2 つ目の通信（ワーカー → 保存先）で動く ADC の正体',
        body: '入口を通過したワーカーが Cloud Storage から規約本文を読むとき、アプリコードの中に鍵ファイルやトークン取得処理を書く必要はありません。これは認証が省略されているからではなく、Google Cloud のクライアントライブラリが **ADC（Application Default Credentials）** という仕組みで認証情報を自動で見つけてくれるためです。\n他に明示的な認証情報が指定されていなければ、Cloud Run 上の ADC は実行環境内のメタデータサーバーから **実行時 SA** の短命 **OAuth アクセストークン** を自動取得し、Cloud Storage への API リクエスト（`*.googleapis.com`）に添付します。したがって、トークン自体は無事に取得できていても、実行時 SA に対象バケットの読み取り権限（例：`roles/storage.objectViewer`）がなければ、Cloud Storage 側で `403` が返ります。',
      },
      {
        heading: '第4週で揃える「障害切り分けの証拠」',
        body: 'ここから先の第4週では、ビルドから運用監視までを一本の線でつなぐための証拠を集めます。具体的には「どのコードから作ったコンテナイメージか（ダイジェスト）」「どのリビジョンへ配ったか」「個々のリクエストがいつどう失敗したか（Cloud Logging）」「時間帯ごとの件数や遅延がどう動いたか（Cloud Monitoring）」の 4 つです。\n新版をリリースした直後に障害が起きても、時刻が近いという理由だけで新版を犯人と決めつけず、新旧それぞれのリビジョンに届いたリクエストを比較して判断します。',
      },
    ],
    examQuiz: {
      title: '誰のどの権限を直すべきか',
      scenario:
        'ワーカーが依頼番号をアプリログへ記録した直後、Cloud Storage が実行時 SA に対して `storage.objects.get` を拒否（`403`）していることをログで確認しました。対象のバケットも特定できています。最も適切な対処はどれですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '起動用 SA に、ワーカーサービスの `roles/run.invoker` を追加する。',
          correct: false,
          rationale:
            'ワーカーがすでに依頼番号をログへ記録できているため、最初の入口（Cloud Run Invoker 判定）は通過しています。調べるべきは次の通信区間です。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: 'Google 管理の Cloud Tasks サービスエージェントに、対象バケットの閲覧権限を付ける。',
          correct: false,
          rationale:
            'Cloud Tasks サービスエージェントはキューからワーカーへ配信する裏方であり、Cloud Storage から規約本文を読み取る主体ではありません。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '実行時 SA に対象バケットのオブジェクト読み取り権限を付与し、同じ経路で再確認する。',
          correct: true,
          rationale:
            '拒否を返した保存先（対象バケット）と、拒否された主体（実行時 SA）が特定できています。対象バケットに絞って読み取り権限を付与し、回答が保存されるところまで確認します。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '誰のどの権限を直すべきか',
      answer:
        '実行時 SA に対象バケットのオブジェクト読み取り権限を付与し、同じ経路で回答保存まで再確認します。アプリログが出ている時点で入口は通過済みであり、拒否しているのは下流の保存先です。',
    },
    labPredictionPrompt:
      '自分の言葉で「自作 SA」「Google 管理サービスエージェント」「ADC」「OIDC」「OAuth」の関係を 3 行で書くとどうなりますか？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
  {
    id: 'w04-p1',
    week: 4,
    part: 1,
    domain: 'ビルド・CI',
    estimatedMinutes: 7,
    docLinks: [
      {
        label: 'Cloud Build の概要とビルド構成ファイル（cloudbuild.yaml）',
        url: 'https://docs.cloud.google.com/build/docs/build-config-file-schema',
      },
      {
        label: 'ユーザー指定のサービスアカウントでビルドを実行する',
        url: 'https://docs.cloud.google.com/build/docs/securing-builds/configure-user-specified-service-accounts',
      },
      {
        label: 'Cloud Build のビルドログの保存設定',
        url: 'https://docs.cloud.google.com/build/docs/securing-builds/store-manage-build-logs',
      },
      {
        label: 'ステップ間のファイル共有',
        url: 'https://docs.cloud.google.com/build/docs/configuring-builds/pass-data-between-steps',
      },
    ],
    ankiCardIds: ['pca-w04-004', 'pca-w04-005', 'pca-w04-006'],
    shortTitle: 'Cloud Build と成果物・専用ビルド SA',
    title: 'Cloud Build：自動ビルドの工程・コンテナ境界と専用ビルド SA',
    tagline:
      'ソースから Artifact Registry（`@sha256`）までの権限分離と、ステップ間の終了コード・ファイル引き継ぎの仕組みを掴む',
    visualTypeLabel: 'ビルド権限分離図 ＋ コンテナ境界・終了コード図',
    story: {
      episodeLabel: '第13話',
      hookTitle: '自動ビルドに変えた途端、テスト失敗なのに新版が作られ、記録も消えた',
      request:
        'これまで手元から `gcloud run deploy --source .` で都度ビルドしていたが、チーム開発へ向けてセキュリティ担当と開発メンバーから相談が来た。「コード更新のたびに検査を自動で通し、合格したときだけコンテナイメージを組み立てて Artifact Registry へ登録したい。ただしビルド環境から本番データには一切触れられない専用 ID で動かしてほしい」という依頼だ。',
      goal: '本番実行とは権限を切り離した専用ビルド SA で、検査 → イメージ組み立て → Artifact Registry への不変登録（`@sha256`）までを安全に自動化し、途中で失敗しても稼働中の旧版へ影響が出ないようにする。',
      challenge:
        'ところが自動化の試行を始めると、手元のパソコンでは問題なく通った手順なのに不思議な現象が続いた。① 検査が「失敗」と画面に出したのに後続のイメージ組み立てが止まらない、② 検査で作った合格記録ファイルが次の工程から見つからない、③ 組み立てまで成功したのに最後の登録だけ権限拒否で止まる――手元とクラウドの自動ビルドでは、どこに境界があるのか。',
      nextBridge: {
        nextLessonId: 'w04-p2',
        nextLabel: '第14話：Cloud Logging と転送先へ',
        teaser: '安全に自動ビルドして新版を登録できるようになった。ところが運用に入ると、障害が起きた 1 件の原因をログから追えず、さらに過去 90 日の調査と外部監視連携まで頼まれる。',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '画面の文字ではなく「終了コード」が成否を伝える',
        body: 'パソコンのターミナルでコマンドを実行して入力待ちへ戻ったとき、直前のコマンドは文字を表示しただけでなく、呼び出し元の OS に **終了コード（Exit Code）** という 0〜255 の小さな整数を返しています（Bash では直後に `echo $?` で確認できます）。\nUnix / Linux の約束として、**0 が正常終了、0 以外（非ゼロ）が異常終了** です。Cloud Build などの CI が「このステップは成功したか、ここで止めるべきか」を判定するのは画面の文字列ではなく、この終了コードです。たとえ画面に「FAIL」や「失敗」と表示しても、終了コード `0` を返してしまうテストでは、ビルドは成功とみなされて後続ステップがそのまま動いてしまいます。',
      },
      {
        heading: '別々のコンテナ間で引き継がれる場所、消える場所',
        body: 'Cloud Build は `cloudbuild.yaml` に書かれた各ステップを、それぞれ **独立した別々のコンテナ** で実行します。相対パスの起点となるフォルダを作業ディレクトリと呼び、Cloud Build では既定の `/workspace` にソースコードが展開され、同じビルド内の後続ステップへそのまま引き継がれます。\n反対に、各コンテナの内部だけにある `/tmp` へ書いたファイルや、ステップ実行中に設定しただけの環境変数は、そのコンテナが終わると消えてしまい、次のステップからは見えません（明示的に別の共有ボリュームを設定した場合はその場所も共有できます）。なお、図の例は上から順に走る直列実行であり、検査ステップを先頭に置いて非ゼロで止める構成です。並列実行や失敗を許容する設定を使う場合は、同じ順序保証にはなりません。',
      },
      {
        heading: '「読む・作る・保存する」の 3 段階と権限の切り分け',
        body: '第4週のラボでは、手元のソースコードを専用バケットへ一時保存し、専用ビルド SA がそこから読み込んで Python の構文検査とコンテナイメージの作成を行います（※構文検査が通っても「返品期限の計算が業務的に正しいか」までは保証されないため、実運用では期待する回答を検証する機能テストも組み込みます）。なお、専用ビルド SA を指定してビルドを投入する開発者や CI 側には、その SA に対する `iam.serviceAccounts.actAs`（`roles/iam.serviceAccountUser`）とソース用バケットへの書き込み権限が必要です。\n完成したイメージは `cloudbuild.yaml` の `images:` 指定によって Artifact Registry へ保存（push）されます。エラーが起きたときは工程で切り分けます。検査より前のソース取得で失敗したなら一時保存バケットの読み取り権限、最後の push で拒否されたなら対象リポジトリへの書き込み権限（`roles/artifactregistry.writer`）を調べます。また専用ビルド SA を使ってビルドログを Cloud Logging へ送る場合は、`options.logging: CLOUD_LOGGING_ONLY` と `roles/logging.logWriter` をセットで指定します（ユーザー所有のログバケットを使う構成なら、その宛先バケットの権限を確認します）。',
      },
      {
        heading: 'あとから同じ中身を再現するための固定と、SA の分離',
        body: '同じソースコードからもう一度ビルドしても、ベースイメージや依存ライブラリの更新によって中身が変わることがあります。そのため、完成したイメージの中身から計算される不変の指紋（ダイジェスト）を取得し、`:v1` のような動き得るタグではなく `@sha256:...` で指定してデプロイします。なお、リポジトリ側でタグを別のイメージへ付け替えても、すでに稼働中の Cloud Run リビジョンの中身が勝手に変わることはありません。\nもう 1 つの重要な原則が **ビルド用 SA と実行時 SA の分離** です。ビルド中には `pip install` などの外部依存パッケージのコードも実行されます。もしビルド用 SA に本番の規約データを読む権限まで渡してしまうと、依存パッケージが侵害されたときに本番データまで抜き取られるサプライチェーン攻撃のリスクが広がります。ビルド SA には「ソース読取・AR 書込・ログ書込」だけを持たせ、本番データへの権限は実行時 SA だけに限定します。',
      },
    ],
    examQuiz: {
      title: '検査には成功したのに新版を配れない',
      scenario:
        '専用ビルド SA で Cloud Build を実行したところ、ビルドログには「検査成功」「イメージ作成成功」と残ったあと、最後の Artifact Registry への登録工程（`PUSH`）で権限拒否になって終了しました。稼働中の旧版は正常に配信されています。最初に行うべき対処はどれですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: 'Cloud Run の実行時 SA に、Artifact Registry の読み取り権限を追加する。',
          correct: false,
          rationale:
            '失敗したのはデプロイ・起動より前の「ビルド成果物をリポジトリへ書き込む工程」です。実行時 SA はこの工程に関与していません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: 'ビルド用 SA と保存先リポジトリを確認し、対象リポジトリへの書き込み権限を付与して再ビルドする。',
          correct: true,
          rationale:
            'ソース取得とイメージ作成までは成功しています。ビルド用 SA に保存先リポジトリの `roles/artifactregistry.writer` が付いているかを確認して修正し、再実行後に保存されたダイジェスト（`@sha256:...`）まで確かめます。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '稼働中の旧版サービスを一度停止してから、同じ設定でビルドをやり直す。',
          correct: false,
          rationale:
            '旧版を止めてもリポジトリへの書き込み権限不足は解消せず、正常に動いている利用者へ不要な障害を起こすだけです。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '検査には成功したのに新版を配れない',
      answer:
        'ビルド用 SA に対象 Artifact Registry リポジトリの `roles/artifactregistry.writer` があるかを確認して付与し、再実行後に保存先のダイジェストまで確かめます。旧版への影響はありません。',
    },
    labPredictionPrompt:
      '専用ビルド SA を指定した Cloud Build で、ログ設定を省略した場合と `roles/artifactregistry.writer` を外した場合で、エラーの起きるタイミングはどう違いますか？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
  {
    id: 'w04-p2',
    week: 4,
    part: 2,
    domain: 'ログ・監査',
    estimatedMinutes: 7,
    docLinks: [
      {
        label: 'Cloud Run のロギングと構造化ログ（トレース相関）',
        url: 'https://docs.cloud.google.com/run/docs/logging',
      },
      {
        label: 'Cloud Audit Logs の種類と既定設定',
        url: 'https://docs.cloud.google.com/logging/docs/audit',
      },
      {
        label: 'Log Router の概要（シンク・バケット・除外フィルタ）',
        url: 'https://docs.cloud.google.com/logging/docs/routing/overview',
      },
      {
        label: '保存済みログを分析する',
        url: 'https://docs.cloud.google.com/logging/docs/analyze/query-and-view',
      },
      {
        label: 'ログバケットからコピーする',
        url: 'https://docs.cloud.google.com/logging/docs/routing/copy-logs',
      },
      {
        label: 'シンクの設定と権限',
        url: 'https://docs.cloud.google.com/logging/docs/export/configure_export_v2',
      },
      {
        label: '保持期間の一覧',
        url: 'https://docs.cloud.google.com/logging/quotas',
      },
      {
        label: '保持ポリシーのロック',
        url: 'https://docs.cloud.google.com/storage/docs/bucket-lock',
      },
    ],
    ankiCardIds: ['pca-w04-007', 'pca-w04-008', 'pca-w04-009', 'pca-w04-010'],
    shortTitle: 'Cloud Logging と転送先',
    title: 'Cloud Logging：構造化ログ・監査ログと Log Router の設計',
    tagline:
      'アプリの標準出力と入口リクエストログの 2 層を結び、監査ログの保持と Log Router による宛先選定を整理する',
    visualTypeLabel: 'stdout/stderr 経路図 ＋ Log Router 転送分岐図',
    story: {
      episodeLabel: '第14話',
      hookTitle: '昨日の障害原因を追い、過去 90 日の傾向と明日の外部監視にも応えよ',
      request:
        '返品期限の検索が昨日からときどき失敗している。運用担当からは「失敗した 1 件の直接原因を今すぐ追いたい」、分析担当からは「過去 90 日分の検索ログを売上表と突き合わせて傾向を調べたい」、さらにセキュリティ担当からは「明日から社外の監視システムにも異常ログをリアルタイムで送り、監査記録は 5 年間消せない形で残したい」と 3 つの依頼が同時に舞い込んだ。',
      goal: '1 件の失敗を入口とアプリ内部の両面から突き止め、過去ログの調査範囲と今後の外部転送・長期保管を漏れなく設計する。',
      challenge:
        'ローカル開発ではターミナルの画面に出ていたアプリの記録が、画面のない Cloud Run ではどこへ行き、入口の通信記録とどう結び付くのかが見えにくい。さらに、今日から転送設定を作れば過去 90 日分も自動で外部へ届くのかどうか判断に迷った。',
      nextBridge: {
        nextLessonId: 'w04-p3',
        nextLabel: '第15話：Cloud Monitoring と分布・カーディナリティへ',
        teaser: '1 件のログを追う仕組みと転送先が整理できた。次は全体の傾向を常時見守る監視――ところが「遅い」という苦情と平穏な平均値グラフの矛盾にぶつかる。',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '端末の `stdout` / `stderr` から、Cloud Run の 2 層ログへ',
        body: 'パソコンのターミナルで `echo Hello` を実行すると画面に文字が出ますが、`echo Hello > memo.txt` のように `>` を付けると出力先をファイルへ付け替えられます。プログラムには最初から、通常の文字を出す **標準出力（`stdout`）** と、診断メッセージを出す **標準エラー出力（`stderr`）** の 2 本の出口パイプが用意されています。Cloud Run のコンテナには画面（モニター）がない代わりに、基盤がこの 2 本の出口パイプを Cloud Logging へ自動で回収してくれます（逆に、アプリがコンテナ内のファイルへ書き出しただけでは同じログには流れません）。\nもう 1 つ重要なのが、アプリの手前に立つ入口プロキシ（受付窓口サーバー）の存在です。入口プロキシは受け取った HTTP リクエストの URL・ステータスコード・所要時間を `run.googleapis.com/requests` として自動記録します。ただし「アプリの中で何を探して失敗したか」までは入口プロキシには分からないため、詳細理由はアプリ自身が `stdout` / `stderr` へ書く必要があります。なお、どちらのパイプへ書いたかと、HTTP レスポンスが何番で終わったかは独立しています。',
      },
      {
        heading: '1 行の JSON で項目に分け、トレース ID で入口と結ぶ',
        body: '平文で `ERROR lookup failed` と書き出すと、あとから見てもただ一続きの文字列にすぎません。代わりに 1 行の JSON で `{"severity":"ERROR","event":"manual_lookup_failed","message":"検索失敗"}` のように出力すると、Cloud Logging が自動解析し、重要度は `severity`、失敗の種類は `jsonPayload.event` として確実に絞り込めます（集計しやすいよう、`event` には安定した名前を決めておきます）。\nさらに、入口の `requests` ログとアプリが出した `stdout` ログを「同じ 1 件のリクエスト」として結び付けるには、リクエストの `X-Cloud-Trace-Context` ヘッダー（`TRACE_ID/SPAN_ID;...` 形式）が存在するとき `/` の前の先頭トレース ID を取り出し、`logging.googleapis.com/trace` フィールドへ `projects/<プロジェクトID>/traces/<トレースID>` の形式で入れます。時刻が近いというだけで同一と決めつけず `revision_name` も突き合わせ、認証トークンや個人情報（PII）は絶対にログへ残しません。',
      },
      {
        heading: '「誰が設定を変えたか」と「誰がデータを読んだか」は別の監査ログ',
        body: 'Cloud Audit Logs（監査ログ）には 4 種類あります。IAM や Cloud Run の設定変更を残す **Admin Activity** と、基盤側による変更を残す **System Event** は常に有効（無効化不可）で、`_Required` バケットに 400 日間無料で保存されます。VPC Service Controls などのセキュリティポリシーによる拒否を残す **Policy Denied** も既定で有効で、`_Default` バケットへ保存されます（通常の IAM 権限不足による `403` とは別枠です）。一方、個々のデータ読み書きを残す **Data Access** は、BigQuery など一部を除き **既定で無効** です。Cloud Storage の読み取り履歴を調べたい場合は、対象サービスの `DATA_READ` が当時有効になっていたかを確認しなければなりません。\n通常のアプリログやリクエストログが入る `_Default` バケットの保持期間は既定 30 日です。過去の調査を頼まれたときは、実際の保持設定・除外フィルタ・他の保管先を確認し、「そもそも記録されていなかった期間」と「保存期限が切れて消えた期間」を混同せず正確に伝えます。',
      },
      {
        heading: 'Log Router は「通過する瞬間」に行き先を振り分ける',
        body: 'すべてのログが通過する分岐点が **Log Router** で、抽出条件と転送先の組を **シンク（Sink）** と呼びます。新しく届いたログが複数のシンク条件に一致すれば、複数の宛先へ同時にコピーされます。たとえば `_Default` 宛てのシンクの除外フィルタで正常なヘルスチェックを除外しても、別のシンクの判定は独立して動きます（なお `_Required` の対象は除外できません）。\n宛先は用途で選びます。SQL で他データと結合するなら BigQuery、長期保管や一定期間管理者も消せない改ざん不可保管（**WORM**：保持ポリシーロック併用）なら Cloud Storage、全社の警告を集める外部の統合セキュリティ監視（**SIEM**）へリアルタイムに送るなら Pub/Sub を使います。\n外部宛てのシンクを作ったときは、設定画面に表示される書き込み主体（`writerIdentity`）に宛先側の書き込み権限を付与し、設定反映後にテストログを 1 件流して宛先への到着まで確認します。最大の注意点は、**新しいシンクが転送できるのは作成後に通過した新規ログだけ** であり、すでに保存済みの過去ログは遡って流れないことです。すでに分析対応のログバケットへ保存されている過去分を SQL で調べたい場合はその場で **Log Analytics** を使い、過去分をファイルとして別環境や監査へ渡したい場合は期間を指定して Cloud Storage へコピーする **Copy Logs** 機能で対応します。',
      },
    ],
    examQuiz: {
      title: '過去分の調査と今後の連携を同時に頼まれたとき',
      scenario:
        '分析担当から「直近 90 日分の検索ログを SQL で調べたい。さらに今日以降は既存の BigQuery 売上表と毎日結合したい」と依頼されました。現在、分析対応のログバケットには 90 日分のログが残っており、担当者は保存済みログの閲覧権限も持っています。最も適切な対応はどれですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '保存済みの 90 日分はログバケット側で SQL 分析（Log Analytics）し、今後の分は BigQuery 宛てのログシンクを設定する。',
          correct: true,
          rationale:
            '過去分はすでにログバケットにあるため、その場で SQL 分析して対応できます。継続分は BigQuery へのシンクを設定し、`writerIdentity` の書き込み権限と切り替え境界の抜け漏れを確認します。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: 'BigQuery 宛てのログシンクを新しく作り、過去 90 日分が自動転送されるのを待つ。',
          correct: false,
          rationale:
            'Log Router のシンクは作成以前に通過した過去ログを遡って転送しません。宛先を BigQuery にしても過去分は届きません。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: 'ログバケットの保持期間を今日から 90 日に変更し、過去分が BigQuery へ移るのを待つ。',
          correct: false,
          rationale:
            '保持期間はログバケット内に残す長さの設定であり、BigQuery への転送開始や既存データの移動とは別の仕組みです。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '過去分の調査と今後の連携を同時に頼まれたとき',
      answer:
        '保存済みの 90 日分は分析対応ログバケットで SQL 分析し、今後の継続分は BigQuery 宛てのシンクを設定します。シンクは作成後の新規ログしか転送しないため、過去分と継続分を分けて扱います。',
    },
    labPredictionPrompt:
      'Cloud Run の `stdout` へ 1 行 JSON で `severity: "ERROR"` を出した場合と、平文 `print("ERROR: ...")` を出した場合で、Cloud Logging のフィルタ検索性はどう変わりますか？',
    decisionCasesTitle: '運用担当の依頼にどう答えるか（Log Router と保管先の選び方）',
    decisionCases: [
      {
        situation: '過去 90 日間を集計したいが、残っているのは `_Default` の直近 30 日分だけ。',
        choice: '「集計できるのは直近 30 日分のみ」と明記して集計する。',
        whyAndTradeoff:
          '他に原本がなければ期限切れの 60 日分は復元できません。データが存在しない期間を「0 件」と混ぜてしまうと、傾向判断を誤ります。',
      },
      {
        situation: 'ログバケットに保存済みの過去ログを、別環境や監査用にファイルで渡したい。',
        choice: 'ログバケットから Cloud Storage へ、期間を指定してコピー（Copy Logs）する。',
        whyAndTradeoff:
          'シンクは過去分には適用されませんが、コピー機能なら保存済みの範囲を取り出せます。今後の継続的な転送には別途シンクを設定します。',
      },
      {
        situation: 'これから 5 年間、プロジェクト管理者であっても消せない形（WORM）で監査記録を保管したい。',
        choice: '専用の Cloud Storage バケットへ転送し、保持ポリシーを検証したうえでロックする。',
        whyAndTradeoff:
          'Cloud Storage へ転送しただけでは管理者による削除を防げません。保持ポリシーのロック後は期間を短縮できないため、対象と起算点を事前に確かめてからロックします。',
      },
      {
        situation: '今後の異常ログを、社外の統合セキュリティ監視システム（SIEM）へリアルタイムに届けたい。',
        choice: 'Pub/Sub トピックへシンクで転送し、購読側（SIEM コネクタ等）で受け取る。',
        whyAndTradeoff:
          '保管用ファイルの到着を待つ Cloud Storage とは異なり、通知・ストリーミング連携に向きます。受信側の認証設定・遅延・再送時の重複処理も合わせて検証します。',
      },
    ],
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
  {
    id: 'w04-p3',
    week: 4,
    part: 3,
    domain: '監視・アラート',
    estimatedMinutes: 7,
    docLinks: [
      {
        label: 'Cloud Monitoring の概要とメトリクススコープ',
        url: 'https://docs.cloud.google.com/monitoring/docs/monitoring-overview',
      },
      {
        label: 'Cloud Run のシステムメトリクス一覧',
        url: 'https://docs.cloud.google.com/monitoring/api/metrics_gcp#gcp-run',
      },
      {
        label: 'ログベースメトリクスの構成（カウンター型・分布型）',
        url: 'https://docs.cloud.google.com/logging/docs/logs-based-metrics',
      },
      {
        label: 'アラートポリシーの設計と持続時間',
        url: 'https://docs.cloud.google.com/monitoring/alerts',
      },
      {
        label: 'Cloud Run の指標定義',
        url: 'https://docs.cloud.google.com/monitoring/api/metrics_gcp_p_z#run',
      },
    ],
    ankiCardIds: ['pca-w04-011', 'pca-w04-012', 'pca-w04-013'],
    shortTitle: 'Cloud Monitoring と分布・カーディナリティ',
    title: 'Cloud Monitoring：パーセンタイル・エラー率・ログベースメトリクス',
    tagline:
      '平均値や全体合算に隠れる少数の異常を分布とラベル分割で見抜き、時系列数の急増を防ぐ監視設計を掴む',
    visualTypeLabel: 'p95 分布図 ＋ ラベル粒度・カーディナリティ比較図',
    story: {
      episodeLabel: '第15話',
      hookTitle: '「遅い」と問い合わせが来るのに、監視グラフの平均値は平穏なまま',
      request:
        '新版を一部の利用者へ試験配信し始めた直後から、サポート窓口に「検索の応答が極端に遅いときがある」という声が届き始めた。ところが監視ダッシュボードを開いても、全体の平均応答時間や全体のエラー率は普段とほとんど変わらない平穏な数字のままだった。',
      goal: '少数の利用者だけに起きている遅延や新版のエラー悪化を見落とさず、かつ監視コストや上限を破綻させない指標・ラベル・アラートを設計する。',
      challenge:
        '全体の代表値だけでは少数の異常が埋もれてしまう。一方で「それならリクエスト ID ごとにグラフを分ければ全部見えるのでは？」という案も出たが、どの粒度で分け、どの指標で監視すべきか境界を見極める必要がある。',
      nextBridge: {
        nextLessonId: 'w04-p4',
        nextLabel: '第16話：切り戻しと復旧確認へ',
        teaser: '異常を素早く見抜く監視の目線が揃った。第1段階の最終話は、カナリア配信で実際にエラーが跳ねたときの切り戻しと「本当に復旧した証拠」の集め方だ。',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '速い順に並べた境目：パーセンタイル（`p50` / `p95` / `p99`）',
        body: '応答時間のばらつきを見るとき、平均値だけでは「ごく一部の極端に遅い人」が多数の速い人に薄められてしまいます。そこで使うのが **パーセンタイル** です。全リクエストを応答が速い順に並べ、「全体の何 % までがその時間以下に収まっているか」という境目を見ます。\nたとえば 20 件の 95% は 19 件です。図の計算ルール（件数 × 割合を切り上げた順位）では、`p50`（中央値）は 10 番目、`p95` は 19 番目、`p99` は 20 番目になります（※実際の監視基盤では区間ごとの分布データから推定するため、厳密な順位計算とわずかに異なる場合もあります）。ここで 20 人中 19 人が `100 ms`、最後の 1 人だけが `2,100 ms` だったとすると、`p95` は `100 ms` のまま動きません。「全員が 1 秒以内」や「1 秒超えの割合」が目標なら、`p95` だけで安心せず、1 秒を超えた件数と全件数を直接比べる必要があります。',
      },
      {
        heading: 'エラー率は「何を 1 件と数えるか」を揃えて計算する',
        body: 'HTTP `500`〜`599` のサーバーエラーをまとめて `5xx` と呼びます。エラー率を求めるときは、同じ時間帯（例：同じ 5 分）・同じリビジョン・同じ対象 URL で「`5xx` の件数 ÷ 全リクエスト数」を計算します。新旧リビジョンを合算して全体のエラー率を出す場合は、**分子同士を足した合計を、分母同士を足した合計で割る** のが原則です（母数が違う 2 つの % を単純平均してはいけません。また母数が 0 件のときは率を計算できません）。\nさらに、Cloud Run のシステムメトリクス `request_count` は Cloud Run のフロントエンド／リビジョンに到達したリクエストを数える指標です。到達前のネットワーク障害・DNS 不具合・Ingress 拒否までは数えられないため、外側から定期的にアクセスする疎通監視（Uptime Check）も組み合わせて穴を塞ぎます。',
      },
      {
        heading: 'HTTP `200` のまま隠れる失敗を、ログベースメトリクスで検知する',
        body: 'アプリが内部エラーを捕捉したあと、利用者へ代替メッセージとともに HTTP `200` を返す実装になっていると、`5xx` のシステムメトリクスには異常が一切表れません。こうした業務エラーを監視するには、失敗のたびに特定の `event` 名を構造化ログへ 1 回出力し、その一致件数を数える **ログベースメトリクス（カウンター型）** を作成します（Log Router のシンクと同様、作成前に到着した過去ログは遡って集計されません）。\n注意したいのは、カウンター型は「条件に一致したログの行数」を数える点です。1 回の失敗で該当ログを 2 行出してしまえば 2 件とカウントされます。また件数ではなく、ログ内の処理時間（ms）などのばらつきを集計したい場合は、数値を抽出する **分布型（Distribution）** を選びます。',
      },
      {
        heading: '線の本数（カーディナリティ）と、アラートの時間条件・欠測',
        body: '監視グラフに描かれる 1 本 1 本の折れ線（同じ対象の数値を時刻順に並べたもの）を **時系列** と呼びます。Cloud Monitoring は、`revision_name` や `error_code` などラベル値の組み合わせごとに独立した時系列を作ります。この「ラベルが取り得る値の種類の多さ」が **カーディナリティ** です。リクエストごとに毎回変わる `request_id` をメトリクスラベルへ入れると折れ線が数万本以上に急増して上限超過や高額課金を引き起こすため、個別 ID の追跡は Cloud Logging に任せ、メトリクスには少数の分類ラベルだけを使います。\nアラート設定では、「1 分ごとの失敗件数が 10 件を超える状態が 5 分間続いたら通知する」のように、**集計幅（1 分）** と **継続時間（5 分）** を分けて設計します。また、トラフィック途絶や送信遅延でデータが来ていない「欠測」を「エラー 0 件」と早合点せず、疎通監視や欠測時のアラート挙動も決めておきます。',
      },
    ],
    examQuiz: {
      title: '母数が違う 2 つの版から、全体のエラー率と調査対象を判断する',
      scenario:
        '同じ 5 分間に、旧版（`v1`）は 80 件中 4 件、新版（`v2`）は 20 件中 4 件が失敗しました。全体のエラー率と、追加で調べるべき版について正しい判断はどれですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '全体は 12.5%（5% と 20% の平均）。新版を調べる。',
          correct: false,
          rationale:
            '旧版 80 件と新版 20 件で母数が異なるため、5% と 20% を単純平均した 12.5% は全体のエラー率になりません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '全体は 8%。失敗件数はどちらも 4 件で同じなので、新旧の版に差はない。',
          correct: false,
          rationale:
            '同じ 4 件でも、80 件中の 4 件（5%）と 20 件中の 4 件（20%）では失敗する確率が大きく異なります。リビジョン別の母数と分子を分けて見る意味がここにあります。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '全体は 8%（8 ÷ 100）。新版の 20% と旧版の 5% を比べ、リクエスト内容や個別ログを調べる。',
          correct: true,
          rationale:
            '分子合計 8 件を分母合計 100 件で割ると全体は 8% です。新版の 20% は有力な異常の手掛かりですが、母数 20 件はまだ小さく届いたリクエストの種類が偏っている可能性もあるため、個別ログで原因を裏付けます。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '母数が違う 2 つの版から、全体のエラー率と調査対象を判断する',
      answer:
        '全体は（4＋4）÷（80＋20）＝ 8% です。新版の 20% は旧版の 5% より高く調査すべき手掛かりになりますが、母数が小さくリクエスト種別の偏りもあり得るため個別ログで原因を確定します。',
    },
    labPredictionPrompt:
      'Cloud Run のエラー監視で、`request_count`（システムメトリクス）と `w4_manual_error_count`（ログベースメトリクス）はそれぞれどんな異常を補い合いますか？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
  {
    id: 'w04-p4',
    week: 4,
    part: 4,
    domain: 'リリース検証',
    estimatedMinutes: 8,
    docLinks: [
      {
        label: 'Cloud Run の段階ロールアウト・タグ・ロールバック',
        url: 'https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration',
      },
      {
        label: 'Cloud Run のトラブルシューティング（入口 403 / 実行 500 / 429）',
        url: 'https://docs.cloud.google.com/run/docs/troubleshooting',
      },
      {
        label: 'Cloud Deploy（今後の CD 拡張・第13週への接続）',
        url: 'https://docs.cloud.google.com/deploy/docs/overview',
      },
      {
        label: 'Cloud Run のリクエストログ',
        url: 'https://docs.cloud.google.com/run/docs/logging',
      },
    ],
    ankiCardIds: ['pca-w04-014', 'pca-w04-015', 'pca-w04-016'],
    shortTitle: '切り戻しと復旧確認',
    title: 'リリース検証と切り戻し：層別切り分けと復旧完了の証拠',
    tagline:
      'カナリア配信での異常検知から再ビルドなしの切り戻し、切り戻し後に残るログの見分け方と復旧判断の条件までを一連の流れで固める',
    visualTypeLabel: '通常 URL vs タグ URL 切り戻し検証図',
    story: {
      episodeLabel: '第16話',
      hookTitle: '旧版 100% へ戻した直後に新版の 500 ログ――本当に復旧したのか？',
      request:
        '検索アプリの新版 `v2` を本番の 10% へ段階配信したところ、新版側だけでエラー率が急上昇した。幸い、旧版 `v1` も現在の規約データをそのまま読み取れる互換性があることは事前に確認済みだ。すぐに旧版 100% へ切り戻す指示が出た。',
      goal: '利用者への影響を最小限に抑えて安全に切り戻し、「もう通常利用者は壊れていない」と客観的な証拠で復旧完了を宣言できるようにする。',
      challenge:
        '切り戻しコマンド自体は成功したのに、その数分後もログ画面に新版 `v2` の `500` エラーが 1 件表示された。しかも裏側ではキューに預けた非同期依頼も動いている。切り戻しが反映されていないのか、別の経路からのアクセスなのかをどう見分ければよいか。',
    },
    deepDiveParagraphs: [
      {
        heading: '公開する前に「安全に戻れる条件」を揃えておく',
        body: 'リリースを始める前に、現在正常に動いている旧リビジョン名・設定・データ形式の互換性を控えておきます。もし新版が書き込んだ新しいデータ形式を旧版が読めない場合、トラフィック配分だけを旧版へ戻すとむしろ被害が広がってしまいます。後方互換性を事前に確かめ、必要なら書き込み停止手順やデータ復旧策まで用意しておくのが大前提です。\nデプロイ時はまず通常配信 `0%` のまま新版へ検証用タグ（`--no-traffic --tag=...`）を付け、タグ専用 URL で認証・代表的な検索・保存まで確認します。ここで失敗すれば通常配信は一切増やしません（※第4週のラボに限り、他の利用者がいない専用サービスで切り戻しの実測をするため意図的に失敗版を 10% へ流します）。',
      },
      {
        heading: 'ステータスコードごとに「どこまで届いたか」を切り分ける',
        body: '障害発生時は、応答コードと 2 層のログから原因のある層を絞ります。\n**HTTP 401 / 403 の場合**：宛先 URL・呼び出し元・認証トークン（失効や `aud` 不一致を含む）と入口の `requests` ログを照合します。アプリログに依頼番号が出た直後に下流サービスから `PERMISSION_DENIED` が返っているなら、入口ではなく実行時 SA と対象リソース（バケットや DB）の権限を調べます。なお、アプリログの検索結果が空だからといって「未到達」と即断せず、出力漏れ・除外フィルタ・到着遅延・検索条件の違いも確認します。\n**HTTP 429 の場合**：アプリ自身の流量制限か、Cloud Run が空きインスタンスを確保できなかったのかを切り分けます。リクエスト待ち時間・同時処理数（`concurrency`）・台数上限（`max-instances`）と実際のインスタンス数を突き合わせます。\n**HTTP 500 の場合**：リビジョン別の例外ログと下流の応答を確認します。旧版も同時刻に悪化していれば、新版単体のバグではなく共有している下流依存先の障害も疑います。',
      },
      {
        heading: '切り戻した瞬間に消えない 4 つの要素を見分ける',
        body: '新版だけで障害が再現し、旧版が安全に動くことを確認できたら、コンテナを再ビルドせず通常 URL のトラフィック配分を旧版 `100%` へ切り戻します。ただし、切り戻しコマンドが成功した瞬間に新版のログがゼロになるわけではありません。① 配分変更が全体に反映されるまでのわずかな時間差、② 切り戻し前にすでに新版で始まっていた処理中リクエスト、③ 検証用に残したタグ URL への直接アクセス、④ 依頼 42 のようにすでにキューへ投入済みの非同期タスクや保存済みデータ、の 4 つが残り得ます。\nそのため、切り戻し後に新版の `500` ログを 1 件見つけてもすぐ「切り戻し失敗」とは決めつけません。ログの `timestamp`（発生時刻）と `receiveTimestamp`（受信時刻）を比べ、リクエスト URL・`revision_name`・トレース ID・呼び出し側の記録から、「反映後の通常 URL への新規アクセスなのか」「以前の要求やタグ URL 経由なのか」を切り分けます。',
      },
      {
        heading: '「復旧完了」と宣言する前に確かめる証拠',
        body: '配分が反映されたあとの時間帯だけに絞り、通常 URL に十分な件数の新規リクエストが届いたことを確認したうえで、① 新規リクエストが旧リビジョンへ実際に届いていること、② `5xx` エラー率と応答遅延、③ 利用者から見える実際の回答内容、の 3 点を平常時と比べます。ログの到着遅延も待って確認し、数件の `200` が出ただけで「まれに起きる失敗まで直った」と早合点しないようにします。\n非同期処理を含むシステムでは、受付サービスが `202` を返したことだけで安心せず、Cloud Tasks キューの滞留件数と再試行、ワーカーによる回答保存件数、使用した規約の世代まで追って完了を確かめます。最後に、問題のある新版へ直接届いてしまう検証用タグは、調査が終わったら忘れずに外しておきます。',
      },
    ],
    examQuiz: {
      title: '旧版へ戻したのに回答が届かない',
      scenario:
        '通常 URL の新規アクセスは旧版へ 100% 届くようになり、受付レスポンスもすべて `202` になりました。ところが、少し前に受け付けた依頼の回答が一向に届かず、Cloud Tasks キュー内の最古の未処理経過時間が増え続けています。次に取るべき行動はどれですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '通常 URL の応答がすべて `202` に戻ったため、復旧完了と判断する。',
          correct: false,
          rationale:
            '`202` は「受付がキューへ渡した」までの結果にすぎません。キューの滞留が増え続けており、裏側の回答作成が完了していることは確かめられていません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '滞留中の依頼番号を 1 件選び、キューの配信結果・ワーカーのログ・使用した規約の版と回答の保存状況をたどる。',
          correct: true,
          rationale:
            '具体的な 1 件を追うことで、配信前の詰まりなのか、ワーカー入口での拒否なのか、保存後の再試行ループなのかを正確に見分けられます。再投入を検討する前にも、既存の結果ドキュメントが残っていないか必ず照合します。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '滞留しているすべての依頼に新しい番号を振り直し、キューへ一斉に再投入する。',
          correct: false,
          rationale:
            'すでに回答保存や外部通知を終えて応答だけが失われた依頼に別番号を付けてしまうと、別件として二重処理される危険があります。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '旧版へ戻したのに回答が届かない',
      answer:
        '滞留中の依頼を 1 件選び、キューの配信結果・ワーカーのログ・使用した版と回答の保存状況をたどります。`202` は受付完了にすぎず、番号を変えて再投入すると二重処理の危険があります。',
    },
    labPredictionPrompt:
      '切り戻しコマンドが成功した直後に確認すべき 3 つの観点を、自分の言葉で挙げると何ですか？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
];
