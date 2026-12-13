import type { FillInBlankItem, LabGuideData, LessonData } from '../types';

export const AUTH_FOUNDATION_FILL_ITEMS: FillInBlankItem[] = [
  {
    id: 'auth-1',
    category: '主体区分',
    prompt:
      'デプロイ担当者の権限は確認済み。別プロジェクトの Artifact Registry から Cloud Run 基盤がイメージを取得するとき、`roles/artifactregistry.reader` を付ける対象は【　　】である。',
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
      '同じプロジェクト内でも、この非公開バケットへのアクセスには認証が必要です。ADC は「トークン不要」ではなく、実行環境のメタデータサーバーから短命の OAuth アクセストークンを自動取得してリクエストへ添付する仕組みです。',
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
      '専用ビルド SA で Cloud Logging だけにビルドログを残したい。 `cloudbuild.yaml` に【　　】を指定し、ビルド SA へ `roles/logging.logWriter` を付ける。',
    choices: ['`options.logging: CLOUD_LOGGING_ONLY`', '`roles/run.invoker`', '`--allow-unauthenticated`'],
    answerIndex: 0,
    explanation:
      '専用ビルド SA を使う場合、Google 管理の既定ログバケットは利用できないため、`CLOUD_LOGGING_ONLY`  の明示と `roles/logging.logWriter` が必要です。',
  },
  {
    id: 'w4-lab-2',
    category: 'Cloud Logging',
    prompt:
      'Cloud Run で HTTP 403 が返ったのにアプリの標準出力ログ（`stdout`）に何も残っていない。最初に調べるログと原因候補は【　　】である。',
    choices: [
      '`run.googleapis.com/requests`（入口の IAM / Invoker / トークン検証で拒否された可能性）',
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
      'Log Router で Cloud Storage 宛てのログシンクを新しく作った直後、過去 30 日分の既存ログはどうなるか？また、宛先バケットへの書き込み権限を誰に付与するか？',
    choices: [
      '過去 30 日分も自動コピーされる／権限は作成者ユーザーへ付ける',
      'シンク作成後の新規ログだけが転送される／権限はシンクが発行する `writerIdentity`（サービスエージェント等）へ付ける',
      '過去分も含め即時 BigQuery へ同期される／権限設定は不要',
    ],
    answerIndex: 1,
    explanation:
      'Log Router のシンクは作成以降に通過した新規ログだけを転送します。宛先への書き込み権限（例：`roles/storage.objectCreator`）はシンクに表示された `writerIdentity` に対して付与します。',
  },
  {
    id: 'w4-lab-6',
    category: '復旧観測',
    prompt:
      'カナリア 10% で 5xx が急増し、旧リビジョンへ 100% 切り戻すコマンドが成功した。その直後に必須の行動は【　　】である。',
    choices: [
      'コマンド成功をもって復旧完了と宣言し調査を終了する',
      '反映後の通常 URL への新規要求が旧版に届くことをログで確認し、5xx 率・遅延と実際の応答内容を平常時と比べる',
      'コンテナイメージを再ビルドして `:latest` を上書きデプロイする',
    ],
    answerIndex: 1,
    explanation:
      '検証用のタグ URL は、切り戻し後も新版に届くことがあります。通常 URL と分けてログを調べ、メトリクスと利用者と同じ経路での疎通結果を照合します。非同期の処理では、受付済みの依頼の滞留や保存結果も確かめます。',
  },
];

const WEEK04_CORE_LAB_GUIDE: LabGuideData = {
  title: '第4週ラボ：Cloud Build → 構造化ログ → メトリクス → 意図的エラーの切り分けと切り戻し復旧を実測する',
  sandboxSummary:
    '利用者のいない個人用サンドボックスで、専用の非公開サービスを作ります。同じ Bash セッションを使い、課金先・操作アカウント・対象名を先に照合します。各コマンドの失敗時は後続を止めてください。実際のサービスに意図的な障害を入れないでください。',
  predictions: [
    {
      id: 'pred-1',
      question: 'ソース取得とイメージ保存では、ビルド用 SA のどの権限をどこで確認しますか。',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
    {
      id: 'pred-2',
      question: '認証なしの /ok と認証済みの /boom で、入口とアプリには何が残ると予想しますか。',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
    {
      id: 'pred-3',
      question:
        '予測 3：壊れたリビジョンへ 10% 振ったあと旧リビジョンへ 100% 切り戻したとき、コマンド成功だけで復旧と判断してはいけない理由は何か？切り戻し後に最低 3 つ何を確認すべきか？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
  ],
  handDrawTheme:
    '依頼を一件だけ選び、呼び出し元・入口・アプリ・ログの4か所を紙に描きます。認証なしの場合と、アプリが意図的に失敗する場合の到達点を書き込みます。',
  handDrawChecklist: [
    'HTTP の結果を記録する側と、失敗の理由を書く側を分けましたか。',
    '紙の図と実測を比べ、記録がないだけでは断定できない箇所に印を付けてください。',
  ],
  fillInBlanksTitle: 'Step 2B：穴埋めチェック（過密になりやすい論点：ビルド設定・監査ログ・切り分け）',
  commandScopeLegend:
    'コマンドはこの週に一度だけ順番に実行します。端末でのファイル作成と、GCP の設定変更を分けて読み、各段階の開始時刻と結果を控えます。',
  fillInBlanks: WEEK04_LAB_FILL_ITEMS,
  minimalCommands: [
    {
      title: '1. 変数設定・専用ビルド SA・Artifact Registry リポジトリとミニアプリを準備する',
      scopeNote: 'ローカル一時ファイル作成 ＋ GCP リソース作成（IAM / AR）',
      purpose:
        '個人サンドボックスのプロジェクトを確認したうえで、ラボ専用のビルド SA・実行時 SA・Artifact Registry リポジトリを作り、手元の `$WORKDIR` に構造化 JSON ログ対応のミニアプリと `cloudbuild.yaml` を作成します。',
      command:
        '# [ローカル操作] プロジェクト ID と共通変数・一時作業ディレクトリを定義\nPROJECT=\'YOUR-SANDBOX-PROJECT-ID\'\ngcp() { gcloud --project="$PROJECT" "$@"; }\ngcp billing projects describe "$PROJECT"\ngcp projects describe "$PROJECT" --format=\'table(projectId,name)\'\n\nREGION=asia-northeast1\nSUFFIX=$(date -u +%Y%m%d%H%M%S)\nREPO="w4-repo-$SUFFIX"\nSERVICE="w4-obs-$SUFFIX"\nBUILDER_ID="w4-builder-$SUFFIX"\nRUNTIME_ID="w4-runtime-$SUFFIX"\nWORKDIR=$(mktemp -d "${TMPDIR:-/tmp}/w4.XXXXXXXX")\nSTAGE="$PROJECT-w4-$SUFFIX"\nOPERATOR=$(gcloud config get-value account)\n\n# [GCP 操作] 必要な API を有効化\ngcp services enable cloudbuild.googleapis.com artifactregistry.googleapis.com \\\n  run.googleapis.com logging.googleapis.com monitoring.googleapis.com iam.googleapis.com storage.googleapis.com\n\n# [GCP 操作] 専用ビルド SA と専用実行時 SA を分けて作成\ngcp iam service-accounts create "$BUILDER_ID"\ngcp iam service-accounts create "$RUNTIME_ID"\nBUILDER_SA="$BUILDER_ID@$PROJECT.iam.gserviceaccount.com"\nRUNTIME_SA="$RUNTIME_ID@$PROJECT.iam.gserviceaccount.com"\n\n# [GCP 操作] 開発者に両 SA の actAs、ビルド SA に AR 書込＋ログ書込＋ソース読取付与\nfor SA in "$BUILDER_SA" "$RUNTIME_SA"; do\n  gcp iam service-accounts add-iam-policy-binding "$SA" \\\n    --member="user:$OPERATOR" --role=roles/iam.serviceAccountUser\ndone\ngcp artifacts repositories create "$REPO" --repository-format=docker --location="$REGION"\ngcp artifacts repositories add-iam-policy-binding "$REPO" --location="$REGION" \\\n  --member="serviceAccount:$BUILDER_SA" --role=roles/artifactregistry.writer\ngcp projects add-iam-policy-binding "$PROJECT" \\\n  --member="serviceAccount:$BUILDER_SA" --role=roles/logging.logWriter\n\ngcp storage buckets create "gs://$STAGE" --location="$REGION" --uniform-bucket-level-access --public-access-prevention\ngcp storage buckets add-iam-policy-binding "gs://$STAGE" \\\n  --member="serviceAccount:$BUILDER_SA" --role=roles/storage.objectViewer\n\n# [ローカル操作] 構造化 JSON ログ対応アプリ・Dockerfile・cloudbuild.yaml を作成\nmkdir -p "$WORKDIR/app"\ncat > "$WORKDIR/app/requirements.txt" <<\'EOF\'\nFlask\ngunicorn\nEOF\ncat > "$WORKDIR/app/main.py" <<\'PY\'\nimport json\nimport os\nfrom flask import Flask, request\n\napp = Flask(__name__)\nAPP_VERSION = os.environ.get("APP_VERSION", "v1")\nFAIL_MODE = os.environ.get("FAIL_MODE", "off")\n\ndef log_json(severity, event, message, **extra):\n    trace_header = request.headers.get("X-Cloud-Trace-Context", "")\n    trace_id = trace_header.split("/")[0] if trace_header else ""\n    entry = {\n        "severity": severity,\n        "event": event,\n        "message": message,\n        "appVersion": APP_VERSION,\n        **extra,\n    }\n    if trace_id:\n        entry["logging.googleapis.com/trace"] = f"projects/{os.environ.get(\'PROJECT_ID\', \'\')}/traces/{trace_id}"\n    print(json.dumps(entry, ensure_ascii=False), flush=True)\n\n@app.get("/ok")\ndef ok():\n    if FAIL_MODE == "on":\n        log_json("ERROR", "release_bug_500", "Simulated release regression on /ok", path="/ok")\n        return {"status": "error", "version": APP_VERSION}, 500\n    log_json("INFO", "manual_lookup_ok", "Handled request normally", path="/ok")\n    return {"status": "ok", "version": APP_VERSION}, 200\n\n@app.get("/boom")\ndef boom():\n    log_json("ERROR", "manual_lookup_failed", "Intentional 500 for observability lab", path="/boom")\n    return {"status": "boom", "version": APP_VERSION}, 500\nPY\ncat > "$WORKDIR/app/Dockerfile" <<\'EOF\'\nFROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY main.py .\nCMD ["gunicorn", "--bind", ":8080", "main:app"]\nEOF\ncat > "$WORKDIR/app/cloudbuild.yaml" <<\'EOF\'\nsteps:\n  - name: python:3.12-slim\n    id: syntax-check\n    entrypoint: python3\n    args: ["-c", "import py_compile, pathlib; py_compile.compile(\'main.py\', doraise=True); pathlib.Path(\'/workspace/report\').write_text(\'ok\')"]\n  - name: gcr.io/cloud-builders/docker\n    id: build-image\n    entrypoint: sh\n    args: ["-c", "test -s /workspace/report && docker build -t $_IMAGE ."]\nimages:\n  - "$_IMAGE"\noptions:\n  logging: CLOUD_LOGGING_ONLY\nEOF',
      observe:
        'ビルド用 SA には専用のソース保管先への読み取り、リポジトリへの書き込み、プロジェクトでのログ出力を許可します。実行用 SA はこの例で外部データを読みません。',
    },
    {
      title: '2. 専用ビルド SA で Cloud Build を実行し、@sha256 固定で安定版 v1 をデプロイする',
      scopeNote: 'GCP リソース操作（Cloud Build → Artifact Registry → Cloud Run）',
      purpose:
        '`gcloud builds submit` でテストとビルドを実行し、Artifact Registry から不変ダイジェスト（`@sha256:...`）を取り出して非公開 Cloud Run サービスへデプロイします。',
      command:
        '# [GCP 操作] 専用ビルド SA を明示して Cloud Build を実行（リージョンも明示）\nIMAGE_BASE="$REGION-docker.pkg.dev/$PROJECT/$REPO/manual-obs"\ngcp builds submit "$WORKDIR/app" \\\n  --region="$REGION" \\\n  --gcs-source-staging-dir="gs://$STAGE/source" --suppress-logs \\\n  --config="$WORKDIR/app/cloudbuild.yaml" \\\n  --service-account="projects/$PROJECT/serviceAccounts/$BUILDER_SA" \\\n  --substitutions="_IMAGE=$IMAGE_BASE:v1"\n\n# [GCP 操作] タグではなく不変ダイジェスト（@sha256:...）を取得\nDIGEST=$(gcp artifacts docker images describe "$IMAGE_BASE:v1" \\\n  --format=\'value(image_summary.digest)\')\nPINNED_IMAGE="$IMAGE_BASE@$DIGEST"\necho "Pinned image: $PINNED_IMAGE"\n\n# [GCP 操作] 安定版 v1 を非公開 Cloud Run へデプロイし、自分に Invoker を付与\ngcp run deploy "$SERVICE" \\\n  --image="$PINNED_IMAGE" --region="$REGION" \\\n  --service-account="$RUNTIME_SA" --no-allow-unauthenticated \\\n  --set-env-vars="APP_VERSION=v1,FAIL_MODE=off,PROJECT_ID=$PROJECT"\ngcp run services add-iam-policy-binding "$SERVICE" --region="$REGION" \\\n  --member="user:$OPERATOR" --role=roles/run.invoker\nURL=$(gcp run services describe "$SERVICE" --region="$REGION" --format=\'value(status.url)\')\nREV_V1=$(gcp run services describe "$SERVICE" --region="$REGION" --format=\'value(status.latestReadyRevisionName)\')\necho "URL=$URL  REV_V1=$REV_V1"',
      observe:
        'Cloud Build の履歴で syntax-check、build-image、PUSH を確認します。構文検査の成功時だけ /workspace/report を作り、次のステップは中身があるときだけイメージを作ります。検査対象は Python の構文だけです。取得したダイジェストと URL、旧リビジョン名が空でないことを確かめます。失敗したら最初に失敗したステップ、対象と権限、IAM の反映状況を確認します。',
    },
    {
      title: '3. エラーを起こす前にカウンターを用意する',
      scopeNote: 'GCP で指標を作成',
      purpose:
        'アプリが書いた二種類の失敗だけを数えます。HTTP 500 の自動記録まで数えると、同じ要求を二度数えかねません。',
      command:
        'METRIC="w4_manual_error_count_${SUFFIX}"\nBASE="resource.type=\\"cloud_run_revision\\" AND resource.labels.service_name=\\"$SERVICE\\""\nEVENTS=\'log_id("run.googleapis.com/stdout") AND (jsonPayload.event="manual_lookup_failed" OR jsonPayload.event="release_bug_500")\'\ngcp logging metrics create "$METRIC" --log-filter="$BASE AND $EVENTS" \\\n  --description="Week 4 application failure events"\ngcp logging metrics describe "$METRIC"',
      observe:
        '対象サービス名と event の条件が一致したら次へ進みます。指標の作成やデータの表示には時間がかかります。作成前の記録は遡って数えません。',
    },
    {
      title: '4. 認証なし、正常、意図的な失敗を比べる',
      scopeNote: '端末から HTTP 要求を送り、GCP の記録を照合',
      purpose:
        'curl は指定 URL に HTTP 要求を送る道具です。-i で応答ヘッダーも表示します。-H は送信するヘッダーの指定です。',
      command:
        'curl -i "$URL/ok"\nID_TOKEN=$(gcloud auth print-identity-token)\ncall_lab() {\n  curl --max-time 20 -sS -w \' HTTP %{http_code}\\n\' -H "Authorization: Bearer $ID_TOKEN" "$1"\n}\ncall_lab "$URL/ok"\nfor i in 1 2 3; do call_lab "$URL/boom"; done\ngcp logging read "$BASE AND log_id(\\"run.googleapis.com/requests\\")" \\\n  --limit=10 --format=\'table(timestamp,httpRequest.status,httpRequest.requestUrl,trace)\'\ngcp logging read "$BASE AND log_id(\\"run.googleapis.com/stdout\\")" \\\n  --limit=10 --format=\'table(timestamp,jsonPayload.event,resource.labels.revision_name,trace)\' ',
      observe:
        '認証なしの拒否と、認証ありの200・500を比較します。アプリの出力には manual_lookup_ok が1行、manual_lookup_failed が3行の想定です。遅延時は末尾の照会だけ繰り返します。入口の拒否はアプリに届かず、検索範囲にリクエストログも出ない場合があります。権限・URL・時刻も確認してください。',
    },
    {
      title: '5. 同じイメージで設定だけを変え、タグで試す',
      scopeNote: '専用サービスに通常配信0%の新版を作成',
      purpose: '通常 URL とタグ URL で応答を比べます。検証用タグの取得にはサービスの状態を使います。',
      command:
        'gcp run deploy "$SERVICE" --image="$PINNED_IMAGE" --region="$REGION" \\\n  --service-account="$RUNTIME_SA" --no-allow-unauthenticated \\\n  --set-env-vars="APP_VERSION=v2,FAIL_MODE=on,PROJECT_ID=$PROJECT" \\\n  --no-traffic --tag=cand\nCAND_URL=$(gcp run services describe "$SERVICE" --region="$REGION" --format=json |\n  python3 -c \'import json,sys; print(next(t["url"] for t in json.load(sys.stdin)["status"]["traffic"] if t.get("tag")=="cand"))\')\nREV_V2=$(gcp run services describe "$SERVICE" --region="$REGION" --format=\'value(status.latestReadyRevisionName)\')\nprintf \'%s\\n\' "$SERVICE" "$REV_V1" "$REV_V2" "$URL" "$CAND_URL"\ncall_lab "$URL/ok"\ncall_lab "$CAND_URL/ok"',
      observe:
        '通常 URL は v1 の200、タグ URL は v2 の500です。図の例と違い、ここでは失敗を必ず起こす設定です。実際のリリースならここで中止します。想定外の結果や空の変数があれば次へ進みません。',
    },
    {
      title: '6. ラボ限定で10%に配信し、通常 URL に要求を送って戻す',
      scopeNote: 'GCP の配分を変更し、端末から観測',
      purpose:
        '他の利用者がいない専用サービスだけで行います。最大30件を送り、応答本文の版を数えます。配分は確率なので、30件で新版が0件のこともあります。',
      command:
        'rollback_lab() {\n  gcp run services update-traffic "$SERVICE" --region="$REGION" --to-revisions="$REV_V1=100"\n}\nif [[ "$SERVICE" == "w4-obs-$SUFFIX" && -n "$SUFFIX" && -n "$REV_V1" && -n "$REV_V2" && "$REV_V1" != "$REV_V2" ]]; then\n  ID_TOKEN=$(gcloud auth print-identity-token)\n  if gcp run services update-traffic "$SERVICE" --region="$REGION" \\\n      --to-revisions="$REV_V1=90,$REV_V2=10"; then\n    for i in {1..30}; do call_lab "$URL/ok" || break; done\n  fi\n  rollback_lab\nfi',
      observe:
        '端末に出た通常 URL の件数と v2 の失敗数を記録します。直後に配信中の記録を調べるには、次の手順のログ照会で時間範囲を配信中に変更し、表示上限も増やします。0件なら未観測です。中断・切り戻し失敗時は対象を再確認し rollback_lab を実行してください。',
    },
    {
      title: '7. 反映後の時間だけで復旧を確かめる',
      scopeNote: '端末と Cloud Logging、Metrics Explorer で照合',
      purpose:
        '通常 URL から v1 に届くことを確認します。配分の反映を確認してから SINCE 以降を実行します。開始時刻で絞り、発生・受信時刻、URL、遅延、トレースを照合します。',
      command:
        'gcp run services describe "$SERVICE" --region="$REGION" --format=\'yaml(status.traffic)\'\nSINCE=$(date -u +%Y-%m-%dT%H:%M:%SZ)\nfor i in {1..10}; do call_lab "$URL/ok"; done\ngcp logging read "$BASE AND timestamp>=\\"$SINCE\\" AND (log_id(\\"run.googleapis.com/requests\\") OR ($EVENTS))" \\\n  --limit=30 --format=\'table(timestamp,receiveTimestamp,httpRequest.status,httpRequest.requestUrl,httpRequest.latency,trace,resource.labels.revision_name,jsonPayload.event)\' ',
      observe:
        '配分 v1=100%、通常 URL の本文 v1 と200、直近の要求記録を確認します。今回のカウンターにはタグ URL の検証で出た500も入ります。通常 URL の失敗率は、時刻と URL を照合し、通常 URL のリクエストログだけで版ごとに全件数と5xx件数を数えて求めます。遅延時は SINCE を変えず照会だけ再実行します。切り戻し前の要求のログが後から届いたかを調べるときは、別の照会で開始時刻を切り戻し前まで広げ、発生時刻と受信時刻を比べます。Metrics Explorer で logging.googleapis.com/user/ に変数 METRIC の値を続けた指標と run.googleapis.com/request_count をサービス・版・時間で絞り、後者を response_code_class 別に比べます。失敗がない時間は欠測の場合もあり、空のグラフだけでは復旧を確認できません。',
    },
    {
      title: '8. 記録を終えたら専用リソースを片付ける',
      scopeNote: 'GCP リソース削除 ＋ ローカル一時ディレクトリ削除',
      purpose:
        'ラボ専用のログベースメトリクス・Cloud Run サービス・Artifact Registry リポジトリ・IAM バインディング・専用 SA 2 つと、ローカルの一時ディレクトリ `$WORKDIR` を削除します（継続用の `week01-manual-api` は残します）。',
      command:
        '# [ローカル操作] 削除対象の名前を確認\nprintf \'%s\\n\' "$PROJECT" "$STAGE" "$METRIC" "$SERVICE" "$REPO" "$BUILDER_SA" "$RUNTIME_SA"\n\n# [GCP 操作] ラボ専用リソースを削除\ngcp storage rm --recursive "gs://$STAGE"\ngcp logging metrics delete "$METRIC"\ngcp run services delete "$SERVICE" --region="$REGION"\ngcp artifacts repositories delete "$REPO" --location="$REGION"\ngcp projects remove-iam-policy-binding "$PROJECT" \\\n  --member="serviceAccount:$BUILDER_SA" --role=roles/logging.logWriter\nfor SA in "$BUILDER_SA" "$RUNTIME_SA"; do\n  gcp iam service-accounts delete "$SA"\ndone\n\n# [ローカル操作] ローカルの一時作業ディレクトリを削除\ncase "$WORKDIR" in */w4.????????) rm -r -- "$WORKDIR" ;; esac\nunset ID_TOKEN',
      observe:
        '専用バケット、サービス、リポジトリ、指標、アカウントと IAM の付与を確認します。Soft Delete の保持期間中は削除済みデータにも料金がかかる場合があります。API の有効化や既に保存したログは残ります。',
    },
  ],
  voiceExplainPrompts: [
    '作ったイメージから配信中の版までを描き、誰がどこに書き込み、誰が何を読み取るかを説明してください。',
    '同じ失敗でログが二行出ても業務エラーを一件と数えるには、どの条件を使いますか。',
    '通常 URL の回復後に依頼42だけが未完了なら、何をたどりますか。今回実測した部分と、図だけで考えた部分を分けてください。',
  ],
  hiddenActorsTitle: '実機で踏みがちな「裏の登場人物」（第4週で絡む 4 主体）',
  hiddenActors: [
    {
      label: '① 専用ビルド用 SA（ユーザー管理 SA）',
      detail:
        'ビルド用 SA はステージング用バケットの読み取り、対象リポジトリへの書き込み、Cloud Logging へのログ出力を行います。実行時の本番データは不要です。',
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
        '外部宛てのシンクの設定で確認する書き込み主体です。実際の宛先に必要な権限を付けます。この演習ではシンクは作りません。',
    },
  ],
  hierarchyLevelsTitle: '設定を探す場所',
  hierarchyLevels: [
    {
      label:
        'Cloud Build：プロジェクト ＞ ロケーション（グローバル／リージョン）＞ トリガー ／ ビルド実行（Build ID）＞ ステップ（Step）',
      detail:
        'ビルド実行ごとにステップの結果を確認します。同じビルドの /workspace は共有されます。ラボではリージョンとログの出力先を明示します。',
    },
    {
      label: 'Cloud Logging の転送先と保存期間',
      detail:
        '`_Required`（Admin Activity 等）は 400 日保持・無料・除外不可。`_Default`（アプリ・リクエストログ等）は既定 30 日（1〜3650 日変更可）。シンクは作成後の新規ログから効く。',
    },
    {
      label: 'Cloud Monitoring の指標とアラート条件',
      detail:
        'メトリクスは「リソース種別（例：`cloud_run_revision`）× 指標名（例：`request_count`）× ラベル（例：`response_code_class`）」の組み合わせで集計される。',
    },
  ],
  milestoneNote: {
    title: '第1段階（1〜4 週）完了時マイルストーン：Anki 運用の判断',
    body: '実測とメモなしの説明を終えたら、カードで思い出せた判断と、図に戻る必要があった判断を比べます。継続・絞り込み・休止を決め、実測した範囲と一緒に記録してください。',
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
    shortTitle: '二つの権限と全体像',
    title: '同じ403でも、誰の権限を調べる？',
    tagline: 'ワーカーを呼ぶ権限は付けました。それでも規約を読めないとき、次に何を確かめる？',
    visualTypeLabel: '二つの権限と全体像',
    story: {
      episodeLabel: '第4週・0',
      hookTitle: '依頼42の処理が止まった',
      request:
        '受付は成功しましたが、回答が届きません。担当者から届いたのは「403で拒否された」という一言だけです。',
      goal: '誰がどこに送った要求なのかを確かめ、必要な権限だけを直します。',
      challenge: '新版の公開と同じ時刻に起きた障害です。変更前に、どこまで処理が進んだか確かめましょう。',
      nextBridge: {
        nextLessonId: 'w04-p1',
        nextLabel: 'Cloud Build と成果物',
        teaser: '「検査終了」の表示から、どこまで成功したと言える？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '一つの依頼の中に、二つの通信がある',
        body: '最初は Cloud Tasks から非公開のワーカーへ。次はワーカーから保存先へ。HTTP は要求と応答の組で、返された番号はその通信の結果です。下流から403が返っても、ワーカーが上流に500を返すことがあります。まず URL と発信者を特定します。',
      },
      {
        heading: '最初の通信で名乗るのは誰か',
        body: 'HTTP のヘッダーは、本文とは別に宛先や認証情報などを運びます。Authorization: Bearer の後ろには、身元を示す期限付きの文字列を載せます。Cloud Tasks には起動用 SA と OIDC ID トークンを指定します。トークンの宛先（aud）はこの例ではパスを除くサービス URL です。\nトークンを用意するのは Google 管理のサービスエージェントです。入口が照合するのは指定した起動用 SA の身元と、対象サービスを呼び出す権限です。開発者がその SA を設定できる権限（actAs）とも別です。',
      },
      {
        heading: 'アプリが次の通信を始めるとき',
        body: 'ADC は Google のライブラリが認証情報を探す仕組みです。明示した認証情報などがなければ、Cloud Run 上では実行用 SA の認証情報をメタデータサーバーから取得できます。ライブラリは短命の OAuth アクセストークンを使って Storage にアクセスします。取得できても、対象のファイルを読む権限がなければ拒否されます。',
      },
      {
        heading: 'この週で集める証拠',
        body: '作ったイメージの識別子、配信したリビジョン名、要求の時刻と結果を残します。Cloud Logging では個々の出来事、Cloud Monitoring では時間ごとの件数や遅さを見ます。アプリを作った時刻が近いというだけで新版を原因と決めず、新旧それぞれに届いた要求を比べます。',
      },
    ],
    examQuiz: {
      title: '誰の権限を直すべきか',
      scenario:
        'ワーカーが依頼番号を記録した後、Storage が実行用 SA に対して storage.objects.get を拒否したことを確認しました。対象のバケットは決まっています。',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '起動用 SA にサービスの Invoker を追加する。',
          correct: false,
          rationale: '依頼番号を処理できています。最初の入口を通れたため、次の通信を調べます。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: 'Google 管理の Tasks サービスエージェントにバケット閲覧権限を付ける。',
          correct: false,
          rationale: '配信の裏方は本文の読み手ではありません。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '実行用 SA に対象のオブジェクトを読む権限を付け、同じ経路で再確認する。',
          correct: true,
          rationale:
            '拒否を返した保存先と、拒否された主体が分かっています。対象を絞って読み取りを許可し、回答が保存されるまで確認します。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '誰の権限を直すべきか',
      answer:
        '拒否を返した保存先と、拒否された主体が分かっています。対象を絞って読み取りを許可し、回答が保存されるまで確認します。',
    },
    labPredictionPrompt:
      '自分の言葉で「自作 SA」「Google 管理サービスエージェント」「ADC」「OIDC」「OAuth」の関係を 3 行で書くとどうなるか？',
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
    shortTitle: 'Cloud Build と成果物',
    title: 'テストが通ったのに、新版がない',
    tagline: '「検査終了」の表示から、どこまで成功したと言える？',
    visualTypeLabel: 'Cloud Build と成果物',
    story: {
      episodeLabel: '第4週・1',
      hookTitle: '検査記録が次の工程に届かない',
      request:
        '社内マニュアルの検索アプリを更新します。検査の記録をファイルに残し、合格したものだけを配りたいと考えています。',
      goal: 'どの工程が失敗したかを特定し、前に配った版を残したままやり直します。',
      challenge: '手元では読めた検査記録が、クラウド上の次の工程では見つかりません。',
      nextBridge: {
        nextLessonId: 'w04-p2',
        nextLabel: 'Cloud Logging と転送先',
        teaser: '端末に表示していた文字は、Cloud Run で動かすとどこに残る？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '終了したプログラムは何を伝えるか',
        body: '端末が次の入力を待つ状態に戻ったら、直前の命令は終了しています。終了コードはその成否を親のプログラムに伝える数値です。通常は0が成功です。「失敗」と表示するだけで0を返すテストでは、後続が動いてしまいます。',
      },
      {
        heading: '別のコンテナに何を残すか',
        body: 'Cloud Build は cloudbuild.yaml に記した各ステップを別のコンテナで実行します。作業ディレクトリは、相対パスの起点になるフォルダです。既定の /workspace にはソースが展開され、同じビルドの後続ステップもファイルを読めます。各コンテナ内の /tmp や、実行中だけ設定した環境変数は自動で引き継がれません。別の共有ボリュームを明示した場合はその場所も使えます。\n図は通常の直列実行です。検査を先に置き、非ゼロで止めます。並列実行や失敗を許す設定を使うと、同じ順序の保証はありません。',
      },
      {
        heading: 'ソースを読む、作る、保存する',
        body: 'ラボでは手元のソースを専用バケットに一時保存します。ビルド用 SA はそこから読み、Python の構文を検査し、アプリと依存ライブラリをまとめたコンテナイメージを作ります。構文が正しくても、返品期限の計算が正しいとは限りません。公開前には期待する回答を確かめるテストも必要です。\n最後の images 指定で Artifact Registry へ保存します。検査前の取得失敗なら一時保存先の読み取り、最後の push で拒否されたらリポジトリへの書き込みを調べます。ビルドのログを Cloud Logging に送る構成では CLOUD_LOGGING_ONLY と roles/logging.logWriter を設定します。ユーザー所有のログバケットを使う構成なら、その宛先の権限を確認します。',
      },
      {
        heading: 'あとで同じものを配れるようにする',
        body: '依存ライブラリの版やベースイメージが変われば、同じソースから再度作っても内容が変わり得ます。完成品の内容から計算した識別子（ダイジェスト）を記録し、@sha256:… で指定してデプロイします。タグの付け替えで既存リビジョンの中身は変わりません。\nビルド中は依存先のコードも動きます。この段階で本番の規約を読む権限を渡すと、侵害された依存先にも読める範囲が広がります。実行用とビルド用の SA を分ける理由です。',
      },
    ],
    examQuiz: {
      title: '検査には成功したのに配れない',
      scenario:
        'ビルドログには検査成功、イメージ作成成功、最後にリポジトリへの uploadArtifacts 拒否が残りました。旧版は配信中です。',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '実行用 SA にリポジトリの読み取り権限を付ける。',
          correct: false,
          rationale: '失敗したのは起動前の書き込みです。実行用 SA はその処理をしていません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: 'ビルド用 SA と送信先リポジトリを確認し、必要な書き込みを許可する。',
          correct: true,
          rationale:
            'ソースは既に読めています。ビルド用 SA にそのリポジトリの roles/artifactregistry.writer があるかを調べ、再実行後に保存先のダイジェストまで確認します。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '旧版を停止してから同じ構成で再試行する。',
          correct: false,
          rationale: '書き込み権限は変わらず、正常な利用者にも影響します。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '検査には成功したのに配れない',
      answer:
        'ソースは既に読めています。ビルド用 SA にそのリポジトリの roles/artifactregistry.writer があるかを調べ、再実行後に保存先のダイジェストまで確認します。',
    },
    labPredictionPrompt:
      '専用ビルド SA を指定した Cloud Build で、ログ設定を省略した場合と `roles/artifactregistry.writer` を外した場合で、エラーの起きるタイミングはどう違うか？',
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
    title: '一件の失敗をどこまで追える？',
    tagline: '端末に表示していた文字は、Cloud Run で動かすとどこに残る？',
    visualTypeLabel: 'Cloud Logging と転送先',
    story: {
      episodeLabel: '第4週・2',
      hookTitle: '昨日の障害を調べ、明日から監視したい',
      request:
        '返品期限の検索が昨日から失敗しています。運用担当は原因を、分析担当は過去90日の傾向を知りたいそうです。',
      goal: '一件の調査に必要な記録を探し、集計できる期間を伝えます。',
      challenge:
        '明日から外部の監視システムにも送る予定です。今から設定すれば、過去の依頼も満たせるでしょうか。',
      nextBridge: {
        nextLessonId: 'w04-p3',
        nextLabel: 'Cloud Monitoring と分布',
        teaser: '20人中1人が2秒以上待ったとき、平均と p95 にはどう表れる？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '同じ要求を、二人が別々に記録する',
        body: '入口のサーバー（プロキシ）は、受け取った HTTP 要求をアプリに渡し、その応答を返します。Cloud Run のリクエストログ requests には URL、応答コード、所要時間などが残ります。何を探して失敗したかは、アプリ自身が書かなければ分かりません。\nプログラムが標準出力（stdout）や診断用の標準エラー出力（stderr）に書くと、Cloud Run がそれぞれ収集します。ファイルへの出力に変えただけでは同じログには流れません。どちらに書いたかと、HTTP が何番で終わったかは独立しています。',
      },
      {
        heading: '文字列を、検索できる項目に分ける',
        body: '平文の ERROR lookup failed は一続きの文字です。代わりに1行で {"severity":"ERROR","event":"manual_lookup_failed","message":"検索失敗"} と書くと、重要度は severity、出来事は jsonPayload.event として検索できます。失敗の種類を区別したければ、安定した名前を決めます。\n同じ要求に結び付けるには、X-Cloud-Trace-Context ヘッダーがある場合に先頭のトレースIDを取り出し、logging.googleapis.com/trace に projects/プロジェクトID/traces/トレースID を記録します。近い時刻だけで同一と決めず、リビジョン名も照合します。認証トークンや個人情報は残しません。',
      },
      {
        heading: '誰が設定を変えたかは監査ログで調べる',
        body: 'Admin Activity は設定変更、System Event は基盤による変更です。どちらも常時記録され、_Required に400日保存されます。Policy Denied はセキュリティポリシーによる拒否、Data Access はデータの読み書きなどを扱います。Cloud Storage の読み取りを監査したい場合、対象サービスの DATA_READ が当時有効だったか確認します。BigQuery などの例外を除き Data Access は既定で無効です。\n通常のアプリログの保存先 _Default は既定30日です。実際の保持設定と除外条件、ほかの保管先を調べ、記録されなかった期間と期限切れの期間を分けて伝えます。',
      },
      {
        heading: 'Log Router が受け取った時点で行き先が決まる',
        body: 'シンクは条件と転送先の組です。同じ新着が複数の条件に合えば、複数の宛先に届きます。_Default で正常なヘルスチェックを除外しても、別のシンクの判定は独立です。_Required の対象は除外できません。\n外部宛てのシンクでは、設定に表示される書き込み主体 writerIdentity に宛先の権限を付けます。設定反映後にテスト用の一件を送り、受け手でも確認します。既に通過した記録は新しいシンクに流れません。',
      },
    ],
    examQuiz: {
      title: '監査の依頼に今日から応える',
      scenario:
        '直近90日の検索記録を SQL で調べたい。分析対応のログバケットには90日分が残っています。今後は既存の BigQuery 売上表と毎日結合し、担当者は保存済みログを読む権限も持っています。',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '保存済みの90日分をバケットで分析し、今後の分は BigQuery へのシンクを設定する。',
          correct: true,
          rationale:
            '過去分は既存データに対する SQL で処理できます。継続分は書き込み権限を確認し、開始境界に漏れがないか照合します。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: 'BigQuery シンクを作り、90日分が届くのを待つ。',
          correct: false,
          rationale: '作成以前に通過した記録は流れません。宛先の種類を変えても同じです。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: 'ログの保持期間を今日から90日にして、過去分の転送を待つ。',
          correct: false,
          rationale: '保持期間は保存の長さです。転送を始める時点や、既存データの移動とは別です。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '監査の依頼に今日から応える',
      answer:
        '過去分は既存データに対する SQL で処理できます。継続分は書き込み権限を確認し、開始境界に漏れがないか照合します。',
    },
    labPredictionPrompt:
      'Cloud Run の `stdout` へ 1 行 JSON で `severity: "ERROR"` を出した場合と、平文 `print("ERROR: ...")` を出した場合で、Cloud Logging のフィルタ検索性はどう変わるか？',
    decisionCasesTitle: '運用担当にどう答えるか',
    decisionCases: [
      {
        situation: '過去90日を集計したい。残っているのは直近30日だけ。',
        choice: '30日分のみと明記して集計する。',
        whyAndTradeoff:
          '他に原本がなければ60日分は復元できません。存在しない期間をゼロ件と扱うと傾向を誤ります。',
      },
      {
        situation: '保存済みログを別環境に渡したい。',
        choice: 'ログバケットから Cloud Storage へ期間を指定してコピーする。',
        whyAndTradeoff: '保存済みの範囲を取り出せます。継続的な転送には別途シンクを設定します。',
      },
      {
        situation: 'これから5年間、管理者も削除できない形で監査記録を保管したい。',
        choice: '専用の Cloud Storage に転送し、保持ポリシーを検証してロックする。',
        whyAndTradeoff:
          '転送だけでは削除を防げません。ロック後は期間を短縮できないので、対象と起算点を事前に確かめます。',
      },
      {
        situation: '今後の異常を社外の監視システムに届けたい。',
        choice: 'Pub/Sub のトピックに転送し、購読側で受け取る。',
        whyAndTradeoff:
          '受信側の設定、遅延、再送時の重複処理も試します。保管用ファイルの到着を待つ用途とは違います。',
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
    shortTitle: 'Cloud Monitoring と分布',
    title: '遅い人は何人いるのか',
    tagline: '20人中1人が2秒以上待ったとき、平均と p95 にはどう表れる？',
    visualTypeLabel: 'Cloud Monitoring と分布',
    story: {
      episodeLabel: '第4週・3',
      hookTitle: '「遅い」という声とグラフのずれ',
      request: '検索に時間がかかるという問い合わせがありました。運用画面の代表値はいつもと変わりません。',
      goal: '何人をまとめた数字なのかを確認して、少数の失敗にも気づけるようにします。',
      challenge: '新版を使う人はまだ少数です。全員をまとめて見ていてよいでしょうか。',
      nextBridge: {
        nextLessonId: 'w04-p4',
        nextLabel: '切り戻しと復旧確認',
        teaser: '配分を戻したのに新版の失敗が見えます。利用者への影響が続いているか、どう確かめる？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '速い順に並べたときの境目',
        body: '20件なら95%は19件です。図では小さい方から数え、件数に割合を掛けて切り上げた順位の値を採ります。p50 なら10番目、p99 なら20番目です。実際の監視では値を区間ごとにまとめた分布から推定することもあり、この計算と一致するとは限りません。\n「全員が1秒以内」と決めたなら、p95 が1秒を下回っていても未達の人がいるかもしれません。1秒を超えた件数と全件数を直接比べます。',
      },
      {
        heading: '先に、何を一件と数えるか決める',
        body: '500〜599 の応答をまとめて 5xx と呼びます。同じ5分・同じリビジョン・同じ対象のリクエストで、5xx の件数を全件数で割ります。新旧を合算するなら分子同士、分母同士を足してから割ります。母数が0なら率は計算できません。\nCloud Run の request_count はリビジョンまで届いた要求を数えるため、到達前の拒否をすべて数えられるとは限りません。入口の障害には利用者側からの疎通確認も使います。',
      },
      {
        heading: '200でも答えを返せなかったら',
        body: 'アプリが代替の案内を返して HTTP 200 になれば、5xx のグラフでは検出できません。失敗のたびに特定の event を一度出し、その記録を数えるログベースメトリクスを作ります。作成前に受信した記録は集計されません。\nカウンターは条件に合ったログの行数です。一つの失敗で二行出せば二件になります。時間など数値のばらつきが欲しければ、数値を抽出する分布型を選びます。',
      },
      {
        heading: '通知する前に、線の本数と時間を決める',
        body: '時系列とは、同じ対象の数値を時刻順に並べたものです。リビジョンやエラー種別などラベルの組み合わせごとに別の系列ができます。値の種類の多さをカーディナリティと呼びます。毎回変わる依頼IDはログに残し、指標には少数の分類を使います。\nたとえば1分ごとの失敗件数が10件を超える状態が5分続いたら通知します。1分は集計幅、5分は継続を確認する時間です。欠測をゼロと決めず、疎通監視や欠測時の扱いも決めておきます。',
      },
    ],
    examQuiz: {
      title: '全体の率を計算する',
      scenario: '同じ時間内に旧版は80件中4件、新版は20件中4件が失敗。全体の失敗率と、追加調査すべき版は？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '全体は12.5%。新版を調べる。',
          correct: false,
          rationale: '5%と20%の単純平均は、二つの母数が違うため全体の率になりません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '全体は8%。件数が同じなので版に差はない。',
          correct: false,
          rationale: '同じ4件でも当たる確率が違います。どのリビジョンに届いたかを残す意味がここにあります。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '全体は8%。新版の20%を旧版の5%と比べ、要求内容やログを調べる。',
          correct: true,
          rationale:
            '8件を100件で割ります。差は調査の手掛かりです。標本が小さく、届く要求の種類も違いうるので、原因の確定には個別記録が要ります。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '全体の率を計算する',
      answer:
        '8件を100件で割ります。差は調査の手掛かりです。標本が小さく、届く要求の種類も違いうるので、原因の確定には個別記録が要ります。',
    },
    labPredictionPrompt:
      'Cloud Run のエラー監視で、`request_count`（システムメトリクス）と `w4_manual_error_count`（ログベースメトリクス）はそれぞれどんな異常を補い合うか？',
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
    title: '旧版100%のあとに届いた500',
    tagline: '配分を戻したのに新版の失敗が見えます。利用者への影響が続いているか、どう確かめる？',
    visualTypeLabel: '切り戻しと復旧確認',
    story: {
      episodeLabel: '第4週・4',
      hookTitle: '新版の失敗が止まらない',
      request: '検索アプリの新版を一部に配ったところ、失敗が増えました。旧版は同じ規約を正常に読み取れます。',
      goal: '影響を抑え、復旧したと言える証拠を集めます。',
      challenge: '通常 URL と、検証用に新版へ直接届くタグ URL が残っています。',
    },
    deepDiveParagraphs: [
      {
        heading: '公開前に戻り先を決める',
        body: '正常な旧リビジョン名、設定、データ形式を控えます。新しい書き込みを旧版が読めないなら、配分だけ戻すと被害が広がります。互換性を確かめ、必要なら書き込みを止める方法やデータ復旧を先に用意します。\n通常配信0%で新版にタグを付け、専用 URL で認証、代表的な検索、保存まで試します。失敗したら配信は増やしません。ラボに限り、誰も利用しない専用サービスで意図的に失敗を再現します。',
      },
      {
        heading: 'どこまで届いたかを確かめる',
        body: '403 なら宛先、呼び出し元、トークンと入口の記録を照合します。アプリが依頼を記録し、その直後に下流が PERMISSION_DENIED を返したら、実行用 SA と対象資源を確認します。アプリログが見えないだけでは、未到達、出力漏れ、除外、検索条件の違いを区別できません。\n429 ならアプリ自身の制限か、空きインスタンスを確保できなかったかを調べます。待ち時間、同時処理数、台数上限と実際の台数を照合します。500 なら版別の例外や下流の応答も見ます。旧版も同時に悪化していれば共有する依存先も疑います。',
      },
      {
        heading: '切り戻した瞬間に消えないもの',
        body: '新版だけで障害が再現し、旧版の安全を確認できたら、再ビルドせず通常 URL の配分を旧版へ戻します。設定の反映には時間がかかります。既に始まった処理、タグ URL、依頼42のように既にキューへ渡した仕事や保存済みのデータは残ります。\nログの受信時刻と発生時刻を比べます。反映後の新規アクセスか、以前の要求が完了したのか、タグ経由かをリクエスト URL・リビジョン・トレースと呼び出し側の記録から調べます。',
      },
      {
        heading: '復旧を宣言する前に',
        body: '変更後だけの時間帯で通常 URL に十分な要求が届いたかを確認し、旧版への実配信、5xx 率と遅延、利用者から見た回答内容を平常時と比較します。遅延して到着する記録も待ちます。数件の200だけでは、まれな失敗の解消まで分かりません。\n非同期の依頼なら受付で202を見た後、キューの滞留と再試行、回答の保存件数、使った規約の世代まで追います。問題の版に直接届く検証用タグは、不要になったら外します。',
      },
    ],
    examQuiz: {
      title: '旧版に戻しても回答が届かない',
      scenario:
        '通常 URL の新規アクセスは旧版に届き、すべて202です。それでも古い依頼の回答がありません。キューの最古の未処理時間は増え続けています。',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '通常 URL が成功したので復旧とする。',
          correct: false,
          rationale: '202は受付までの結果です。滞留が増えており、回答の完了を確かめられていません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '滞留中の番号を一件選び、配信結果、ワーカーの記録、使用した版と回答の保存を追う。',
          correct: true,
          rationale:
            '配信前の詰まり、入口の拒否、保存後の再試行を見分けられます。再投入する前に既存の結果も照合します。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: 'すべての依頼に新しい番号を付けて再投入する。',
          correct: false,
          rationale: '保存後に応答だけが失われた依頼まで、別の仕事として二重に処理される危険があります。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '旧版に戻しても回答が届かない',
      answer:
        '配信前の詰まり、入口の拒否、保存後の再試行を見分けられます。再投入する前に既存の結果も照合します。',
    },
    labPredictionPrompt:
      '切り戻しコマンドが成功した直後に確認すべき「復旧観測 3 点セット」を自分の言葉で挙げると何か？',
    labGuide: WEEK04_CORE_LAB_GUIDE,
  },
];
