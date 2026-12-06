import type { LabGuideData, LessonData } from '../types';

const WEEK03_CORE_LAB_GUIDE: LabGuideData = {
  title: '第3週ラボ：GCS の版管理・Firestore の参照先分離・Cloud Tasks の再試行と冪等性を実測する',
  sandboxSummary:
    'これまでと同じ個人サンドボックスで、第1〜2週の Cloud Run と IAM の知識を活かしてラボ専用のリソースを作ります。① ダミーファイルの世代管理と Firestore の参照先分離、② Cloud Tasks の再試行再現と二重処理防止（冪等性）の責任分界、③ Cloud Scheduler のタイムゾーン指定と認証付き起動を最小コマンドで実測します。',
  predictions: [
    {
      id: 'pred-1',
      question:
        '予測 1：バケットでオブジェクトバージョニングを有効化し、同じ名前 `snapshots/manual.json` を `v1` → `v2` へ上書きしたあと、Firestore の参照ポインタを `v1` の `generation` に向けたまま読み出すと、どの内容が返るか？また Soft Delete（既定 7 日）との違いは何か？',
      placeholder:
        '例：v1 は旧版（非現行バージョン）として残り、generation 指定で v1 の中身をそのまま読めるはず。Soft Delete は削除後の緊急復元用で、通常読み出しの版管理とは別…',
    },
    {
      id: 'pred-2',
      question:
        '予測 2：Cloud Tasks で依頼 ID から一意に決まる固定のタスク名を付けて投入した 1 件のタスクに対し、ワーカーが処理を終えた直後にタイムアウト（または `500`）を返した場合、Cloud Tasks は再試行するか？タスク名の重複チェックだけで二重処理を防げるか？',
      placeholder:
        '例：2xx が返らず再試行条件を満たせば、同じタスクがもう一度届くはず。タスク名チェックはキューへの二重登録を 409 ALREADY_EXISTS で防ぐ仕組みで、再配信時の二重処理はワーカー＋Firestore 側で防ぐ必要がある…',
    },
    {
      id: 'pred-3',
      question:
        '予測 3：Cloud Scheduler で `--time-zone` を省略して `0 2 * * *` を登録すると、日本時間の何時に実行されるか？また非公開の Cloud Run サービスと Cloud Run ジョブ起動 API では、認証トークンの指定がどう違うか？',
      placeholder:
        '例：既定は Etc/UTC なので日本時間 11:00 に実行される。Cloud Run サービスは OIDC トークン、Cloud Run ジョブ起動 API は OAuth アクセストークンを使うはず…',
    },
  ],
  handDrawTheme:
    '紙や iPad に「サービスごとの役割分担（同期受付 API ／ Cloud Tasks キュー［Google 管理］／ 非同期ワーカー ／ Cloud Scheduler ／ Cloud Storage バケット ／ Firestore）」と「各サービスの階層構造（Bucket＞Object＞Generation、Collection＞Document、Queue＞Task）」を 1 枚に描き、二重処理を防ぐ責任がどこにあるかを矢印と色分けで示して AI に添削してもらう。',
  handDrawChecklist: [
    'Cloud Storage（書き換えない大きなスナップショット本体）と Firestore（最新版の参照先・処理状態・リース）の役割が明確に分かれているか',
    '同期受付 API（すぐ `202` を返す窓口）と非同期ワーカー（Cloud Tasks から OIDC 付きで呼ばれる作業側）が別々に描けているか',
    'タスク名による重複チェック（キュー登録時の `409`）と、ワーカー側の冪等性（Firestore のリース・配信意図・完了証跡）の 2 段階が区別されているか',
    'Cloud Scheduler（定期起動・既定 UTC に注意）の宛先別トークン（サービス＝OIDC、ジョブ API＝OAuth）が描けているか',
  ],
  minimalCommands: [
    {
      title: '1. API 有効化とバケットの版管理・ライフサイクル設定（実機制約に注意）',
      purpose:
        '最初に個人サンドボックスのプロジェクトと請求先を確認し、ラボ専用のバケットを作ります。各手順は同じ Cloud Shell または Bash セッションで実行します。',
      command:
        "# 自分の個人サンドボックスのプロジェクト ID に置き換える\nPROJECT='YOUR-SANDBOX-PROJECT-ID'\ngcp() { gcloud --project=\"$PROJECT\" \"$@\"; }\ngcp projects describe \"$PROJECT\" --format='table(projectId,name)'\n# 表示されたプロジェクトと請求先を確認してから、次の行へ進む\n\nREGION=asia-northeast1\nSUFFIX=$(date -u +%Y%m%d%H%M%S)\nBUCKET=\"$PROJECT-w3-$SUFFIX\"\nDB=\"week03-$SUFFIX\"\nSERVICE=\"w3-worker-$SUFFIX\"\nQUEUE=\"w3-delivery-$SUFFIX\"\nSCHEDULE=\"w3-trigger-$SUFFIX\"\nWORKDIR=$(mktemp -d)\n\ngcp services enable storage.googleapis.com firestore.googleapis.com \\\n  cloudtasks.googleapis.com cloudscheduler.googleapis.com run.googleapis.com \\\n  cloudbuild.googleapis.com artifactregistry.googleapis.com iam.googleapis.com\n\ngcp storage buckets create \"gs://$BUCKET\" \\\n  --location=\"$REGION\" --uniform-bucket-level-access --public-access-prevention\ngcp storage buckets update \"gs://$BUCKET\" --versioning\ngcp storage buckets describe \"gs://$BUCKET\"\n\ncat > \"$WORKDIR/lifecycle.json\" <<'EOF'\n{\n  \"rule\": [{\n    \"action\": {\"type\": \"Delete\"},\n    \"condition\": {\"isLive\": false, \"numNewerVersions\": 3}\n  }]\n}\nEOF\ngcp storage buckets update \"gs://$BUCKET\" --lifecycle-file=\"$WORKDIR/lifecycle.json\"",
      observe:
        '新しいバケットでは版管理の設定と Soft Delete の保持期間をそれぞれ確認します。版管理を有効にしてからオブジェクトを上書き・削除するまでは 30 秒以上空けます。`numNewerVersions: 3` は現行版も含めて自分より新しい世代が 3 つ以上ある場合に一致し、削除は非同期で行われます。',
    },
    {
      title: '2. ダミーファイルを 2 世代作り、Firestore の参照先と分ける',
      purpose:
        '同じ名前で `v1`、`v2` を順に保存し、Firestore の `pointers/active_snapshot` ドキュメントに `v1` の URI と世代番号を記録します。バケット名や世代番号は前の手順から引き継ぎます。',
      command:
        "# 版管理を有効にしてから 30 秒以上経過したことを確認\nURI=\"gs://$BUCKET/snapshots/manual.json\"\nprintf '%s\\n' '{\"version\":\"v1\",\"body\":\"返品期限は14日\"}' > \"$WORKDIR/manual.json\"\ngcp storage cp \"$WORKDIR/manual.json\" \"$URI\"\nV1=$(gcp storage objects describe \"$URI\" --format='value(generation)')\nprintf '%s\\n' '{\"version\":\"v2\",\"body\":\"返品期限は30日\"}' > \"$WORKDIR/manual.json\"\ngcp storage cp \"$WORKDIR/manual.json\" \"$URI\"\ngcp storage ls --all-versions \"$URI\"\n\ngcp firestore databases create --database=\"$DB\" --location=\"$REGION\" --type=firestore-native\nDOCS=\"https://firestore.googleapis.com/v1/projects/$PROJECT/databases/$DB/documents\"\nPOINTER=\"$DOCS/pointers/active_snapshot\"\nfirestore() {\n  curl --fail --silent --show-error \\\n    -H \"Authorization: Bearer $(gcp auth print-access-token)\" \"$@\"\n}\nprintf '{\"fields\":{\"gcsUri\":{\"stringValue\":\"%s\"},\"generation\":{\"stringValue\":\"%s\"}}}\\n' \\\n  \"$URI\" \"$V1\" > \"$WORKDIR/pointer.json\"\nfirestore -X PATCH -H 'Content-Type: application/json' \\\n  --data-binary \"@$WORKDIR/pointer.json\" \"$POINTER\"\n\n# Firestore から参照先を取得し、世代指定あり／なしで結果を比較\nfirestore \"$POINTER\" > \"$WORKDIR/current.json\"\nPINNED_URI=$(python3 -c \\\n  'import json,sys; print(json.load(sys.stdin)[\"fields\"][\"gcsUri\"][\"stringValue\"])' \\\n  < \"$WORKDIR/current.json\")\nPINNED_GEN=$(python3 -c \\\n  'import json,sys; print(json.load(sys.stdin)[\"fields\"][\"generation\"][\"stringValue\"])' \\\n  < \"$WORKDIR/current.json\")\ngcp storage cat \"$PINNED_URI#$PINNED_GEN\"\ngcp storage cat \"$URI\"",
      observe:
        '名前だけで読むと `v2` の「返品期限は30日」、Firestore が指す世代を指定すると `v1` の「返品期限は14日」を読み取れます。この手順ではラボ専用のデータベースを作成し、`gcloud` で認証した自分の ID から Firestore へアクセスします。',
    },
    {
      title: '3. ワーカー用と起動用のサービスアカウントを準備する',
      purpose:
        'タスクやスケジューラの起動用 ID と、Firestore に書き込む実行時 ID を分けます。個人サンドボックスの管理権限を持つユーザーで実行します。',
      command:
        "RUNTIME=\"w3-runtime-$SUFFIX\"\nTASKS_CALLER=\"w3-tasks-$SUFFIX\"\nSCHEDULER_CALLER=\"w3-clock-$SUFFIX\"\nfor ID in \"$RUNTIME\" \"$TASKS_CALLER\" \"$SCHEDULER_CALLER\"; do\n  gcp iam service-accounts create \"$ID\"\ndone\nRUNTIME_SA=\"$RUNTIME@$PROJECT.iam.gserviceaccount.com\"\nTASKS_SA=\"$TASKS_CALLER@$PROJECT.iam.gserviceaccount.com\"\nSCHEDULER_SA=\"$SCHEDULER_CALLER@$PROJECT.iam.gserviceaccount.com\"\nOPERATOR=$(gcloud config get-value account)\nNUMBER=$(gcp projects describe \"$PROJECT\" --format='value(projectNumber)')\nTASKS_AGENT=\"service-$NUMBER@gcp-sa-cloudtasks.iam.gserviceaccount.com\"\n\nfor SA in \"$RUNTIME_SA\" \"$TASKS_SA\" \"$SCHEDULER_SA\"; do\n  gcp iam service-accounts add-iam-policy-binding \"$SA\" \\\n    --member=\"user:$OPERATOR\" --role=roles/iam.serviceAccountUser\ndone\ngcp iam service-accounts add-iam-policy-binding \"$TASKS_SA\" \\\n  --member=\"serviceAccount:$TASKS_AGENT\" --role=roles/iam.serviceAccountUser\ngcp projects add-iam-policy-binding \"$PROJECT\" \\\n  --member=\"serviceAccount:$RUNTIME_SA\" --role=roles/datastore.user",
      observe:
        '設定者には各サービスアカウントを割り当てる権限（`actAs`）が必要です。Cloud Tasks サービスエージェントには起動用 ID の Service Account User（`roles/iam.serviceAccountUser`）を付けます。`403` が出たら、API 有効化によってサービスエージェントが作成されたかと IAM の反映を確認します。',
    },
    {
      title: '4. 初回だけ完了記録の直後に 500 を返すワーカーを作る',
      purpose:
        'ラボ専用の認証付き Cloud Run サービスを作ります。Firestore に同じ依頼 ID でドキュメントを新規作成できるのは 1 回だけなので、この書き込みを完了記録として二重処理を防ぎます。',
      command:
        "mkdir -p \"$WORKDIR/worker\"\ncat > \"$WORKDIR/worker/requirements.txt\" <<'EOF'\nFlask\ngoogle-cloud-firestore\ngunicorn\nEOF\ncat > \"$WORKDIR/worker/Procfile\" <<'EOF'\nweb: gunicorn --bind :$PORT main:app\nEOF\ncat > \"$WORKDIR/worker/main.py\" <<'PY'\nimport os\nimport re\n\nfrom flask import Flask, request\nfrom google.api_core.exceptions import Conflict\nfrom google.cloud import firestore\n\napp = Flask(__name__)\ndb = firestore.Client(project=os.environ[\"LAB_PROJECT\"], database=os.environ[\"LAB_DB\"])\n\n\n@app.post(\"/worker/deliver\")\ndef deliver():\n    payload = request.get_json(silent=True)\n    request_id = payload.get(\"requestId\") if isinstance(payload, dict) else None\n    if not isinstance(request_id, str) or not re.fullmatch(r\"[A-Za-z0-9_-]{1,100}\", request_id):\n        return \"invalid requestId\", 400\n\n    receipt = db.collection(\"lab_receipts\").document(request_id)\n    try:\n        receipt.create({\"requestId\": request_id, \"finishedAt\": firestore.SERVER_TIMESTAMP})\n    except Conflict:\n        print(f\"{request_id} already_recorded 204\", flush=True)\n        return \"\", 204\n\n    # The durable write succeeded. Simulate failure before acknowledgement.\n    print(f\"{request_id} recorded_then_failed 500\", flush=True)\n    return \"simulated failure after recording\", 500\n\n\n@app.post(\"/internal/trigger\")\ndef trigger():\n    print(\"scheduler_trigger_received\", flush=True)\n    return \"\", 204\nPY\n\ngcp run deploy \"$SERVICE\" --source=\"$WORKDIR/worker\" --region=\"$REGION\" \\\n  --service-account=\"$RUNTIME_SA\" --no-allow-unauthenticated \\\n  --set-env-vars=\"LAB_DB=$DB,LAB_PROJECT=$PROJECT\"\nURL=$(gcp run services describe \"$SERVICE\" --region=\"$REGION\" --format='value(status.url)')\nfor SA in \"$TASKS_SA\" \"$SCHEDULER_SA\"; do\n  gcp run services add-iam-policy-binding \"$SERVICE\" --region=\"$REGION\" \\\n    --member=\"serviceAccount:$SA\" --role=roles/run.invoker\ndone",
      observe:
        'ソースデプロイ用のビルド ID には `roles/run.builder` が必要です。第2週で確認したビルド主体を使います。Cloud Run の実行時 ID には Firestore への書き込み権限、起動用 ID にはこのサービスの呼び出し権限（`roles/run.invoker`）を指定します。',
    },
    {
      title: '5. Cloud Tasks で再試行・二重登録・完了記録の数を比較する',
      purpose:
        'Cloud Run のサービス URL を OIDC の `audience` に指定します。初回の処理記録の直後に `500` を返し、再試行時は既存記録を確認して `204` を返します。',
      command:
        "gcp tasks queues create \"$QUEUE\" --location=\"$REGION\" \\\n  --max-dispatches-per-second=2 --max-concurrent-dispatches=2 \\\n  --max-attempts=3 --max-retry-duration=0s --min-backoff=5s --log-sampling-ratio=1\ngcp tasks queues describe \"$QUEUE\" --location=\"$REGION\"\n\nREQUEST_ID=\"req-$SUFFIX\"\nenqueue() {\n  gcp tasks create-http-task \"deliver-$REQUEST_ID\" \\\n    --queue=\"$QUEUE\" --location=\"$REGION\" --method=POST \\\n    --url=\"$URL/worker/deliver\" \\\n    --oidc-service-account-email=\"$TASKS_SA\" --oidc-token-audience=\"$URL\" \\\n    --header='Content-Type: application/json' \\\n    --body-content=\"{\\\"requestId\\\":\\\"$REQUEST_ID\\\"}\"\n}\nenqueue\nenqueue  # ALREADY_EXISTS は想定どおり\ngcp run services logs read \"$SERVICE\" --region=\"$REGION\" --limit=20\nfirestore \"$DOCS/lab_receipts/$REQUEST_ID\"",
      observe:
        '同じタスク名での 2 回目の登録は `ALREADY_EXISTS` になります。ワーカー側では同じ `requestId` に対して `recorded_then_failed 500` と `already_recorded 204` が順に出ることを確認します。`roles/run.invoker` 付与直後は IAM 反映まで約 1 分かかり入口で `403` が返ることがありますが、指数バックオフ再試行で通過する挙動も含めて観測できます。Cloud Logging の反映を待って読み直し、Firestore の完了記録が 1 件だけであることを確かめます。',
    },
    {
      title: '6. Cloud Scheduler の日本時間設定と認証を確かめる',
      purpose:
        '`Asia/Tokyo` と午前 2 時の cron 式を設定します。ここでの宛先はログを残すだけの Cloud Run サービスなので OIDC を使います。',
      command:
        "gcp scheduler jobs create http \"$SCHEDULE\" \\\n  --location=\"$REGION\" --schedule=\"0 2 * * *\" --time-zone=\"Asia/Tokyo\" \\\n  --uri=\"$URL/internal/trigger\" --http-method=POST \\\n  --oidc-service-account-email=\"$SCHEDULER_SA\" --oidc-token-audience=\"$URL\"\ngcp scheduler jobs describe \"$SCHEDULE\" --location=\"$REGION\" \\\n  --format='yaml(schedule,timeZone,scheduleTime,state)'\ngcp scheduler jobs run \"$SCHEDULE\" --location=\"$REGION\"\ngcp run services logs read \"$SERVICE\" --region=\"$REGION\" --limit=20\ngcp scheduler jobs pause \"$SCHEDULE\" --location=\"$REGION\"",
      observe:
        '`describe` の出力で `timeZone` と `scheduleTime` を確認します。作成直後に `run` を叩くと初期化前で未試行（`status.code: -1`）のままになることがあるため、数秒空けて実行し、`lastAttemptTime` と Cloud Run ログの `scheduler_trigger_received` を確認します。確認後は `pause` で停止します。',
    },
    {
      title: '7. ラボで作ったリソースを片付ける',
      purpose:
        '表示された名前を照合し、ラボ専用の定期起動・キュー・サービス・データベース・バケット・サービスアカウントの順に片付けます。',
      command:
        "# このラボで作った名前と同じか確認。削除時の確認プロンプトは残す\nprintf '%s\\n' \"$PROJECT\" \"$SCHEDULE\" \"$QUEUE\" \"$SERVICE\" \"$DB\" \"$BUCKET\"\ngcp scheduler jobs delete \"$SCHEDULE\" --location=\"$REGION\"\ngcp tasks queues delete \"$QUEUE\" --location=\"$REGION\"\ngcp run services delete \"$SERVICE\" --region=\"$REGION\"\ngcp firestore databases delete --database=\"$DB\"\ngcp storage rm --all-versions \"gs://$BUCKET/**\"\ngcp storage buckets delete \"gs://$BUCKET\"\ngcp projects remove-iam-policy-binding \"$PROJECT\" \\\n  --member=\"serviceAccount:$RUNTIME_SA\" --role=roles/datastore.user\nfor SA in \"$RUNTIME_SA\" \"$TASKS_SA\" \"$SCHEDULER_SA\"; do\n  gcp iam service-accounts delete \"$SA\"\ndone\n# 共有リポジトリは維持し、ラボサービス専用のイメージだけを特定する\ngcp artifacts docker images list \\\n  \"$REGION-docker.pkg.dev/$PROJECT/cloud-run-source-deploy/$SERVICE\" --include-tags",
      observe:
        'Soft Delete が有効な場合、削除したデータは保持期間中も保管料がかかることがあります。Artifact Registry では該当するサービスのイメージ名・タグ・ダイジェストを確認し、不要なイメージをダイジェスト指定で削除します。',
    },
  ],
  voiceExplainPrompts: [
    '「なぜ検索スナップショット本体を Cloud Storage に置き、最新版の参照先（ポインタ）だけを Firestore に分けるのか？手順を飛ばして参照先を先に書き換えると何が壊れるか？」をメモなしで 30 秒説明する。',
    '「Cloud Tasks で依頼 ID から一意に決まるタスク名を付けても二重処理が起き得る理由と、二重処理を防ぐ最終責任がどこにあるか（リース・配信意図・完了証跡）」を説明する。',
    '「Cloud Tasks と Pub/Sub の使い分け」「Cloud Scheduler のタイムゾーン既定値・OIDC vs OAuth の使い分け・前回ジョブが終わらないうちに次回時刻が来たときの挙動」を説明し、観測結果と片付け状況を `PROGRESS.md` に記録する。',
  ],
  hiddenActorsTitle: '実機で踏みがちな「裏の登場人物」（4 つの別主体）',
  hiddenActors: [
    {
      label: '① Cloud Tasks サービスエージェント',
      detail:
        '`service-PROJECT_NUMBER@gcp-sa-cloudtasks.iam.gserviceaccount.com`。キューがワーカーへ OIDC トークンを発行して送信するときに裏側で働く Google 管理の主体。',
    },
    {
      label: '② Cloud Scheduler サービスエージェント',
      detail:
        '`service-PROJECT_NUMBER@gcp-sa-cloudscheduler.iam.gserviceaccount.com`。予定時刻に指定 SA のトークンを発行する Google 管理の主体。',
    },
    {
      label: '③ タスク／スケジューラに紐づける起動用 SA（＋設定者の actAs）',
      detail:
        'キューやスケジューラ作成時に `--oidc-service-account-email`（または `--oauth-service-account-email`）へ指定する専用 SA。この SA に宛先 Cloud Run の `roles/run.invoker` が必要で、さらに設定する開発者・CI 側にはこの SA に対する `iam.serviceAccounts.actAs` が必要。',
    },
    {
      label: '④ 非同期ワーカーの実行時 SA（ランタイム ID）',
      detail:
        'Cloud Tasks からのリクエストを受け取ったワーカーコンテナが、Firestore のリースや完了証跡を読み書きし、Cloud Storage からスナップショットを読むときに名乗る ID。起動用 SA と分けるのが最小権限の基本。',
    },
  ],
  hierarchyLevelsTitle: '実機で整理すべき「4 サービスの階層構造（親と子）」',
  hierarchyLevels: [
    {
      label: 'Cloud Storage：バケット ＞ オブジェクト名 ＞ 世代（generation / metageneration）',
      detail:
        '既定のフラットな名前空間では、フォルダに見える `/` もオブジェクト名の一部（文字列）にすぎない。中身を書き換えると新しい `generation` が生まれ、メタデータ更新だけでは `metageneration` だけが増える。',
    },
    {
      label: 'Firestore：データベース ＞ コレクション ＞ ドキュメント（上限 1 MiB）＞ サブコレクション',
      detail:
        '必ずコレクションとドキュメントが交互に並ぶ。ロケーションは作成後に変更できず、モードを変更できるのも空のデータベースだけ。',
    },
    {
      label: 'Cloud Tasks：ロケーション ＞ キュー（流量・再試行設定）＞ タスク（個別依頼）',
      detail:
        '流量制御や再試行ポリシーはキュー層で決め、個別データと実行予定時刻（`scheduleTime`）はタスク層で持つ。',
    },
    {
      label: 'Cloud Scheduler：ロケーション ＞ スケジューラジョブ（cron・タイムゾーン・宛先）＞ 各時刻の試行（Attempt）',
      detail:
        '同じ Scheduler ジョブの送信試行は重ならないが、宛先が起動受付を返したあとに前回の Cloud Run ジョブがまだ動いていれば、次回起動した実行と重なることがある。',
    },
  ],
};

export const WEEK03_LESSONS: LessonData[] = [
  {
    id: 'w03-p0',
    week: 3,
    part: 0,
    domain: '全体マップ',
    shortTitle: '今週の全体マップ＆前提ワード',
    title: '第3週 全体マップ：版管理・状態設計・非同期処理と定期実行',
    tagline:
      '「大きな原本（Cloud Storage）」「参照先と状態（Firestore）」「非同期キューと冪等性（Cloud Tasks）」「定期起動（Cloud Scheduler）」の役割分担と階層構造を 1 枚で掴む',
    story: {
      episodeLabel: '第3週プロローグ',
      hookTitle: 'アプリ基盤の次は「壊れないデータ公開」と「二重実行しない非同期処理」',
      request:
        '第1〜2週で、社内製品マニュアル回答アプリ（`week01-manual-api`）は最小権限・キーレス認証・段階リリース・夜間ジョブ分離まで一通り本番水準に近づいた。ところが本格的な全社展開を前に、運用チームとセキュリティ担当から次の 4 つの課題が突きつけられる。① 毎晩作り直す検索スナップショットを上書き事故から守り、いつでも旧版に戻したい。② アプリが読む最新版の参照先（ポインタ）や処理の進行状態を安全に管理したい。③ 重い調査レポートの生成と外部通知を同期 API から切り離し、ネットワーク瞬断や再試行が起きても同じ通知を 2 回送らないようにしたい。④ 毎晩の索引更新を時刻ズレや権限ミスなく自動起動したい。',
      goal:
        '個別設定に入る前に、今週登場する 4 サービス（Cloud Storage・Firestore・Cloud Tasks・Cloud Scheduler）の「役割分担と管理主体の境界」と「リソースの階層構造（親と子）」、そして 8 つの前提ワードを 1 枚の地図に収める。',
      challenge:
        'ここからシステムは「1 回の同期 HTTP リクエストで完結する世界」から、「データ更新・非同期キュー・再試行・定時トリガーが並行して動く分散システムの世界」へ踏み出す。役割の境界と責任の所在が曖昧なまま組むと、読み込み途中のデータ不整合（新旧ファイルが混ざる事故）や、再試行による二重配信が本番で必ず起きる。',
      nextBridge: {
        nextLessonId: 'w03-p1',
        nextLabel: '第9話：Cloud Storage の版管理・ライフサイクル・不変スナップショットへ',
        teaser:
          '全体の地図と 8 つの前提ワードが揃いました。最初に現場で起きた事件は、ドキュメント運用担当が本番の検索索引ファイルをそのまま上書きしてしまい、全社検索が一斉に壊れた事故でした。',
      },
    },
    visualTypeLabel: '第3週 全体構成図（役割分担と階層構造）＋ 前提ワード 8 語',
    estimatedMinutes: 5,
    examQuiz: {
      title: '第3週ウォーミングアップ：4 つの責務をどのサービスへ割り当てる？',
      scenario:
        '社内マニュアル回答アプリで、① 50 MB の検索スナップショット本体を旧版保持つきで保管、② 現在公開中の版番号と処理ロック状態を管理、③ ユーザーからの重い調査依頼を流量制限つきで非同期ワーカーへ渡す、④ 毎晩日本時間 2 時に索引更新ジョブを起動する。最も適切な組み合わせはどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '① Firestore、② Cloud Storage、③ Cloud Scheduler、④ Cloud Tasks。',
          correct: false,
          rationale:
            '1 と 2、3 と 4 がすべて逆です。Firestore は 1 ドキュメント上限 1 MiB のため 50 MB のスナップショット本体は置けません。また定期起動は Cloud Scheduler、個別依頼の流量制限キューは Cloud Tasks の役割です。',
        },
        {
          id: 'B',
          label: 'B',
          text: '① Cloud Storage（版管理＋ライフサイクル）、② Firestore、③ Cloud Tasks（＋ワーカー側冪等性）、④ Cloud Scheduler（`Asia/Tokyo` 指定）。',
          correct: true,
          rationale:
            '正解。書き換えない大きなファイルは Cloud Storage、軽量な参照先と状態・排他制御は Firestore、個別の非同期処理と流量制御は Cloud Tasks、定時トリガーは Cloud Scheduler へ役割分担するのが Google Cloud の定石です。',
        },
        {
          id: 'C',
          label: 'C',
          text: 'すべてを Cloud Run のローカルメモリとコンテナ内ディスクだけで管理し、外部ストレージやキューは使わない。',
          correct: false,
          rationale:
            'Cloud Run のインスタンスは自動スケールや再起動で増減・消滅するため、コンテナ内ディスクに本番データや状態・キューを置くと再起動で消失し、複数台間で整合性も保てません。',
        },
      ],
      summary:
        '第3週は「書き換えない大きなファイル（Cloud Storage）」「軽量な参照先と状態（Firestore）」「個別の非同期配信と冪等性（Cloud Tasks＋ワーカー）」「定時起動（Cloud Scheduler）」の 4 つの役割を、境界ごとに整理して設計します。',
    },
    thinkingChart: [
      {
        label: '1. まずデータの「重さ」と「書き換え方」で保管先を分ける',
        detail:
          '数 MB〜GB の原本や検索スナップショット本体は Cloud Storage に書き換えないファイルとして置き、1 MiB 以下の最新版ポインタ・進行状態・排他リースだけを Firestore に置く。',
      },
      {
        label: '2. 次に「同期の窓口」と「非同期の作業側」を切り離す',
        detail:
          '時間がかかる処理や外部通知は同期 API で待たせず、Cloud Tasks へ預けてすぐ `202 Accepted` を返す。決まった時刻の定期起動は Cloud Scheduler に任せる。',
      },
      {
        label: '3. 最後に「同じ依頼が 2 回届く」前提で責任分界を引く',
        detail:
          'Cloud Tasks も Cloud Scheduler も **At-Least-Once（少なくとも 1 回）**。取りこぼしを防ぐのはキューとスケジューラの仕事、二重処理を防ぐのはワーカーと Firestore の仕事。',
      },
    ],
    decisionPrinciple:
      '書き換えない大きなファイルは Cloud Storage、軽量な状態と参照先は Firestore、個別の非同期処理は Cloud Tasks、定期起動は Cloud Scheduler に分担する。**二重処理を防ぐ最終責任はワーカーと状態 DB 側が持つ。**',
    deepDiveParagraphs: [
      {
        heading: '第1〜2週から第3週へ：何が一気に変わるのか？（時間軸と構成の広がり）',
        body:
          '第1週と第2週では、基本的に「クライアント → Cloud Run → Cloud Storage 読み取り」という 1 本の同期リクエストを中心に追いました。第3週からは、ここに「時間差で動く 2 つの経路」が加わります。\n1 つ目は**データの更新と公開**の経路です。毎晩 Cloud Scheduler が起動し、新しい検索スナップショットを Cloud Storage へ書き切り、検証に合格してから Firestore の最新版ポインタを切り替えます。2 つ目は**重い依頼の非同期処理**の経路です。同期受付 API が Cloud Tasks へ依頼書を預けてすぐ `202` を返し、裏側の非同期ワーカーが Firestore で重複を防ぎながら処理と外部配信をやり切ります。',
        callout:
          '同期の世界では「エラーならその場で失敗が返る」で済みましたが、非同期の世界では**処理は成功したのに応答だけ届かない（成否がわからないタイムアウト）**ことが起こり得るため、再試行と冪等性の設計が主役になります。',
      },
      {
        heading: '役割分担（管理主体）と階層構造（親と子）を最初に揃える',
        body:
          '構成図を描くときは、4 つの層の境界を意識します。① 同期受付 API（自分管理の Cloud Run）、② キューと定期起動（Google 管理の Cloud Tasks / Cloud Scheduler）、③ 非同期ワーカー（自分管理の Cloud Run）、④ 保管と状態管理（Google 管理の Cloud Storage / Firestore）です。\nさらに各サービスには親子関係（階層構造）があります。Cloud Storage は「バケット ＞ オブジェクト名 ＞ 世代（`generation`）」、Firestore は「データベース ＞ コレクション ＞ ドキュメント（上限 1 MiB）」、Cloud Tasks は「ロケーション ＞ キュー ＞ タスク」、Cloud Scheduler は「ロケーション ＞ ジョブ ＞ 試行」です。どの層にどの設定（流量制限なのか、個別データなのか、ライフサイクルなのか）が属するかを揃えると、エラーの切り分けや権限設計の見通しが良くなります。',
      },
    ],
    boundaryQa: [
      {
        question: '第2週で学んだ Cloud Run ジョブと、今週の Cloud Tasks / Cloud Scheduler はどうつながるの？',
        answer:
          '役割がきれいに噛み合います。Cloud Scheduler は「毎晩 2 時に起動する目覚まし時計」、Cloud Run ジョブは「起動されて 20 分間の夜間バッチをやり切って終わる作業班」、Cloud Tasks は「ユーザー操作のたびに発生する個別の非同期依頼を流量制限つきでワーカー（Cloud Run サービス）へ届ける進行係」です。',
        takeaway: '定期バッチは「Scheduler → Cloud Run ジョブ」、個別リクエストの非同期化は「受付サービス → Cloud Tasks → ワーカーサービス」が基本型。',
      },
      {
        question: '4 つ全部のサービスを最初から一気に作る場合、どの順番で構築すべき？',
        answer:
          '実務のインフラ整備では依存関係の根元から作ります。具体的には「① 必要な API の有効化 → ② サービスアカウント作成と最小権限付与 → ③ Cloud Storage バケットとライフサイクル設定 → ④ Firestore データベースと TTL 設定 → ⑤ Cloud Tasks キュー作成 → ⑥ 最後に Cloud Scheduler の定期起動」の順番です。',
        takeaway: '順番を逆にして Cloud Scheduler を先に作ると、受け皿のバケットやキューや権限が揃う前に失敗する起動を繰り返してしまう。',
      },
    ],
    miniQuiz: {
      prompt:
        'Cloud Tasks を使って非同期処理を組んだとき、「同じ依頼が 2 回実行されないようにする最終責任」は Cloud Tasks 側とワーカー＋Firestore 側のどちらにありますか？',
      answer:
        'ワーカー＋Firestore 側です。Cloud Tasks は少なくとも 1 回届ける（At-Least-Once）までが責任範囲であり、タイムアウト等による再配信時に二重処理を防ぐ責任は受け手アプリと状態 DB の冪等設計にあります。',
    },
    flipCondition:
      'もし「送信側が受け手を知らず、1 つのイベントを複数の別システムへ同時配信（ファンアウト）したい」場合は Cloud Tasks ではなく Pub/Sub を選びます。また大規模なリレーショナル結合や分析集計が必要になれば、第8〜9週の Cloud SQL / Spanner / BigQuery が登場します。',
    docLinks: [
      {
        label: 'Cloud Storage オブジェクトのバージョニング',
        url: 'https://docs.cloud.google.com/storage/docs/object-versioning',
      },
      {
        label: 'Cloud Firestore の概要',
        url: 'https://docs.cloud.google.com/firestore/native/docs/overview',
      },
      {
        label: 'Cloud Tasks の概要',
        url: 'https://docs.cloud.google.com/tasks/docs/dual-overview',
      },
      {
        label: 'Cloud Scheduler の概要',
        url: 'https://docs.cloud.google.com/scheduler/docs/overview',
      },
    ],
    ankiCardIds: ['pca-w03-001 〜 pca-w03-016（Part 1〜4 で全 16 枚）'],
    labPredictionPrompt: '第3週の 4 単元を通して、ダミーファイルの版管理と非同期再試行でどの挙動を自分の目で確かめたいか？',
    labGuide: WEEK03_CORE_LAB_GUIDE,
  },
  {
    id: 'w03-p1',
    week: 3,
    part: 1,
    domain: '版管理・保管',
    shortTitle: 'Cloud Storage の版管理とスナップショット',
    title: 'Cloud Storage の版管理・ライフサイクルと不変スナップショット',
    tagline:
      '「generation（世代）」「Soft Delete との違い」「ライフサイクル掃除」「検証してから公開するスナップショット設計」を仕組みと壊れ方から掴む',
    story: {
      episodeLabel: '第9話',
      hookTitle: '本番索引ファイルを直接上書きして全社検索が破損！戻そうにも旧版がない',
      request:
        'ドキュメント運用チームから「毎晩の索引バッチで生成した検索用ファイル群（本文データ・索引ファイル・目録 `manifest.json`）を Cloud Storage の `manual-docs` バケットへ保存し、昼間の検索 API に読ませたい。万が一データに不備があったら即座に前日のデータへ戻せるようにしてほしい」と依頼された。',
      goal:
        'Cloud Storage のオブジェクトバージョニングとライフサイクル管理を正しく組み合わせ、さらに複数ファイルが絡む検索スナップショットを「上書き事故・読み込み途中の不整合ゼロ」で安全に公開・切り戻しできる保管設計を確立する。',
      challenge:
        '初期試作では、毎晩同じパス `manual-docs/current/index.json` と `manual-docs/current/docs.jsonl` を直接上書きしていた。ところがテスト運用 3 日目、破損した索引ファイルが途中で書き込まれ、① 検索 API が「新しい本文＋古い索引」のチグハグな組合せを読んでエラー連発、② オブジェクトバージョニングが既定 OFF のままだったため前日の正常版へ API からすぐ切り戻せず大騒ぎになった。',
      nextBridge: {
        nextLessonId: 'w03-p2',
        nextLabel: '第10話：Firestore のデータ構造・参照ポインタ設計へ',
        teaser:
          '新しい保存先へスナップショットを書き切り、世代履歴も守れるようになった！すると次に「昼間の検索 API は毎回バケット全件をスキャンして最新スナップショットを探すの？どこに『今公開中の版はこれ』と書いておく？」という疑問が浮かび上がる。',
      },
    },
    visualTypeLabel: '版管理＆スナップショット切替シミュレータ ＋ Soft Delete 対比表',
    estimatedMinutes: 8,
    examQuiz: {
      title: '検索スナップショットの安全な保管・世代保持・コスト管理は？',
      scenario:
        '毎晩生成する検索用スナップショット（複数ファイル＋マニフェスト、合計 80 MB）を Cloud Storage で管理します。① 公開途中で不整合が起きないこと、② 異常時に直近 3 世代へすぐ戻せること、③ 古い旧版（非現行バージョン）で保管費が無限に膨らまないこと、を満たす設計はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: 'バケットは既定設定（Soft Delete 7 日のみ）のまま、毎晩 `current/index.json` を同じ名前で直接上書きする。',
          correct: false,
          rationale:
            'Soft Delete は削除・上書き後の緊急復元用であり、アプリから過去版をそのまま読み分ける仕組みではありません。また同じパスへの直接上書きは複数ファイル間の不整合を起こします。',
        },
        {
          id: 'B',
          label: 'B',
          text: 'オブジェクトバージョニングを有効化して世代保持しつつ、ライフサイクルで古い非現行版を自動削除する。公開時は版ごとの新しい保存先（`snapshots/r03/` 等）へ全ファイルとマニフェストを書き切り、検証後に参照ポインタを切り替える。',
          correct: true,
          rationale:
            '正解。版ごとの新しい保存先へ全ファイルとマニフェストを揃えてから検証・公開することで途中破損を防ぎ、版管理とライフサイクルを対にすることで履歴保持とコスト最適化を両立できます。',
        },
        {
          id: 'C',
          label: 'C',
          text: 'オブジェクトバージョニングを有効化し、将来の監査のためにライフサイクルルールは一切設定せず全世代を無期限に保管する。',
          correct: false,
          rationale:
            '非現行バージョンにも通常オブジェクトと同じストレージ料金が課金され続けるため、ライフサイクル設定を省くと保管費が際限なく膨らみます。',
        },
        {
          id: 'D',
          label: 'D',
          text: '80 MB のスナップショット全体を JSON に変換し、1 つの Firestore ドキュメントに丸ごと上書き保存する。',
          correct: false,
          rationale:
            'Firestore の 1 ドキュメント上限は 1 MiB のため、80 MB のデータは保存自体が失敗します。大きなファイル本体は Cloud Storage の役割です。',
        },
      ],
      summary:
        'Cloud Storage では「Object Versioning（既定 OFF）＋ライフサイクル（必須セット）」で世代とコストを守り、複数ファイルの安全な公開は「版ごとの新しい保存先＋マニフェスト＋検証後の参照先切替」で実現します。',
    },
    thinkingChart: [
      {
        label: '1. まず「バケット設定」と「公開パターン」を分けて考える',
        detail:
          '誤上書きや世代保持はバケットの Object Versioning＋ライフサイクルで守り、複数ファイル一括の整合性公開は版ごとの新しい保存先（`snapshots/r03/` 等）＋マニフェストで守る。',
      },
      {
        label: '2. 次に Soft Delete（緊急ゴミ箱）と Versioning（版管理）を切り分ける',
        detail:
          '新規バケットで既定 ON なのは Soft Delete（7 日間）。通常の API から過去版を `#<generation>` 指定で読む用途には Object Versioning の明示的な有効化が必要。',
      },
      {
        label: '3. 最後に「非現行版の課金」と「条件付き書き込み」を忘れない',
        detail:
          '非現行版にも通常料金がかかるため `numNewerVersions` や `daysSinceNoncurrentTime` のライフサイクルを必ず組み、同時上書き防止には `if-generation-match` を使う。',
      },
    ],
    decisionPrinciple:
      '大きな原本やスナップショットは Cloud Storage に「書き換えない版」として保管する。**版管理とライフサイクルをセットで設定し、検証に通ってから参照先だけを切り替える**ことで安全に公開する。',
    deepDiveParagraphs: [
      {
        heading: '時間軸で見るスナップショット保管と版管理の 6 フェーズ',
        body:
          'Cloud Storage の版管理と安全な公開を、起きる順番（時間軸）で 6 段階に整理します。\n① 事前準備：グローバル一意な名前（小文字英数字とハイフン 3〜63 文字）でバケットを作成し、Uniform bucket-level access（均一なバケットレベルアクセス）と Object Versioning を有効化し、同時にライフサイクルルールを設定する。\n② 新しい保存先への書き込み：版ごとの新しい領域（例：`snapshots/2026-12-01-r3/`）へデータ本体と、ファイル一覧・チェックサム・オブジェクト世代番号（`generation`）を記録したマニフェスト（`manifest.json`）を書き込む。\n③ 公開前検証：件数の抜け漏れ、チェックサム一致、サンプル検索の応答チェックをすべて通す。\n④ 公開切替：検証に合格したら、初めて参照先（Firestore のポインタ）を `r3` へ切り替える（この瞬間まで本番 API は無傷の `r2` を読み続ける）。\n⑤ 切り戻し：万が一 `r3` に問題が見つかっても、`r2` のファイル群や旧 `generation` はそのまま残っているため再生成なしで `r2` へ戻せる。\n⑥ 自動整理：ライフサイクル管理が条件（例：新しい版が 3 世代を超えた非現行版、または 30 日経過）を満たした古い世代をバックグラウンドで削除し、保管費を抑える。',
        callout:
          '**書き込む（フェーズ②）**・**検証する（フェーズ③）**・**公開する（フェーズ④）**を明確に時間分離することが、壊れたデータを本番へ出さない最大の防波堤です。',
      },
      {
        heading: '階層構造：バケット ＞ オブジェクト名 ＞ 世代（generation / metageneration）',
        body:
          'Cloud Storage の構造で最初に誤解しやすいのが「フォルダ」です。既定のフラットな名前空間を使う場合、コンソールでは `snapshots/r03/index.json` がフォルダ階層に見えますが、スラッシュ `/` もオブジェクト名の一部です（なお、階層型名前空間を有効にしたバケットでは実体のあるフォルダを持てます）。\n本当の階層構造は「バケット ＞ オブジェクト名 ＞ 世代（`generation`）」です。オブジェクトの中身が書き込まれるたびに 64 ビット整数の `generation` が割り当てられます。Object Versioning が有効なバケットで世代番号を指定せず同じオブジェクト名へ上書き・削除すると、それまでの現行版（`live`）は消えず非現行版（`noncurrent`）へ移ります（なお `generation` 番号は単調増加が保証されているわけではなく、一意な識別子として扱います）。\n一方、中身は変えずキャッシュ設定やカスタムラベルなど**メタデータだけ**を更新したときは `generation` は変わらず、1 始まりの `metageneration` だけが増えます。',
        callout:
          '第2週の Artifact Registry（タグは付箋、`@sha256:` は不変の指紋）と同じ構造です。Cloud Storage でもオブジェクト名だけだと中身が差し替わり得ますが、`オブジェクト名#<generation>` を固定すれば特定時点の中身を厳密に指せます。',
      },
      {
        heading: '既定値・上限・発動条件と、似た 2 語の対比（Soft Delete vs Object Versioning）',
        body:
          '試験でも実務でも最も混同しやすい 2 つの保護機能を、既定値と発動条件で対比します。\n・Soft Delete（論理削除）：新規バケットでは**既定で有効**（保持期間 7 日間、設定範囲 7〜90 日、0 日で無効化可）。削除や上書きで消えたオブジェクトを一時的に退避し、誤削除時に復元するための緊急ゴミ箱です。通常の読み取り API から過去版として読み分ける機能ではなく、退避期間中も保管費がかかります。\n・Object Versioning（オブジェクトバージョニング）：**既定は無効（OFF）**。`gcloud storage buckets update gs://BUCKET --versioning` で有効化すると、上書き・削除された現行版が非現行版として保持され、保管中の過去版を `gs://BUCKET/path#<generation>` で直接読み出せます。なお後からバージョニングを無効化しても、すでに作られた非現行版は自動で消えません。\n・条件付き書き込み（楽観的ロック）：2 つのプロセスが同じオブジェクトへ同時に書き込んで先に成功した書き込みを上書きしてしまうのを防ぐには、リクエストに `if-generation-match=0`（現行版が存在せず、非現行版だけ残っている場合も含めて新規作成のときだけ書き込み）や `if-generation-match=<N>`（現行が世代 `N` のときだけ更新、違えば `412 Precondition Failed` で拒否）を付けます。',
      },
      {
        heading: '順番を飛ばしたときの壊れ方：直接上書きと検証スキップの事故',
        body:
          '身近な業務にたとえると、スナップショット更新は「商品カタログの品名表・価格表・索引の 3 冊セット改訂」と同じです。営業中に現行ファイルへ 1 冊ずつ上書きすると、価格表だけ新版になった瞬間に問い合わせた社員が「旧版の品名＋新版の価格」を読んで誤案内してしまいます。\nまた、新しいファイルを書き込んだ直後にチェックサムや件数確認を飛ばしてすぐ公開すると、0 バイトの空ファイルや壊れた文字コードの索引をそのまま本番全ユーザーへ配ってしまいます。必ず「版ごとの新しい保存先へ全ファイル＋マニフェストを書き切る → 整合性・検索検証を通す → 最後に参照先を切り替える」という順番を守り、途中で失敗したら旧版には一切手を触れずに終了するのが鉄則です。',
      },
    ],
    boundaryQa: [
      {
        question: 'じゃあ新規バケットは Soft Delete（7 日間）が既定で ON だから、Object Versioning は有効にしなくていい？',
        answer:
          'いいえ、用途が違うため代わりになりません。Soft Delete は「うっかり削除してしまったオブジェクトを管理者がゴミ箱から救い出す緊急復旧用」であり、アプリやバッチが通常処理の中で過去世代を `#<generation>` 指定で読み出したり、複数世代の履歴を管理したりする用途には使えません。過去版を直接参照・切り戻ししたいなら Object Versioning（＋版ごとの新しい保存先による公開設計）を使います。',
        takeaway: '緊急の誤削除復旧は Soft Delete、履歴保持と過去版の直接参照は Object Versioning。',
      },
      {
        question: 'Object Versioning を有効にして、そのまま放置すると何が起きる？',
        answer:
          '同じオブジェクトを上書きするたびに非現行バージョンが積み上がり続け、しかも非現行バージョンにも現行オブジェクトと同じストレージ保管料金が課金され続けます。毎日 100 MB の索引を上書きして 1 年放置すると 36 GB 以上に膨らみます。必ず Object Lifecycle Management で「新しい版が 3 世代できたら削除（`numNewerVersions: 3`）」や「非現行から 30 日で削除（`daysSinceNoncurrentTime: 30`）」を対で設定します。',
        takeaway: 'Object Versioning を ON にするときは、ライフサイクルルールを必ず同じ手順でセット設定する。',
      },
      {
        question: '同じオブジェクトのメタデータ（Content-Type やカスタム属性）だけ更新した場合、新しい非現行バージョンは増える？',
        answer:
          '増えません。メタデータ更新ではオブジェクト本体（`generation`）は変わらず、`metageneration` の数字だけが 1 つ増えます。非現行バージョンが作られるのは、オブジェクト本体を上書きまたは世代指定なしで削除したときだけです。',
        takeaway: '中身が変われば `generation` が変わり、メタデータだけ変われば `metageneration` だけが増える。',
      },
    ],
    miniQuiz: {
      prompt:
        'オブジェクトバージョニングを有効にしたバケットで、2 つのワーカーが同時に同じ新規オブジェクトを作成しようとしています。後から書いた側が、先に書き込まれたデータを意図せず上書きしないようにする条件ヘッダ（前提条件）は何ですか？',
      answer:
        '`if-generation-match=0` です。「同じ名前の現行版が存在しないときだけ書き込みを許可する」という意味になり、2 番目の書き込みは `412 Precondition Failed` で安全に弾かれます。',
    },
    flipCondition:
      'もし法令・監査要件で「管理者の Owner 権限であっても、今後 5 年間は絶対にオブジェクトを削除・改ざんできないようにロックしたい（WORM 要件）」という条件が加わったら、Object Versioning や Soft Delete ではなく、バケットの保持ポリシー（Retention Policy のロック）や Object Retention Lock を採用します。',
    docLinks: [
      {
        label: 'Cloud Storage オブジェクトのバージョニング',
        url: 'https://docs.cloud.google.com/storage/docs/object-versioning',
      },
      {
        label: 'Soft Delete（論理削除）の概要',
        url: 'https://docs.cloud.google.com/storage/docs/soft-delete',
      },
      {
        label: 'オブジェクト ライフサイクル管理',
        url: 'https://docs.cloud.google.com/storage/docs/lifecycle',
      },
      {
        label: 'リクエストの前提条件（if-generation-match）',
        url: 'https://docs.cloud.google.com/storage/docs/request-preconditions',
      },
    ],
    ankiCardIds: ['pca-w03-001', 'pca-w03-002', 'pca-w03-003', 'pca-w03-004'],
    labPredictionPrompt:
      '同じオブジェクト名へ `v1` → `v2` を上書きしたあと、`v1` の `generation` 指定で読み出すと何が返り、ライフサイクルを設定しないと保管費はどうなるか？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：バケットのバージョニングを ON にして `manual.json` を `v1` → `v2` と 2 回コピーしたあと、`gcloud storage ls -a` を打つと何行表示されるか？',
          placeholder: '例：v1 と v2 の 2 つの generation 付き行が表示され、v1 の generation を指定して cat すると v1 の中身が読めるはず…',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：すでに存在するオブジェクトに対して `if-generation-match=0` を付けて再アップロードすると、上書き成功するか、エラーで止まるか？',
          placeholder: '例：すでに存在するため前提条件不一致（412 Precondition Failed）で拒否され、既存データが保護されるはず…',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：オブジェクトのメタデータ（例：`Cache-Control`）だけを更新したとき、`generation` と `metageneration` のどちらが増えるか？',
          placeholder: '例：中身は変わっていないので generation はそのまま、metageneration だけ 1 増えるはず…',
        },
      ],
    },
  },
  {
    id: 'w03-p2',
    week: 3,
    part: 2,
    domain: '状態・参照',
    shortTitle: 'Firestore のデータ設計と参照ポインタ',
    title: 'Firestore のデータ構造・参照ポインタ設計とトランザクション・TTL',
    tagline:
      '「大きなファイル本体は GCS、軽量な参照先と状態は Firestore」の役割分担と、1 MiB 上限・競合・トランザクション副作用禁止・TTL 非同期ラグを掴む',
    story: {
      episodeLabel: '第10話',
      hookTitle: '最新版はどれ？PDF 本文ごと Firestore に入れたら 1 MiB 制限と競合で詰まった',
      request:
        'Cloud Storage に版ごとのスナップショット（`snapshots/r01/`, `r02/`, `r03/`）を置けるようになった。次に開発チーム内で「昼間の検索 API はどうやって最新の公開スナップショットを知るか？」「ついでにマニュアル本文や検索結果の進行状態も全部 Firestore に入れて 1 つにまとめたら楽では？」という議論が持ち上がる。',
      goal:
        'Cloud Storage と Firestore の役割を明確に切り分け、Firestore には「公開中の最新版ポインタ（`gcsUri`・`generation`・チェックサム）」「非同期処理の進行状態と排他リース」「軽量な検索用メタデータ」だけを安全かつ原子的に（途中で壊れない形で）管理するデータ設計を完成させる。',
      challenge:
        '試作で ① 長文マニュアル本文をそのまま Firestore ドキュメントへ書こうとして 1 MiB 上限エラーで失敗、② 全リクエストのアクセス数を 1 つの集計ドキュメントへ同時加算して書き込み競合が多発、③ スナップショット書き込み前に Firestore の参照ポインタを先に更新してしまい検索 API が `404` を連発、④ TTL 設定直後に「期限切れのはずの古いリース用ドキュメント」がまだ読めてしまった――という 4 つの落とし穴にはまった。',
      nextBridge: {
        nextLessonId: 'w03-p3',
        nextLabel: '第11話：Cloud Tasks と非同期再試行・冪等性へ',
        teaser:
          'Cloud Storage のスナップショットと Firestore の参照ポインタ＆状態管理がきれいに分かれた！ところが今度は「複雑な問い合わせを裏で調査し、結果を依頼者へ外部通知する」非同期機能で、同じ通知が 2 通届く事件が発生する。',
      },
    },
    visualTypeLabel: 'GCS vs Firestore 役割分担図 ＋ ポインタ切替 3 パターン検証',
    estimatedMinutes: 8,
    examQuiz: {
      title: 'Cloud Storage と Firestore の役割分担と安全な公開手順は？',
      scenario:
        '検索用スナップショット（30 MB のデータ群＋マニフェスト）を毎晩更新し、複数の Cloud Run インスタンスから一貫して最新公開版を参照させたいです。最も適切な設計はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '30 MB のスナップショットを Base64 化して 1 つの Firestore ドキュメントに保存し、トランザクションで毎回上書きする。',
          correct: false,
          rationale:
            'Firestore の 1 ドキュメント上限は 1 MiB のため 30 MB は保存できません。大きなバイナリやファイル群は Cloud Storage に置きます。',
        },
        {
          id: 'B',
          label: 'B',
          text: '先に Firestore の最新版ポインタを `r03` へ書き換えてから、バックグラウンドで Cloud Storage の `snapshots/r03/` へファイルを順次アップロードする。',
          correct: false,
          rationale:
            '順番が逆です。GCS への全ファイル書き込みと検証が終わる前にポインタを切り替えると、参照側のアプリが `404 Not Found` エラーになったり未完成のファイルを読んでしまったりして障害になります。',
        },
        {
          id: 'C',
          label: 'C',
          text: 'Cloud Storage の新しい保存先（プレフィックス）へ全ファイルとマニフェストを書き切って検証し、合格後に Firestore の最新版ポインタ用ドキュメントを原子的に更新する。読み手も新版をすべて読み込み検証してからメモリ内の参照を差し替える。',
          correct: true,
          rationale:
            '正解。GCS に大きなファイル本体、Firestore に軽量な参照ポインタを分け、「書き込み → 検証 → ポインタ更新 → すべて読み込んで検証してから切り替え」の順を守ることで、公開途中や読み込み失敗時でも旧版を維持して無停止で運用できます。',
        },
        {
          id: 'D',
          label: 'D',
          text: 'Firestore のトランザクションのコールバック内で、ポインタ更新と同時に社内チャットへ「公開完了」の外部 HTTP 通知を送る。',
          correct: false,
          rationale:
            'Firestore トランザクションは他の更新と競合した際にコールバックを自動で再試行します。中に外部通知などの副作用を入れると、同じ通知が複数回送信される事故になります。',
        },
      ],
      summary:
        '大きなファイル本体は Cloud Storage、1 MiB 以下の参照ポインタ・処理状態・排他ロックは Firestore。「書き込み → 検証 → ポインタ切替」の順番と、トランザクション内に外部副作用を入れない原則が核心です。',
    },
    thinkingChart: [
      {
        label: '1. データの大きさと更新頻度で GCS と Firestore を分ける',
        detail:
          '1 ドキュメント上限 1 MiB の Firestore には参照ポインタ・処理状態・メタデータだけを入れ、大きなファイル本体は Cloud Storage に置く。',
      },
      {
        label: '2. コレクション／ドキュメントの階層と書き込み競合を避ける',
        detail:
          '単一ドキュメントへの同時書き込み集中（ホットスポット）を避け、複数条件クエリには複合インデックスを用意する。',
      },
      {
        label: '3. 公開順・トランザクション・TTL の厳密な仕様を守る',
        detail:
          'GCS 完了＆検証後にポインタを更新する。トランザクション内に外部呼び出しを書かない。TTL は非同期削除（通常 24 時間以内目安）なのでアプリ側でも時刻判定する。',
      },
    ],
    decisionPrinciple:
      'Firestore には 1 MiB 以下の**状態・参照ポインタ・排他ロック**だけを置き、大きなファイル本体は Cloud Storage、取り消せない外部通知などはトランザクションの外へ分離する。',
    deepDiveParagraphs: [
      {
        heading: '時間軸で見る Firestore 導入からポインタ公開・TTL 掃除までの 5 フェーズ',
        body:
          'Firestore を使った状態管理とポインタ切替を時間軸で追います。\n① 事前準備（作成後に変更不可な選択）：データベース（既定名 `(default)`、用途に応じて複数 DB も作成可）を Native mode とロケーション（例：`asia-northeast1`）を選んで作成する。**ロケーションは後から変更できない**ため、Cloud Run や Cloud Storage と揃えて慎重に決める。\n② スキーマとインデックス設計：コレクション ＞ ドキュメント ＞ サブコレクション の交互階層を決め、単一フィールド以外の複数条件クエリ（例：`status == active` かつ `updatedAt desc`）には複合インデックスを定義する。\n③ 検証後の原子的ポインタ更新：Cloud Storage へのスナップショット書き込みと整合性検証が終わったら、Firestore の `pointers/active_snapshot` ドキュメントへ `gcsPrefix`・`manifestGeneration`・`checksum`・`publishedAt` を原子的に書き込む。\n④ 読み手側の安全な入れ替え：検索 API（Cloud Run）は Firestore のポインタを読んで新しいスナップショットを丸ごと読み込み、整合性を確認できたあとにメモリ内の参照を切り替える。もし読み込み途中で失敗したら、メモリ内の旧スナップショットをそのまま使い続ける。\n⑤ TTL による非同期クリーンアップ：期限切れの処理履歴や古い一時記録は、TTL ポリシーで指定した日時フィールドに基づきバックグラウンドで自動削除する。',
        callout:
          '「Firestore のポインタが更新された瞬間」と「検索 API が新スナップショットを安全に読み込み終える瞬間」を分けて考えると、読み込み失敗時に旧版を守り抜く設計が自然と導けます。',
      },
      {
        heading: '階層構造（交互の並び）と役割分担（Cloud Storage vs Firestore）',
        body:
          'Firestore の階層構造は、必ず「データベース ＞ コレクション ＞ ドキュメント ＞ サブコレクション ＞ ドキュメント…」と、コレクション（棚）とドキュメント（1 枚のカルテ）が交互に並ぶルールです。ドキュメントの中に直接別ドキュメントを置くことはできません。\nまた役割分担として、Cloud Storage と Firestore は性質がまったく違う相棒です。Cloud Storage は数 MB〜TB 級の書き換えないファイル・バイナリ・スナップショット本体を安く保存する倉庫。一方 Firestore は 1 ドキュメント最大 1 MiB の JSON に似た軽量な構造化データを、ドキュメント単位で原子的に読み書き・クエリ・トランザクション制御する状態台帳です。両者を混ぜず**本体は GCS、地図と状態は Firestore**に分けることで、速度・コスト・整合性のすべてが安定します。',
      },
      {
        heading: '既定値・上限・発動条件と、似た 2 語の対比',
        body:
          '実務で事故を防ぐために、Firestore の具体的な上限と仕様を押さえます。\n・**1 ドキュメント最大サイズ：1 MiB**（1,048,576 バイト）。大きな配列や長文を 1 ドキュメントへ詰め込み続けると上限超過で書き込みが全失敗するため、増え続ける明細はサブコレクションへ逃がすか本体を GCS へ置きます。\n・**同一ドキュメントへの書き込み競合**：同じ 1 ドキュメントへ複数インスタンスから同時に高頻度で書き込み続けると競合（contention）やレイテンシ悪化が起きます（実際の処理限界は競合の度合いや更新するインデックス数に依存します）。全リクエスト共通のアクセスカウンタを 1 ドキュメントに書くのではなく、分散カウンタやログ集計へ逃がします。\n・**トランザクションとバッチ書き込み**：バッチ書き込みは読み取り結果に依存しない複数の書き込みをまとめて適用します（API リクエストサイズ上限は 10 MiB）。トランザクション（読み取り＋条件付き書き込み）は最長 270 秒、アイドル状態では 60 秒で期限切れになります。SDK が競合時にコールバックを再試行することがあるため、内部に外部 HTTP 送信や課金など「やり直せない外部処理（副作用）」を書いてはいけません。\n・**TTL（Time-to-Live）の発動条件**：コレクショングループに TTL ポリシーを設定すると、対象の日時フィールドが期限を過ぎたドキュメントをバックグラウンドで自動削除しますが、削除は非同期（通常 24 時間以内目安）であり、期限直後もクエリで見え続けます。さらに親ドキュメントが TTL で消えても、配下のサブコレクションは自動削除されない点にも注意が必要です。\n・**似た 2 語の対比（Native mode vs Datastore mode）**：新規のアプリ・状態管理・リアルタイム同期には Native mode を使います。Datastore mode は既存の旧 App Engine Datastore API との互換性が必要な場合に選びます。',
      },
      {
        heading: '順番を飛ばしたときの壊れ方：ポインタ先行更新とトランザクション内副作用',
        body:
          '1 つ目の壊れ方は「順番の逆転」です。新しい店舗（GCS の `snapshots/r03/`）の内装工事が終わる前に、駅前看板の地図（Firestore の `active_snapshot`）だけ新住所へ書き換えてしまうと、お客さん（検索 API）は工事現場に案内されてしまい、`404 Not Found` エラーや未完成のマニフェストを読み込む事故になります。必ず「GCS 全ファイル書込 → 検証合格 → Firestore ポインタ更新」の順を守ります。\n2 つ目の壊れ方は「トランザクション内での外部送信」です。銀行窓口で残高確認と引き落としをやり直すたびに、裏で同時に「振込完了 SMS」を送るコードが混ざっていると、競合リトライが 3 回走っただけで SMS が 3 通届いてしまいます。取り消せない外部処理は必ずトランザクションの外へ出します。',
      },
    ],
    boundaryQa: [
      {
        question: 'じゃあ今はマニュアル本文が 700 KB だから 1 MiB 未満だし、Firestore に直接入れてもいい？',
        answer:
          '将来の改訂や文字コード増加で 1 MiB を超えた瞬間に保存処理が丸ごとエラーで止まります。また 700 KB のドキュメントを一覧や状態確認のたびに読むと転送量とレイテンシも膨らみます。本文や索引本体は最初から Cloud Storage に置き、Firestore にはタイトル・要約・バージョン・GCS パス・`generation`・チェックサムだけを持つのが安全です。',
        takeaway: '「今は 1 MiB 未満」でも伸びる本文・バイナリは GCS へ逃がし、Firestore は軽量なメタデータと状態に徹する。',
      },
      {
        question: 'TTL を「10 分後に期限切れ」へ設定したリース用ドキュメントは、10 分 1 秒後には必ず消えている？',
        answer:
          'いいえ、その時点で削除済みとは限りません。Firestore の TTL はバックグラウンドの非同期処理で、期限から通常 24 時間以内に削除します。実際に削除されるまで、期限切れのドキュメントも読み取りやクエリの結果に現れます。したがって「期限切れリースを無効とみなす」業務判定は、必ずアプリやクエリ側で `expiresAt > now` を比較して行います。さらに親ドキュメントが TTL で削除されてもサブコレクションは残る点にも注意します。',
        takeaway: 'TTL はストレージ掃除の仕組み。厳密な有効期限チェックは必ずアプリ側の時刻比較で行う。',
      },
      {
        question: 'ポインタ用ドキュメントが新しいスナップショットへ切り替わった直後、検索 API 側で GCS からの読み込みに失敗したらどうする？',
        answer:
          '読み込む前に今使っているメモリ内の旧スナップショットを消してはいけません。新しいスナップショットを別領域へ丸ごと読み込み、チェックサムや件数検証がすべて通ってから初めてメモリ内の参照を差し替えます。読み込みに失敗したときはエラーをログ・アラートへ出しつつ、直前の正常な旧スナップショットを使い続けてサービス無停止を守ります。',
        takeaway: '「すべて読み込んで検証してから参照を差し替える（失敗時は旧版を維持）」が読み手側の鉄則。',
      },
    ],
    miniQuiz: {
      prompt: 'Firestore のトランザクションのコールバック関数の中で、外部のメール送信 API を直接呼び出してはいけない理由は何ですか？',
      answer:
        '他の同時書き込みと競合したとき、Firestore のクライアント／サーバー SDK がトランザクションのコールバック関数を自動的に複数回再試行するため、メールが重複送信されてしまうからです。',
    },
    flipCondition:
      'もし複雑な SQL の JOIN、厳密な多表リレーショナル整合性、あるいはグローバル規模の強い分散 SQL トランザクションが必要になったら、ドキュメント DB の Firestore ではなく第8週で学ぶ Cloud SQL や Cloud Spanner を選びます。',
    docLinks: [
      {
        label: 'Cloud Firestore のデータモデル',
        url: 'https://docs.cloud.google.com/firestore/native/docs/data-model',
      },
      {
        label: 'Firestore の使用上限とクォータ',
        url: 'https://docs.cloud.google.com/firestore/quotas',
      },
      {
        label: 'トランザクションとバッチ書き込み',
        url: 'https://docs.cloud.google.com/firestore/native/docs/manage-data/transactions',
      },
      {
        label: 'TTL（Time-to-Live）ポリシーによるデータ削除',
        url: 'https://docs.cloud.google.com/firestore/native/docs/ttl',
      },
      {
        label: 'Firestore のベストプラクティス',
        url: 'https://docs.cloud.google.com/firestore/native/docs/best-practices',
      },
    ],
    ankiCardIds: ['pca-w03-005', 'pca-w03-006', 'pca-w03-007', 'pca-w03-008'],
    labPredictionPrompt:
      'Cloud Storage の新世代を書き込む前に Firestore の参照ポインタを更新すると何が起きるか？また TTL 期限切れ直後のドキュメントはクエリで見えるか？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：Firestore データベースを `asia-northeast1`（Native mode）で作ったあと、別リージョンへ移動したくなったら設定変更だけで移せるか？',
          placeholder:
            '例：データベースのロケーションは作成後に変更できないため、最初に Cloud Run や GCS と同じリージョンを慎重に選ぶ必要がある…',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：Firestore のドキュメントに `expiresAt` を現在時刻の 1 分後に設定して TTL を有効にした場合、1 分 10 秒後に `get()` するとどうなるか？',
          placeholder:
            '例：TTL 削除は非同期（通常 24 時間以内目安）なので、1 分 10 秒後でもまだ読み取れてしまうはず。アプリ側で expiresAt > now を判定する必要がある…',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：GCS 側のスナップショットファイルが揃う前に Firestore の最新版ポインタを書き換えた場合、並行稼働中の検索 API には何が起きるか？',
          placeholder: '例：存在しないパスや未完成ファイルを読みに行って 404 やチェックサム不一致エラーが起きるはず…',
        },
      ],
    },
  },
  {
    id: 'w03-p3',
    week: 3,
    part: 3,
    domain: '非同期・冪等性',
    shortTitle: 'Cloud Tasks と非同期再試行・冪等性',
    title: 'Cloud Tasks による非同期キュー・流量制御と二重処理防止（冪等性）',
    tagline:
      '「同期 API ｜ キュー ｜ 非同期ワーカー ｜ 状態 DB」の役割境界を引き、At-Least-Once 再試行で二重処理を防ぐ最終責任の所在を掴む',
    story: {
      episodeLabel: '第11話',
      hookTitle: '応答が消えた瞬間に再試行が走り、同じレポート通知が 2 通届いた！',
      request:
        '社内マニュアル回答アプリに「複雑な問い合わせを裏側で 30 秒かけて調査し、結果レポートを依頼者のチャットへ通知し、集計台帳にも記録する」新機能を追加することになった。同期 API のまま 30 秒待たせるとブラウザがタイムアウトし、アクセス集中時には外部通知 API のレート制限にも引っかかるため、Cloud Tasks を使った非同期構成へ切り替える方針が決まった。',
      goal:
        '同期受付 API（すぐ `202 Accepted` を返す窓口）と非同期ワーカー（流量制御つきで処理する作業側）を Cloud Tasks で綺麗に分離し、ネットワーク瞬断や成否がわからないタイムアウトで再試行が起きても「同じ通知や台帳登録を絶対に 2 回行わない（冪等性）」設計を完成させる。',
      challenge:
        '最初は「依頼 ID から一意に決まるタスク名を付けたから重複しないはず」と安心していた。ところがテスト中に、ワーカーが外部通知を送り終えた直後に応答がタイムアウトする事象が発生。Cloud Tasks は `2xx` を受け取れなかったため同じタスクを自動で再配信し、ワーカーがそのままもう一度送信して同じ依頼者へレポートが 2 通届いてしまった。',
      nextBridge: {
        nextLessonId: 'w03-p4',
        nextLabel: '第12話：Cloud Scheduler の定期起動と 4 サービス連携へ',
        teaser:
          'Cloud Tasks の流量制御と、Firestore のリース・配信意図・完了証跡による冪等設計が完成した！残る仕上げは、毎晩の検索スナップショット生成や定期処理を「時刻ズレなし・認証ミスなし・重複事故なし」で自動起動する Cloud Scheduler だ。',
      },
    },
    visualTypeLabel: '役割分担図（同期 API／キュー／ワーカー／Firestore）＋ 再試行 3 シナリオ比較',
    estimatedMinutes: 9,
    examQuiz: {
      title: 'Cloud Tasks の再試行で外部通知の二重配信を防ぐ正しい設計は？',
      scenario:
        'ユーザー依頼を受け付ける Cloud Run サービスが、依頼 ID から一意に決まる固定のタスク名（例：`deliver-req-0042`）で Cloud Tasks へタスクを登録し、非同期ワーカー（Cloud Run）が外部通知 API へレポートを送信します。ワーカーが通知送信に成功した直後にタイムアウトした場合でも二重通知を防ぐ設計として最も適切なものはどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '固定のタスク名を指定していれば Cloud Tasks 側が二重実行を 100% 防いでくれるため、ワーカー側の対策は不要である。',
          correct: false,
          rationale:
            'タスク名による重複チェックが防ぐのは「キューへの二重登録（`409 ALREADY_EXISTS`）」だけです。すでに登録された 1 件のタスクが応答消失で再配信されたときの二重実行までは防げません。',
        },
        {
          id: 'B',
          label: 'B',
          text: 'Cloud Tasks のキューで `max-attempts=1` に設定し、失敗しても一切再試行しないようにする。',
          correct: false,
          rationale:
            '`max-attempts=1`（再試行なし）にすると、一時的なネットワーク瞬断やワーカー起動エラーで依頼そのものが取りこぼされ、処理完了を保証できなくなります。',
        },
        {
          id: 'C',
          label: 'C',
          text: 'ワーカー側で Firestore の処理リースを原子的に確保し、外部送信前に配信意図（intent）、送信後に完了証跡（receipt）を記録する。再試行時は完了証跡や外部側の送信履歴を確認し、配信済みなら再送せず `200 OK` を返す。',
          correct: true,
          rationale:
            '正解。Cloud Tasks は At-Least-Once 配信までが責任範囲であり、二重処理を防ぐ最終責任はワーカーと状態 DB の冪等設計にあります。配信意図・完了証跡と外部履歴の確認を組み合わせることで、成否がわからないタイムアウト後の再試行でも二重送信を防げます。',
        },
        {
          id: 'D',
          label: 'D',
          text: '非同期キューをやめ、ユーザーからの同期 HTTP リクエストの中で 30 秒かけて調査と外部通知を完了させる。',
          correct: false,
          rationale:
            '同期処理に戻すとクライアントのタイムアウト、スレッド占有、下流外部 API のレート制限超過を招き、さらにユーザー自身が再送信ボタンを押した際の重複問題も解決しません。',
        },
      ],
      summary:
        'Cloud Tasks の固定タスク名は「キューへの二重登録」を防ぐ第 1 防衛線。再配信による二重実行を防ぐ最終責任は、ワーカーと Firestore の冪等設計（リース・配信意図・完了証跡）にあります。',
    },
    thinkingChart: [
      {
        label: '1. 役割を「同期受付」「キュー」「非同期ワーカー」「状態 DB」に分ける',
        detail:
          '受付 API は固定のタスク名でキューへ預けてすぐ `202` を返す。流量制御と再試行スケジュールは Cloud Tasks に任せ、実処理はワーカーへ分離する。',
      },
      {
        label: '2. 「キューへの二重登録」と「ワーカーへの再配信」を分けて考える',
        detail:
          'タスク名による重複チェック（`409 ALREADY_EXISTS`）が防ぐのはキューへの二重登録だけ。応答消失による再配信は防げないため、ワーカー側で冪等キー＋Firestore 状態管理を必ず組む。',
      },
      {
        label: '3. 2xx 以外はすべて再試行＆外部通知の前後を配信意図・完了証跡で挟む',
        detail:
          'Cloud Tasks は `4xx` でも再試行し続ける。外部通知の前後に配信意図（intent）と完了証跡（receipt）を分け、高コストな前段処理の結果も再利用できるよう保存する。',
      },
    ],
    decisionPrinciple:
      'Cloud Tasks は**少なくとも 1 回届ける（At-Least-Once）**までが責任範囲。**二重処理を防ぐ最終責任はワーカーと状態 DB の冪等設計にある。**',
    deepDiveParagraphs: [
      {
        heading: '時間軸で見る非同期リクエストと再試行・復旧の 6 フェーズ',
        body:
          '同期処理と非同期処理が混ざると原因追及が難しくなるため、6 フェーズの時間軸で整理します。\n① 事前準備：Cloud Tasks キューを Cloud Run と同じリージョンへ作成し、下流が耐えられる流量（`maxDispatchesPerSecond`・`maxConcurrentDispatches`）と再試行方針（`maxAttempts`・指数バックオフ）を設定。起動用 SA にワーカーの `roles/run.invoker` を付与する。\n② 同期受付（キュー登録を確認してから応答）：ユーザーが依頼すると、受付 API は依頼 ID から一意に決まるタスク名（例：`deliver-req-0042`）を組み立てて Cloud Tasks へ登録し、登録できたことを確認してからユーザーへ `202 Accepted` を返す。同じ依頼の再送で同名のタスクがすでにある場合は `409 ALREADY_EXISTS` を受け、依頼 ID と処理状態を確かめてから応答する。\n③ キュー配信：Cloud Tasks が流量上限を守りながら、指定した起動用 SA の OIDC トークン（`audience` はワーカーのベース URL）を付けてワーカーの HTTP エンドポイントへ POST する。\n④ ワーカー実行と状態遷移：ワーカーはまず Firestore で排他リース（Lease）を原子的に取得して同時実行を防ぐ。重い調査処理の結果を保存し、外部通知の直前に送信予定の記録（配信意図 / Delivery Intent）を書き換えない形で残し、外部送信後に完了証跡（Receipt）を記録してから `200 OK` を返す。\n⑤ 成否がわからないタイムアウトと指数バックオフ再試行：もし外部送信後にネットワーク瞬断やタイムアウトで `200 OK` がキューへ届かなければ、Cloud Tasks は失敗と判定し、たとえば `minBackoff=1` 秒にした場合は 1 秒 → 2 秒 → 4 秒…と待ち時間を広げながら同じタスクを再配信する。\n⑥ 冪等な復旧：再配信を受けたワーカーは、まず Firestore の完了証跡や保存済みの調査結果を確認する。すでに配信済みなら何もせず `200 OK` を返し、配信意図だけ残って成否がわからないときは外部側の送信履歴を照合する。未配信を確認できたら必要な配信ステップだけを再開し、成否を確認できない場合は再送を保留する（外部 API 側が冪等キーに対応しているなら、同じ冪等キーを付けて重複を防ぎつつ再送する）。',
        callout:
          '前段の重い計算（調査・生成）の結果を保存して状態を進めておき、配信ステップだけを別フェーズで復旧できるようにすると、再試行時のコストと待ち時間を大幅に抑えられます。',
      },
      {
        heading: '役割分担（同期／キュー／ワーカー／外部）と階層構造（ロケーション＞キュー＞タスク）',
        body:
          'この単元の主役は、各コンポーネントの役割と責任の境界です。① 同期受付 API（自分管理の Cloud Run：入口の応答を素早く返す層）、② Cloud Tasks キュー（Google 管理：バッファ・流量制御・再試行スケジュールを担う層）、③ 非同期ワーカー（自分管理の Cloud Run：実処理と冪等判定を担う層）、④ Firestore（Google 管理：リース・配信意図・完了証跡・集計ビューを持つ状態 DB）、⑤ 外部通知先（取り消しができない外部サービス）の 5 つに明確に分かれます。\nまた Cloud Tasks 内部の階層構造は「ロケーション ＞ キュー ＞ タスク」です。秒間配信上限やバックオフ設定を変えるのは**キュー層**、個別の依頼データ・タスク名・実行予定時刻（`scheduleTime`）を持つのは**タスク層**です。なお集計・レポート用の別ビュー（サマリーデータ）も依頼 ID に紐づく固定 ID で別ドキュメントへ分離しておけば、配信本体に影響せず独立して作り直せます。',
      },
      {
        heading: '既定値・上限・正確な発動条件と、似た 2 語の対比（Cloud Tasks vs Pub/Sub）',
        body:
          'Cloud Tasks 設計で必ず確認すべき既定値・上限・発動条件は次の通りです。\n・**タスクサイズ上限**：クォータ表ではタスク全体の上限が 1 MiB、個別作成の REST リファレンスでは 100 KB と記載に差があるため、実務では常に 100 KB を十分下回る軽量な参照情報（`requestId` や GCS パス）だけを載せ、大きな本体は Cloud Storage に置きます。\n・**流量と時間の上限**：1 キューあたりの最大配信レート上限は 500/秒、未来の実行予約（`scheduleTime`）は最大 30 日先まで、タスクの最大保持期間は 31 日間です。HTTP ターゲットの 1 回あたりタイムアウト（`dispatchDeadline`）は既定 10 分（設定範囲 15 秒〜30 分）。\n・**再試行の発動条件**：Cloud Tasks は **HTTP `2xx`（200〜299）だけを成功**とみなしてタスクを削除します。`400 Bad Request` や `404 Not Found` を含む `4xx`、`5xx`、接続エラー、タイムアウトはすべて失敗扱いとなり、再試行は回数上限・初回からの経過時間・最大保持期間で決まります。回数と期間を両方指定した場合は、**両方の上限に達するまで**再試行の対象となります（どちらか一方だけでは止まりません）。処理が成功するか、最大保持期間に達した場合も終了します。例として `maxAttempts=3`、`maxRetryDuration=0s` なら、初回を含め最大 3 回です。キュー作成時の公式ドキュメントの例では `maxAttempts=100`、`minBackoff=0.1` 秒、`maxBackoff=3600` 秒、`maxDoublings=16` です。再試行設定はキュー単位で持つのが基本ですが、タスク個別に指定した場合はそちらが優先されます。\n・**タスク名による重複チェックの有効期間**：API で作成したキューでは、削除されたタスクと同じ名前での登録拒否は最大 24 時間（旧来の `queue.yaml` / XML 作成キューでは最大 9 日間）効きます。\n・**似た 2 語の対比（Cloud Tasks vs Pub/Sub）**：Cloud Tasks は「呼び出し側が宛先ワーカーを明示的に指定し、1 対 1 で流量制御・遅延実行・タスク名の重複チェックを行う（明示的な作業依頼）」。Pub/Sub は「送信側は出来事をトピックへ投げるだけで受け手を知らず、1 対多へ並列ファンアウトする（疎結合なイベント通知）」。',
      },
      {
        heading: '順番を飛ばしたときの壊れ方：配信意図の記録漏れと、直らないエラーへの再試行',
        body:
          '身近な業務にたとえると、外部通知は「ネット銀行の振込ボタン」と同じです。振込ボタンを押した直後に画面が真っ白になって固まったとき、送金台帳や振込履歴（配信意図と完了証跡）を確かめずに「失敗したはずだ」とすぐもう一度ボタンを押せば、二重振込が起きます。外部送信の直前に「送る予定（配信意図）」を書き、直後に「送った記録（完了証跡）」を残します。再試行時に履歴確認を飛ばして再送すると、最初の送信が成功していた場合に二重送信が起きます。\nもう 1 つの壊れ方が「恒久エラーで `400` を返し続ける」事故です。Cloud Tasks は `400` でも再試行するため、`maxAttempts` を無制限のままにしておくと処理できないタスクが何日も再試行され続け、ログと課金を消費し続けます。',
      },
    ],
    boundaryQa: [
      {
        question: 'じゃあ Cloud Tasks に依頼 ID から一意に決まるタスク名を付ければ、二重処理は 100% 防げる？',
        answer:
          'いいえ、防げません。固定のタスク名が防げるのは「同期受付 API が同じ依頼をキューへ 2 回登録してしまう二重登録（`409 ALREADY_EXISTS`）」だけです。すでに 1 件だけ登録されたタスクが、ワーカー処理完了後の応答タイムアウトで再配信された場合は、同じタスクが再びワーカーへ届くことがあります。最終的な二重処理防止は必ずワーカー＋Firestore 側の冪等設計で行います。',
        takeaway: '固定のタスク名は「キューへの二重登録」防止、ワーカー＋Firestore は「再配信による二重実行」防止。両輪が必要。',
      },
      {
        question: 'ワーカーが入力データ不正（何度やり直しても絶対直らないエラー）で HTTP 400 Bad Request を返したら、Cloud Tasks は自動で再試行を止めてくれる？',
        answer:
          '止めてくれません。Cloud Tasks の成功判定は「HTTP `2xx`（200〜299）のみ」であり、`400` や `404` のような `4xx` エラーも `500` と同じように再試行対象になります。再試行しても回復しない恒久エラーは、ワーカー側で失敗ログ・Firestore の失敗状態・アラート（または退避コレクション）へ確実に記録したうえで HTTP `200` を返してキューから終了させるか、キューの `maxAttempts` を適切な回数に制限します。',
        takeaway: 'Cloud Tasks は `4xx` も再試行する。一時エラー（`5xx`＝再試行）と恒久エラー（記録＋停止）をワーカー側で分ける。',
      },
      {
        question: '30 秒かかる重い調査と 1 秒の外部通知を 1 つのタスクで動かしていて、最後の通知だけタイムアウトしたら、次の再試行ではまた 30 秒の調査からやり直しになる？',
        answer:
          '状態設計次第で防げます。重い調査が終わった時点で生成結果を Cloud Storage や Firestore に保存して「調査済み・配信待ち」へ状態を進めておけば、再試行ワーカーは保存済みの結果を再利用し、配信意図の確認〜通知ステップだけを再開できます。高コストな計算処理と外部通知を状態境界で切り分けるのが実務の定石です。',
        takeaway: '前段の重い計算結果を永続化しておけば、配信失敗からの復旧時に計算からやり直さずに済む。',
      },
    ],
    miniQuiz: {
      prompt:
        'Cloud Tasks から非公開の Cloud Run サービス（`https://manual-api-xxxx.a.run.app/worker/deliver`）へ OIDC トークン付きで配信するとき、`--oidc-token-audience` に指定すべき値はフルパス（`/worker/deliver` 付き）とサービスのベース URL のどちらですか？',
      answer:
        'サービスのベース URL（`https://manual-api-xxxx.a.run.app`）です。Cloud Run の入口 IAM はサービスのルート URL を `audience` として OIDC トークンを検証します。',
    },
    flipCondition:
      'もし「依頼の送信側が受け手システムを知らず、1 つのイベントを分析基盤・通知サービス・監査ログの 3 系統へ同時に配信（1 対多ファンアウト）したい」という要件に変わったら、Cloud Tasks ではなく Pub/Sub が正解に反転します。',
    docLinks: [
      {
        label: 'Cloud Tasks の概要（キューとタスク）',
        url: 'https://docs.cloud.google.com/tasks/docs/dual-overview',
      },
      {
        label: 'Cloud Tasks と Pub/Sub の選択',
        url: 'https://docs.cloud.google.com/pubsub/docs/choosing-pubsub-or-cloud-tasks',
      },
      {
        label: 'HTTP ターゲットのタスク作成と OIDC 認証',
        url: 'https://docs.cloud.google.com/tasks/docs/creating-http-target-tasks',
      },
      {
        label: 'Cloud Tasks のクォータと制限',
        url: 'https://docs.cloud.google.com/tasks/docs/quotas',
      },
    ],
    ankiCardIds: ['pca-w03-009', 'pca-w03-010', 'pca-w03-011', 'pca-w03-012'],
    labPredictionPrompt:
      '依頼 ID から一意に決まるタスク名を付けた 1 件のタスクで、ワーカーが初回処理後に `500` を返したとき、Cloud Tasks と Firestore の状態はどう推移するか？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：同じタスク名 `deliver-req-20261201-001` で `gcloud tasks create-http-task` を連続 2 回実行すると、2 回目は何エラーで返るか？',
          placeholder: '例：キューへの二重登録が検知され、409 ALREADY_EXISTS エラーで拒否されるはず…',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：ワーカーが意図的に初回だけ `500` を返すようにしたとき、`max-attempts=3` のキューは合計何回リクエストを送るか？またワーカーが Firestore の冪等キーを確認しないと何が起きるか？',
          placeholder:
            '例：初回の 500 と、次に成功する 204 の合計 2 回を予測。max-attempts=3 は初回を含む上限。冪等キー確認がなければ同じ業務処理が 2 回以上実行されてしまう…',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：ワーカーが入力ミスに対して `400 Bad Request` を返した場合、Cloud Tasks はそこで再試行を止めるか、それとも再試行を続けるか？',
          placeholder: '例：Cloud Tasks は 2xx 以外をすべて失敗扱いとするため、400 でも max-attempts まで再試行を続けるはず…',
        },
      ],
    },
  },
  {
    id: 'w03-p4',
    week: 3,
    part: 4,
    domain: '定期起動',
    shortTitle: 'Cloud Scheduler と 4 サービス連携',
    title: 'Cloud Scheduler の定期起動・タイムゾーン・認証と 4 サービス統合設計',
    tagline:
      '「既定 UTC の 9 時間ズレ」「サービスは OIDC・ジョブ API は OAuth」「起動の受付とジョブ本体の実行タイミングのズレ」を押さえ、第3週の 4 サービスを 1 本につなぐ',
    story: {
      episodeLabel: '第12話',
      hookTitle: '午前 2 時に設定したバッチが午前 11 時に動き、ジョブの起動で 401 エラーが出た',
      request:
        'いよいよ第3週の総仕上げとして、毎晩午前 2 時（日本時間）に「検索スナップショット生成用の Cloud Run ジョブ」と「古い未完了データの点検用エンドポイント」を自動起動する Cloud Scheduler を組み込むことになった。',
      goal:
        'Cloud Scheduler のタイムゾーン設定・宛先ごとの認証トークン（OIDC vs OAuth）・試行タイムアウトと重複排他を正確に設計し、Cloud Storage・Firestore・Cloud Tasks・Cloud Scheduler の 4 サービスを正しい構築順序で安全に稼働させる。',
      challenge:
        'テスト導入した初日、いきなり 3 連続の罠にはまった。① `--time-zone` を省略したせいで午前 2 時ではなく日本時間の午前 11 時に起動し昼の繁忙時間と衝突、② Cloud Run ジョブ起動 API にサービスと同じ OIDC トークンを指定して認証エラー（`401` / `403`）、③ 構築手順を飛ばして受け皿の権限やキューができる前に Scheduler を先に作ってしまい、エラーアラートが鳴り止まなくなった。',
      nextBridge: {
        nextLessonId: 'w04-p0',
        nextLabel: '第4週プロローグ：認証基盤 1 枚整理 ＆ Cloud Build・Logging・Monitoring へ',
        teaser:
          '壊れないデータ公開（GCS＋Firestore）、二重実行しない非同期キュー（Cloud Tasks＋冪等性）、時刻ズレ・認証ミスなしの定期起動（Cloud Scheduler）が 1 本につながりました。第4週では、まず第1〜3週の認証・ID 基盤を 1 枚で固めたうえで、Cloud Build・Logging・Monitoring・リリース検証へ進みます。',
      },
    },
    visualTypeLabel: '宛先別トークン＆タイムアウト切替図 ＋ Scheduler vs Tasks 対比表',
    estimatedMinutes: 8,
    examQuiz: {
      title: '毎晩日本時間 2 時に 20 分かかる Cloud Run ジョブを自動起動する正しい設定は？',
      scenario:
        '毎晩日本時間の午前 2 時に、処理完了まで約 20 分かかる非公開の Cloud Run ジョブを起動し、検索スナップショットを更新します。Cloud Scheduler の設定として最も適切なものはどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '`schedule` は `0 2 * * *` のみ指定（タイムゾーン省略）、認証は OIDC トークン、`attempt-deadline` を 25 分に設定してジョブ起動 API を叩く。',
          correct: false,
          rationale:
            '3 点とも誤りです。タイムゾーン省略時は既定の `Etc/UTC` となり日本時間 11 時に動きます。また Google Cloud API（`run.googleapis.com`）のジョブ起動には OAuth アクセストークンを使い、起動受付自体はすぐ返るため `attempt-deadline` を 25 分にする必要はありません。',
        },
        {
          id: 'B',
          label: 'B',
          text: '`schedule` を `0 2 * * *`、`--time-zone=Asia/Tokyo` とし、起動用 SA にジョブの `roles/run.invoker` を付与したうえで、OAuth アクセストークン指定で Cloud Run ジョブの `:run` API を叩く。',
          correct: true,
          rationale:
            '正解。`Asia/Tokyo` を明示して 9 時間ズレを防ぎ、Google Cloud API 宛のため OAuth アクセストークンを使います。起動 API は受付後すぐ応答を返し、20 分の処理が収まるよう、ジョブ側のタスクタイムアウトを既定の 10 分から延ばします。',
        },
        {
          id: 'C',
          label: 'C',
          text: 'Cloud Scheduler ではなく、Cloud Tasks で 365 日分の未来タスクを一度に事前登録しておく。',
          correct: false,
          rationale:
            'Cloud Tasks の未来予約（`scheduleTime`）の上限は最大 30 日先までであり、定期繰り返し起動には向きません。カレンダー駆動の繰り返しには Cloud Scheduler を使います。',
        },
        {
          id: 'D',
          label: 'D',
          text: 'Cloud Run ジョブを公開（`allUsers` に `roles/run.invoker` を付与）にし、認証設定を省略して Cloud Scheduler から叩く。',
          correct: false,
          rationale:
            '`allUsers` へ起動権限を与えるとインターネット上の誰でもジョブを何度でも実行できてしまい、重大なセキュリティ・課金リスクになります。',
        },
      ],
      summary:
        'Cloud Scheduler の 4 原則は「① `Asia/Tokyo` を明示（既定は UTC） ② 宛先で OIDC（自作 Run サービス）と OAuth（Google API のジョブ起動）を使い分け ③ 起動の受付とジョブ本体の実行時間を分けて考える ④ 実行側で重複実行を防ぐ」。',
    },
    thinkingChart: [
      {
        label: '1. まず「繰り返し（Scheduler）」か「個別 1 回（Tasks）」かを選ぶ',
        detail:
          '毎晩 2 時・毎週月曜などカレンダー駆動の繰り返しは Cloud Scheduler。個別イベントごとの遅延実行・流量制御は Cloud Tasks。',
      },
      {
        label: '2. 次にタイムゾーン（Asia/Tokyo）と宛先別トークン（OIDC vs OAuth）を揃える',
        detail:
          '既定は `Etc/UTC`。宛先が自分の非公開 Cloud Run サービス（`*.run.app`）なら OIDC、Cloud Run ジョブ起動などの Google Cloud API（`run.googleapis.com`）なら OAuth を使う。',
      },
      {
        label: '3. 最後に「前回ジョブとの重なり対策」と「構築順」を守る',
        detail:
          'Scheduler 自身の送信試行は重ならないが、前回のジョブがまだ終わっていないまま次の時刻が来ると二重に動き得るため、ジョブ側でも排他制御を行う。構築は API → SA → 保管/DB → キュー → Scheduler の順。',
      },
    ],
    decisionPrinciple:
      'Cloud Scheduler は**決まった時刻に起動の合図を送るだけ**の At-Least-Once な仕組み。**タイムゾーン（`Asia/Tokyo`）・宛先別トークン（OIDC vs OAuth）・実行側の重複排他**をセットで設計する。',
    deepDiveParagraphs: [
      {
        heading: '時間軸で見る定期起動と 4 サービス連携の 6 フェーズ',
        body:
          'Cloud Scheduler を起点に、第3週の 4 サービスと第2週の Cloud Run がどう連携するかを時間軸で追います。\n① 事前準備（呼び出し先と権限を先にそろえる）：API 有効化 → 起動用 SA とワーカー実行時 SA の作成・最小権限付与（設定者には起動用 SA への `actAs` が必要）→ Cloud Storage バケット＆ライフサイクル → Firestore データベース＆TTL → Cloud Tasks キュー → 最後に Cloud Scheduler ジョブを作成。\n② 定時起動：cron（5 フィールド：分・時・日・月・曜日）を指定したタイムゾーン（`Asia/Tokyo`）で評価し、予定の時刻になると、Cloud Scheduler サービスエージェントが裏側で起動用 SA のトークンを発行する。\n③ 入口認証通過：宛先が自作 Cloud Run サービスなら OIDC トークン、Cloud Run ジョブの `:run` API なら OAuth アクセストークンを付けて HTTPS リクエストを送信。宛先で `roles/run.invoker` を検証する。\n④ 起動受付と本体処理の分離：Cloud Run サービスへ直接軽量処理を頼む場合は `attempt-deadline`（既定 3 分、15 秒〜30 分）以内に応答を返す。一方 Cloud Run ジョブの `:run` API を叩く場合は、起動の受付に成功すると長時間実行オペレーション（`Operation`）が応答として返り、20 分間の本体処理はジョブ側で完結する。\n⑤ データ公開と個別展開：夜間ジョブが Cloud Storage へ新しいスナップショットを書き切り、検証後に Firestore ポインタを更新する。もし対象ユーザー全員への個別通知が必要なら、ジョブ内から Cloud Tasks へ固定タスク名で登録して流量制御つきで配信する。\n⑥ 失敗時リトライと重複排他：Scheduler からの起動要求が失敗したときの再試行は、回数・期間ともに既定値 `0`（再試行なし）のため、必要なら明示的に設定する。また At-Least-Once 配信では同じ予定枠の要求が複数回届く場合もあるが、実行側で Firestore リースと冪等性を守ることで重複起動でもデータを壊さない。',
        callout:
          '第1週 Part 2 で学んだ**自作 Cloud Run は ID（OIDC）トークン、Google Cloud API は OAuth アクセストークン**という原理が、Cloud Scheduler の認証フラグにそのまま現れます。',
      },
      {
        heading: '役割分担（時刻トリガー vs 実行基盤）と階層構造（ロケーション＞ジョブ＞試行）',
        body:
          '役割分担で見ると、Cloud Scheduler は「決まった時刻に HTTP や Pub/Sub のリクエストを送るだけの、Google が管理する定期起動の仕組み」です。実際の処理時間・メモリ・データ書き込み権限は一切持たず、受け手側の Cloud Run サービスやジョブ側に実行時 SA として閉じ込めます。\n階層構造は「ロケーション（例：`asia-northeast1`）＞ スケジューラジョブ（cron・タイムゾーン・宛先・認証・再試行設定）＞ 各起動時刻の試行（Attempt）」です。なお Cloud Scheduler 自体は「同じ Scheduler ジョブの未完了 HTTP 試行を同時に 2 本走らせない」仕様ですが、宛先が非同期起動 API（Cloud Run ジョブの `:run` など）で起動受付を返した場合、裏で動く前回のジョブ本体が長引いていれば次回起動分と同時に動くことがあります。だから実行側での排他ロック（Firestore リース）が欠かせません。',
      },
      {
        heading: '既定値・上限・発動条件と、似た 2 語の対比（Cloud Scheduler vs Cloud Tasks）',
        body:
          'Cloud Scheduler で実務事故を減らすための正確な数値と対比を押さえます。\n・**タイムゾーン既定値**：`Etc/UTC`（世界標準時）。日本時間（UTC+9）と 9 時間ずれるため、`0 2 * * *` をタイムゾーン省略で登録すると日本時間の午前 11 時に走ります。また夏時間（DST）のあるタイムゾーンでは時刻の飛びや重複が起き得るため、日本の業務は必ず `--time-zone=Asia/Tokyo` を明示します。\n・**HTTP 試行タイムアウト（`attempt-deadline`）**：既定は 3 分（180 秒）、設定可能範囲は 15 秒〜30 分。これを超える同期処理は Cloud Scheduler から直接 HTTP で待ち続けるべきではなく、Cloud Run ジョブ起動や Cloud Tasks 登録へ逃がします。\n・**cron の日と曜日の併用**：日と曜日を両方指定すると、通常はどちらか一方に一致する日に起動します。たとえば `0 2 1 * SAT` は毎月 1 日と毎週土曜の 2 時が対象です。\n・**配信方式**：At-Least-Once（少なくとも 1 回）。同じ予定時刻の要求が複数回届く可能性があるため、宛先を冪等に作ります。unix cron の HTTP 宛先なら、認証を通った後に `X-CloudScheduler-JobName` と `X-CloudScheduler-ScheduleTime` の組を予定枠の識別に使えます。再試行されてもこの予定時刻の値は変わりません。なお、再試行が長引いて次の予定時刻を過ぎると、次の回がスキップされる場合があります。\n・**似た 2 語の対比（Cloud Scheduler vs Cloud Tasks）**：Cloud Scheduler は「cron カレンダー駆動の繰り返し定期起動（例：毎晩 2 時）」。Cloud Tasks は「イベントやユーザー操作のたびに発生する個別の非同期作業（例：依頼 #42 を今すぐ、または 30 分後に配信可能にする。最大 30 日先まで予約可能）」。さらに第1〜2週の共通文法として、`gcloud scheduler jobs create http ...`、`gcloud tasks queues create ...`、`gcloud storage buckets update ...`、`gcloud run services update ...` がすべて `gcloud <サービス> <リソース> <操作>` で統一されている点も確認しておきましょう。',
      },
      {
        heading: '順番を飛ばしたときの壊れ方：インフラ構築順とタイムゾーン確認のスキップ',
        body:
          '新店舗オープンの段取りにたとえると、Cloud Scheduler は「毎朝 9 時に自動ドアを開けて呼び込み放送を流すタイマー」です。商品棚（Cloud Storage）・レジ台帳（Firestore）・調理場の注文箱（Cloud Tasks）・店員の鍵（サービスアカウント権限）が揃う前に自動ドアタイマーだけ先にセットしてしまうと、準備ゼロの店へ毎朝お客さんが入ってクレームが殺到してしまいます（システムではエラーアラートが鳴り止まない状態です）。\n依存関係を確認すると、この構成では「① API 有効化 → ② SA 作成と最小権限（`invoker` / `actAs` / データ権限）→ ③ Cloud Storage バケット＆ライフサイクル → ④ Firestore DB＆TTL → ⑤ Cloud Tasks キュー → ⑥ Cloud Scheduler ジョブ」が作業順の一例です。保管先とサービスアカウントの準備は並行できます。呼び出し先と権限を確認してからキューへの登録や定期起動を始めます。また学習用サンドボックスでは、テスト完了後に `gcloud scheduler jobs pause` または `delete` を忘れると毎日自動で動き続けてしまうため、後片付けまでを 1 セットにします。',
      },
    ],
    boundaryQa: [
      {
        question:
          'じゃあ毎晩 2 時の 20 分バッチを Cloud Run ジョブで動かすとき、Cloud Scheduler の attempt-deadline も 25 分に延ばさないとタイムアウトする？',
        answer:
          'いいえ、延ばす必要はありません。Cloud Scheduler が叩くのは Cloud Run ジョブの「起動受付 API（`:run`）」であり、Cloud Run は起動要求を受け付けると実行の進行を追跡できる `Operation` を返します。この時点で Scheduler の送信試行は終了します。20 分間の本体処理は Cloud Run ジョブ側のタスクタイムアウト（既定 10 分、GPU を使わないタスクは最大 168 時間）で管理します。',
        takeaway: '「ジョブの起動受付」と「ジョブ本体の実行（20 分）」は別の時間軸。Scheduler のタイムアウトは起動受付にだけ効く。',
      },
      {
        question: 'Cloud Scheduler で Cloud Run ジョブを起動するときも、Cloud Run サービスと同じ --oidc-service-account-email を使えばいい？',
        answer:
          'ここが最大のひっかけです。Cloud Run サービス（`https://...run.app`）はあなたがデプロイした独自 HTTP エンドポイントなので OIDC トークン（`--oidc-service-account-email`）を使います。一方、Cloud Run ジョブを起動する宛先（`https://run.googleapis.com/v2/projects/.../jobs/...:run`）は Google Cloud 自身の API なので OAuth アクセストークン（`--oauth-service-account-email`）を指定します。第1週 Part 2 の「宛先によるトークン切替」とまったく同じルールです。',
        takeaway: '自作 Cloud Run サービス（`*.run.app`）は OIDC、Google Cloud API（`*.googleapis.com`）は OAuth。',
      },
      {
        question: 'Cloud Scheduler は同時に 2 本走らない仕様なら、毎時 0 分に起動する Cloud Run ジョブが 70 分かかっても二重実行は起きない？',
        answer:
          '起きてしまいます。Cloud Scheduler が同時実行を防ぐのは「Scheduler 自身の HTTP 送信試行」に対してです。Cloud Run ジョブの `:run` API は起動の受付が成功すると `Operation` を返すため、Scheduler から見れば 00:00 の試行はすでに完了しています。その結果、01:00 になると Scheduler は通常通り次の `:run` を送り、前時間のジョブ実行がまだ終わっていなければ 2 本のジョブが同時に動いてしまいます。二重実行を防ぎたい場合はジョブ側で Firestore リースを取得して排他制御します。',
        takeaway: 'Scheduler が防ぐのは「送信試行の重なり」まで。非同期起動した先のジョブ本体の重なりは実行側のリースで防ぐ。',
      },
    ],
    miniQuiz: {
      prompt: 'Cloud Scheduler で `schedule` を `0 2 * * *` に設定したのに、タイムゾーン指定を省略しました。日本時間（JST）の何時に実行されますか？',
      answer:
        '日本時間の午前 11 時（11:00 JST）です。Cloud Scheduler の既定タイムゾーンは `Etc/UTC` であり、日本時間より 9 時間遅れているため、UTC の午前 2 時は JST の午前 11 時になります。必ず `--time-zone=Asia/Tokyo` を明示します。',
    },
    flipCondition:
      'もし「定期的な繰り返し」ではなく、「ユーザーがマニュアル改訂を予約してから 3 日後を目安に、個別の公開処理を始めたい」という個別イベント駆動の遅延実行なら、Cloud Scheduler ではなく Cloud Tasks の `scheduleTime`（最大 30 日先まで予約可能）を選ぶのが正解に反転します。',
    docLinks: [
      {
        label: 'Cloud Scheduler の概要と cron スケジュール',
        url: 'https://docs.cloud.google.com/scheduler/docs/configuring/cron-job-schedules',
      },
      {
        label: 'Cloud Scheduler から Cloud Run ジョブを定期実行',
        url: 'https://docs.cloud.google.com/run/docs/execute/jobs-on-schedule',
      },
      {
        label: 'HTTP ターゲットの認証（OIDC vs OAuth）',
        url: 'https://docs.cloud.google.com/scheduler/docs/http-target-auth',
      },
      {
        label: 'Cloud Scheduler ジョブのリファレンス（同時実行と deadline）',
        url: 'https://docs.cloud.google.com/scheduler/docs/reference/rest/v1/projects.locations.jobs',
      },
    ],
    ankiCardIds: ['pca-w03-013', 'pca-w03-014', 'pca-w03-015', 'pca-w03-016'],
    labPredictionPrompt: 'Cloud Scheduler で `Asia/Tokyo` 指定と既定 UTC の差、およびテスト後の `pause` / `delete` を忘れた場合のリスクは何か？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：非公開 Cloud Run サービスを叩く Cloud Scheduler ジョブを作るとき、設定を実行する開発者アカウント自身に起動用 SA に対するどの IAM 権限が必要になるか？',
          placeholder: '例：第1週と同じく、その起動用 SA を割り当てるための iam.serviceAccounts.actAs（Service Account User ロール）が必要…',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：Cloud Run ジョブの `:run` API を Cloud Scheduler から叩くとき、認証オプションは `--oidc-service-account-email` と `--oauth-service-account-email` のどちらを選ぶか？',
          placeholder: '例：宛先が run.googleapis.com（Google Cloud API）なので、--oauth-service-account-email を選ぶはず…',
        },
        {
          id: 'pred-3',
          question: '予測 3：個人サンドボックスで実験したあと、Cloud Scheduler ジョブを `pause` も `delete` もせず放置すると何が起きるか？',
          placeholder: '例：スケジュール時刻のたびに毎回自動で Cloud Run やタスクが起動し続け、不要な実行ログと課金が発生し続ける…',
        },
      ],
    },
  },
];
