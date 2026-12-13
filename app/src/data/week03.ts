import type { LabGuideData, LessonData } from '../types';

const WEEK03_CORE_LAB_GUIDE: LabGuideData = {
  title: '第3週ラボ：GCS の版管理・Firestore の参照先分離・Cloud Tasks の再試行と冪等性を実測する',
  sandboxSummary:
    '同じ Bash セッションで、専用の個人プロジェクトだけを使います。世代の読取、完了記録の作成、時計によるサービス呼び出しを独立に試します。全体図の受付アプリと夜間ジョブは作りません。API 有効化や保存には費用が発生し得ます。各段階で失敗したら止め、作成済みの名前を控えてください。',
  predictions: [
    {
      id: 'pred-1',
      question:
        '予測 1：バケットでオブジェクトバージョニングを有効化し、同じ名前 `snapshots/manual.json` を `v1` → `v2` へ上書きしたあと、Firestore の参照ポインタを `v1` の `generation` に向けたまま読み出すと、どの内容が返るか？また Soft Delete（既定 7 日）との違いは何か？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
    {
      id: 'pred-2',
      question:
        '予測 2：Cloud Tasks で依頼 ID から一意に決まる固定のタスク名を付けて投入した 1 件のタスクに対し、ワーカーが処理を終えた直後にタイムアウト（または `500`）を返した場合、Cloud Tasks は再試行するか？タスク名の重複チェックだけで二重処理を防げるか？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
    {
      id: 'pred-3',
      question:
        '予測 3：Cloud Scheduler で `--time-zone` を省略して `0 2 * * *` を登録すると、日本時間の何時に実行されるか？また非公開の Cloud Run サービスと Cloud Run ジョブ起動 API では、認証トークンの指定がどう違うか？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
  ],
  handDrawTheme:
    '図を閉じ、受付・キュー・ワーカー・回答の保存先の4つを描きます。依頼42の世代と、応答を失った箇所を書き込み、再配信の矢印を加えてください。',
  handDrawChecklist: [
    '利用者に返す202とキューに返す204の向きは合っていますか。',
    '同じIDで二度届いたとき、どの一操作で二件目の保存を防ぎますか。',
  ],
  minimalCommands: [
    {
      title: '1. API 有効化とバケットの版管理・ライフサイクル設定（実機制約に注意）',
      purpose:
        '最初に個人サンドボックスのプロジェクトと請求先を確認し、ラボ専用のバケットを作ります。各手順は同じ Cloud Shell または Bash セッションで実行します。',
      command:
        '# 自分の個人サンドボックスのプロジェクト ID に置き換える\nPROJECT=\'YOUR-SANDBOX-PROJECT-ID\'\ngcp() { gcloud --project="$PROJECT" "$@"; }\ngcp billing projects describe "$PROJECT"\ngcp projects describe "$PROJECT" --format=\'table(projectId,name)\'\n# 表示されたプロジェクトと請求先を確認してから、次の行へ進む\n\nREGION=asia-northeast1\nSUFFIX=$(date -u +%Y%m%d%H%M%S)\nBUCKET="$PROJECT-w3-$SUFFIX"\nDB="week03-$SUFFIX"\nSERVICE="w3-worker-$SUFFIX"\nQUEUE="w3-delivery-$SUFFIX"\nSCHEDULE="w3-trigger-$SUFFIX"\nWORKDIR=$(mktemp -d "${TMPDIR:-/tmp}/w3.XXXXXXXX")\n\ngcp services enable storage.googleapis.com firestore.googleapis.com \\\n  cloudtasks.googleapis.com cloudscheduler.googleapis.com run.googleapis.com \\\n  cloudbuild.googleapis.com artifactregistry.googleapis.com iam.googleapis.com\n\ngcp storage buckets create "gs://$BUCKET" \\\n  --location="$REGION" --uniform-bucket-level-access --public-access-prevention\ngcp storage buckets update "gs://$BUCKET" --versioning\ngcp storage buckets describe "gs://$BUCKET"\n\ncat > "$WORKDIR/lifecycle.json" <<\'EOF\'\n{\n  "rule": [{\n    "action": {"type": "Delete"},\n    "condition": {"isLive": false, "numNewerVersions": 3}\n  }]\n}\nEOF\ngcp storage buckets update "gs://$BUCKET" --lifecycle-file="$WORKDIR/lifecycle.json"',
      observe:
        '新しいバケットでは版管理の設定と Soft Delete の保持期間をそれぞれ確認します。版管理を有効にしてからオブジェクトを上書き・削除するまでは 30 秒以上空けます。`numNewerVersions: 3` は現行版も含めて自分より新しい世代が 3 つ以上ある場合に一致し、削除は非同期で行われます。',
      scopeNote: '端末で変数を設定し、GCP にバケットを作成',
    },
    {
      title: '2. ダミーファイルを 2 世代作り、Firestore の参照先と分ける',
      purpose:
        '同じ名前で `v1`、`v2` を順に保存し、Firestore の `pointers/active_snapshot` ドキュメントに `v1` の URI と世代番号を記録します。バケット名や世代番号は前の手順から引き継ぎます。',
      command:
        '# 版管理を有効にしてから 30 秒以上経過したことを確認\nURI="gs://$BUCKET/snapshots/manual.json"\nprintf \'%s\\n\' \'{"version":"v1","body":"返品期限は14日"}\' > "$WORKDIR/manual.json"\ngcp storage cp "$WORKDIR/manual.json" "$URI"\nV1=$(gcp storage objects describe "$URI" --format=\'value(generation)\')\nprintf \'%s\\n\' \'{"version":"v2","body":"返品期限は30日"}\' > "$WORKDIR/manual.json"\ngcp storage cp "$WORKDIR/manual.json" "$URI"\ngcp storage ls --all-versions "$URI"\n\ngcp firestore databases create --database="$DB" --location="$REGION" --type=firestore-native\nDOCS="https://firestore.googleapis.com/v1/projects/$PROJECT/databases/$DB/documents"\nPOINTER="$DOCS/pointers/active_snapshot"\nfirestore() {\n  curl --fail --silent --show-error \\\n    -H "Authorization: Bearer $(gcp auth print-access-token)" "$@"\n}\nprintf \'{"fields":{"gcsUri":{"stringValue":"%s"},"generation":{"stringValue":"%s"}}}\\n\' \\\n  "$URI" "$V1" > "$WORKDIR/pointer.json"\nfirestore -X PATCH -H \'Content-Type: application/json\' \\\n  --data-binary "@$WORKDIR/pointer.json" "$POINTER"\n\n# Firestore から参照先を取得し、世代指定あり／なしで結果を比較\nfirestore "$POINTER" > "$WORKDIR/current.json"\nPINNED_URI=$(python3 -c \\\n  \'import json,sys; print(json.load(sys.stdin)["fields"]["gcsUri"]["stringValue"])\' \\\n  < "$WORKDIR/current.json")\nPINNED_GEN=$(python3 -c \\\n  \'import json,sys; print(json.load(sys.stdin)["fields"]["generation"]["stringValue"])\' \\\n  < "$WORKDIR/current.json")\ngcp storage cat "$PINNED_URI#$PINNED_GEN"\ngcp storage cat "$URI"',
      observe:
        '名前だけで読むと `v2` の「返品期限は30日」、Firestore が指す世代を指定すると `v1` の「返品期限は14日」を読み取れます。この手順ではラボ専用のデータベースを作成し、`gcloud` で認証した自分の ID から Firestore へアクセスします。',
      scopeNote: '端末で JSON を作成し、GCP に保存して読取',
    },
    {
      title: '3. ワーカー用と起動用のサービスアカウントを準備する',
      purpose:
        'タスクやスケジューラの起動用 ID と、Firestore に書き込む実行時 ID を分けます。個人サンドボックスの管理権限を持つユーザーで実行します。',
      command:
        'RUNTIME="w3-runtime-$SUFFIX"\nTASKS_CALLER="w3-tasks-$SUFFIX"\nSCHEDULER_CALLER="w3-clock-$SUFFIX"\nfor ID in "$RUNTIME" "$TASKS_CALLER" "$SCHEDULER_CALLER"; do\n  gcp iam service-accounts create "$ID"\ndone\nRUNTIME_SA="$RUNTIME@$PROJECT.iam.gserviceaccount.com"\nTASKS_SA="$TASKS_CALLER@$PROJECT.iam.gserviceaccount.com"\nSCHEDULER_SA="$SCHEDULER_CALLER@$PROJECT.iam.gserviceaccount.com"\nOPERATOR=$(gcloud config get-value account)\nNUMBER=$(gcp projects describe "$PROJECT" --format=\'value(projectNumber)\')\nTASKS_AGENT="service-$NUMBER@gcp-sa-cloudtasks.iam.gserviceaccount.com"\n\nfor SA in "$RUNTIME_SA" "$TASKS_SA" "$SCHEDULER_SA"; do\n  gcp iam service-accounts add-iam-policy-binding "$SA" \\\n    --member="user:$OPERATOR" --role=roles/iam.serviceAccountUser\ndone\ngcp iam service-accounts add-iam-policy-binding "$TASKS_SA" \\\n  --member="serviceAccount:$TASKS_AGENT" --role=roles/iam.serviceAccountUser\ngcp projects add-iam-policy-binding "$PROJECT" \\\n  --member="serviceAccount:$RUNTIME_SA" --role=roles/datastore.user',
      observe:
        '設定者には各サービスアカウントを割り当てる権限（`actAs`）が必要です。Cloud Tasks サービスエージェントには起動用 ID の Service Account User（`roles/iam.serviceAccountUser`）を付けます。`403` が出たら、API 有効化によってサービスエージェントが作成されたかと IAM の反映を確認します。',
      scopeNote: 'GCP の IAM を設定',
    },
    {
      title: '4. 初回だけ完了記録の直後に 500 を返すワーカーを作る',
      purpose:
        'ラボ専用の認証付き Cloud Run サービスを作ります。Firestore に同じ依頼 ID でドキュメントを新規作成できるのは 1 回だけなので、この書き込みを完了記録として二重処理を防ぎます。',
      command:
        'mkdir -p "$WORKDIR/worker"\ncat > "$WORKDIR/worker/requirements.txt" <<\'EOF\'\nFlask\ngoogle-cloud-firestore\ngunicorn\nEOF\ncat > "$WORKDIR/worker/Procfile" <<\'EOF\'\nweb: gunicorn --bind :$PORT main:app\nEOF\ncat > "$WORKDIR/worker/main.py" <<\'PY\'\nimport os\nimport re\n\nfrom flask import Flask, request\nfrom google.api_core.exceptions import Conflict\nfrom google.cloud import firestore\n\napp = Flask(__name__)\ndb = firestore.Client(project=os.environ["LAB_PROJECT"], database=os.environ["LAB_DB"])\n\n\n@app.post("/worker/deliver")\ndef deliver():\n    payload = request.get_json(silent=True)\n    request_id = payload.get("requestId") if isinstance(payload, dict) else None\n    if not isinstance(request_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,100}", request_id):\n        return "invalid requestId", 400\n\n    receipt = db.collection("lab_receipts").document(request_id)\n    try:\n        receipt.create({"requestId": request_id, "finishedAt": firestore.SERVER_TIMESTAMP})\n    except Conflict:\n        print(f"{request_id} already_recorded 204", flush=True)\n        return "", 204\n\n    # The durable write succeeded. Simulate failure before acknowledgement.\n    print(f"{request_id} recorded_then_failed 500", flush=True)\n    return "simulated failure after recording", 500\n\n\n@app.post("/internal/trigger")\ndef trigger():\n    print("scheduler_trigger_received", flush=True)\n    return "", 204\nPY\n\ngcp run deploy "$SERVICE" --source="$WORKDIR/worker" --region="$REGION" \\\n  --service-account="$RUNTIME_SA" --no-allow-unauthenticated \\\n  --set-env-vars="LAB_DB=$DB,LAB_PROJECT=$PROJECT"\nURL=$(gcp run services describe "$SERVICE" --region="$REGION" --format=\'value(status.url)\')\nfor SA in "$TASKS_SA" "$SCHEDULER_SA"; do\n  gcp run services add-iam-policy-binding "$SERVICE" --region="$REGION" \\\n    --member="serviceAccount:$SA" --role=roles/run.invoker\ndone',
      observe:
        'ソースデプロイ用のビルド ID には `roles/run.builder` が必要です。第2週で確認したビルド主体を使います。Cloud Run の実行時 ID には Firestore への書き込み権限、起動用 ID にはこのサービスの呼び出し権限（`roles/run.invoker`）を指定します。 このワーカーは依頼IDだけを受け取り、同じIDなら同じ仕事とみなして記録の新規作成だけを試します。依頼本文や版も送る設計では、保存済みの内容との一致も検査します。外部送信や、規約の読み取りは行いません。',
      scopeNote: '端末でコードを作成し、GCP へデプロイ',
    },
    {
      title: '5. Cloud Tasks で再試行・二重登録・完了記録の数を比較する',
      purpose:
        'Cloud Run のサービス URL を OIDC の `audience` に指定します。初回の処理記録の直後に `500` を返し、再試行時は既存記録を確認して `204` を返します。',
      command:
        'gcp tasks queues create "$QUEUE" --location="$REGION" \\\n  --max-dispatches-per-second=2 --max-concurrent-dispatches=2 \\\n  --max-attempts=3 --max-retry-duration=0s --min-backoff=5s --log-sampling-ratio=1\ngcp tasks queues describe "$QUEUE" --location="$REGION"\n\nREQUEST_ID="req-$SUFFIX"\nenqueue() {\n  gcp tasks create-http-task "deliver-$REQUEST_ID" \\\n    --queue="$QUEUE" --location="$REGION" --method=POST \\\n    --url="$URL/worker/deliver" \\\n    --oidc-service-account-email="$TASKS_SA" --oidc-token-audience="$URL" \\\n    --header=\'Content-Type: application/json\' \\\n    --body-content="{\\"requestId\\":\\"$REQUEST_ID\\"}"\n}\nenqueue\nenqueue  # ALREADY_EXISTS は想定どおり\nsleep 15\ngcp logging read "resource.type=\\"cloud_tasks_queue\\" AND resource.labels.queue_id=\\"$QUEUE\\"" --order=asc --limit=50 --format="yaml(timestamp,jsonPayload)"\ngcp run services logs read "$SERVICE" --region="$REGION" --limit=20\nfirestore "$DOCS/lab_receipts/$REQUEST_ID"',
      observe:
        '直後の同名登録は ALREADY_EXISTS になります。最初の配信で記録を作ると recorded_then_failed 500、次は already_recorded 204 が目印です。文書の createTime と updateTime を比べます。IAM 反映前の403も試行に含まれます。キューのログはサンプリング比率1で有効にしています。同じタスク名の送信記録（AttemptDispatch）を数え、応答記録（AttemptResponse）と照合します。作成や応答の行まで配信回数に足さないでください。ログが遅ければ最後の3行だけ再実行し、不足が残れば総数は未確定とします。試行上限に達して500の後の再配信を観測できなかった場合だけ、権限の反映を待ち、別の架空依頼として REQUEST_ID="again-$SUFFIX" を設定し enqueue します。実際の依頼の再試行ではIDを変えません。',
      scopeNote: 'GCP へ登録し、ログと文書を読取',
    },
    {
      title: '6. Cloud Scheduler の日本時間設定と認証を確かめる',
      purpose:
        '`Asia/Tokyo` と午前 2 時の cron 式を設定します。ここでの宛先はログを残すだけの Cloud Run サービスなので OIDC を使います。',
      command:
        'gcp scheduler jobs create http "$SCHEDULE" \\\n  --location="$REGION" --schedule="0 2 * * *" --time-zone="Asia/Tokyo" \\\n  --uri="$URL/internal/trigger" --http-method=POST \\\n  --oidc-service-account-email="$SCHEDULER_SA" --oidc-token-audience="$URL"\ngcp scheduler jobs describe "$SCHEDULE" --location="$REGION" \\\n  --format=\'yaml(schedule,timeZone,scheduleTime,state)\'\nsleep 10\ngcp scheduler jobs run "$SCHEDULE" --location="$REGION"\nsleep 10\ngcp scheduler jobs describe "$SCHEDULE" --location="$REGION" --format="yaml(lastAttemptTime,status)"\ngcp run services logs read "$SERVICE" --region="$REGION" --limit=20\ngcp scheduler jobs pause "$SCHEDULE" --location="$REGION"',
      observe:
        'timeZone と scheduleTime を確認し、lastAttemptTime と scheduler_trigger_received を照合します。ログが遅ければ再検索します。未試行なら初期化を待ち、停止中の設定を resume してから run、確認後に pause します。手動実行は予定時刻での発火の証明にはなりません。',
      scopeNote: 'GCP で時計を作成・手動起動・停止',
    },
    {
      title: '7. ラボで作ったリソースを片付ける',
      purpose:
        '表示された名前を照合し、ラボ専用の定期起動・キュー・サービス・データベース・バケット・サービスアカウントの順に片付けます。',
      command:
        '# このラボで作った名前と同じか確認。削除時の確認プロンプトは残す\nprintf \'%s\\n\' "$PROJECT" "$SCHEDULE" "$QUEUE" "$SERVICE" "$DB" "$BUCKET"\ngcp scheduler jobs delete "$SCHEDULE" --location="$REGION"\ngcp tasks queues delete "$QUEUE" --location="$REGION"\ngcp run services delete "$SERVICE" --region="$REGION"\ngcp firestore databases delete --database="$DB"\ngcp storage rm --all-versions "gs://$BUCKET/**"\ngcp storage buckets delete "gs://$BUCKET"\ngcp projects remove-iam-policy-binding "$PROJECT" \\\n  --member="serviceAccount:$RUNTIME_SA" --role=roles/datastore.user\nfor SA in "$RUNTIME_SA" "$TASKS_SA" "$SCHEDULER_SA"; do\n  gcp iam service-accounts delete "$SA"\ndone\n# 共有リポジトリは維持し、ラボサービス専用のイメージだけを特定する\ngcp artifacts docker images list \\\n  "$REGION-docker.pkg.dev/$PROJECT/cloud-run-source-deploy/$SERVICE" --include-tags\ncase "$WORKDIR" in */w3.????????) rm -r -- "$WORKDIR" ;; esac',
      observe:
        'Soft Delete が有効な場合、削除したデータは保持期間中も保管料がかかることがあります。Artifact Registry では該当するサービスのイメージ名・タグ・ダイジェストを確認し、不要なイメージをダイジェスト指定で削除します。 ソースの一時保管先もビルド詳細で確認します。共有バケットやリポジトリ全体は削除しません。',
      scopeNote: '対象を照合して GCP と端末を整理',
    },
  ],
  voiceExplainPrompts: [
    '受付後に公開版が変わりました。何を渡し、何をいつまで残せば同じ回答を作れますか。',
    '保存後の500と入口の403をどう見分けましたか。配信回数と完了記録数を実測に沿って説明してください。',
    '実測したサービス呼び出しを夜間ジョブに換えると、宛先、認証、完了確認はどう変わりますか。',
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
        'タスクやスケジューラジョブの設定時に `--oidc-service-account-email`（または `--oauth-service-account-email`）へ指定する専用 SA。この SA に宛先 Cloud Run の `roles/run.invoker` が必要で、さらに設定する開発者・CI 側にはこの SA に対する `iam.serviceAccounts.actAs` が必要。',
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
      label:
        'Cloud Scheduler：ロケーション ＞ スケジューラジョブ（cron・タイムゾーン・宛先）＞ 各時刻の試行（Attempt）',
      detail:
        '同じ Scheduler ジョブの通常の定期実行では、前の HTTP 応答を待つ間は次を開始しません。起動受付の応答後も前回の Cloud Run ジョブが動いていれば、次の実行と重なることがあります。',
    },
  ],
  fillInBlanksTitle: '図の外にある設定を確認する',
  fillInBlanks: [
    {
      id: 'slot0',
      category: '版の固定',
      prompt: '名前と一緒に本文の版を指定するのは【　】です。',
      choices: ['generation', 'metageneration'],
      answerIndex: 0,
      explanation: '本文の世代を指定します。後者は、その世代のメタデータの版です。',
    },
    {
      id: 'slot1',
      category: '再試行',
      prompt: '配信率と再試行の設定を持つのは【　】です。',
      choices: ['回答の文書', 'キュー', '公開版の文書'],
      answerIndex: 1,
      explanation: '同じキューを通る依頼に共通の設定です。',
    },
    {
      id: 'slot2',
      category: '実行の許可',
      prompt: 'ジョブ起動 API が照合する呼び出し元は【　】です。',
      choices: ['ジョブの実行用 SA', '起動用 SA', 'Scheduler のサービスエージェント'],
      answerIndex: 1,
      explanation: '起動用 SA に対象ジョブの Invoker を付けます。実行中の保存権限は別です。',
    },
  ],
};

export const WEEK03_LESSONS: LessonData[] = [
  {
    id: 'w03-p0',
    week: 3,
    part: 0,
    domain: '全体マップ',
    estimatedMinutes: 5,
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
    shortTitle: '一件の依頼を追う',
    title: '依頼42に、どの返品期限で答える？',
    tagline: '受付時は14日。回答を作る前に30日へ改訂されたら、何を手掛かりにする？',
    visualTypeLabel: '一件の依頼を追う',
    story: {
      episodeLabel: '第3週・0',
      hookTitle: '夜間の改訂をまたぐ問い合わせ',
      request:
        '午前1時59分、社内マニュアルに返品期限の問い合わせが届きました。詳しい回答の作成には数分かかります。',
      goal: '担当者には受付番号をすぐ返し、受け付けた時点の公開規約で回答します。',
      challenge:
        '午前2時に改訂作業が始まります。受付と回答を別のプログラムに分けると、どこに何を残す必要があるでしょう。',
      nextBridge: {
        nextLessonId: 'w03-p1',
        nextLabel: 'Cloud Storage と世代',
        teaser: '同じ manual.json を上書きしたのに、14日と30日の両方を読めるのはなぜ？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '受付番号があっても、規約の版は決まらない',
        body: '番号42は「どの依頼か」を識別します。後からその番号だけを見ても、当時の規約は分かりません。そこで受付サービスが Firestore の公開版を一度読みます。この読み取りを、どの版を使うか決める時点とします。\n本文の保存場所と版番号を番号42と一緒に Cloud Tasks に渡します。キューは処理を待つ依頼の置き場です。登録に成功したら、受付は HTTP 202 と番号を返せます。配信は独立して進むので、利用者が202を受け取るより先に作業が始まることもあります。',
      },
      {
        heading: '同じ Cloud Run でも、待っている相手が違う',
        body: 'キューは指定した URL に依頼を送り、応答を待ちます。受け手は HTTP に応答する Cloud Run サービスです。ここではこのサービスをワーカーと呼びます。ワーカーは指定版を Cloud Storage から読み、回答を Firestore の answers/42 に保存します。利用者は後で受付サービスを通じて自分の結果を照会します。\n一方、毎晩の改訂は時計が起点です。Cloud Scheduler が起動 API に依頼し、Cloud Run ジョブが作業を終えると終了します。改訂が失敗しても、検証中の版を公開しなければ問い合わせは続けられます。',
      },
      {
        heading: '受付の途中で止まったら',
        body: '登録前に202を返して受付が停止すると、番号だけが残ってしまいます。逆に、登録成功後に利用者への返事だけが失われることもあります。利用者が同じ操作を再送できるよう、初回送信前に一意な依頼IDを決め、再送時はそのIDと元の内容を照合します。図の42は短くした例です。',
      },
    ],
    examQuiz: {
      title: '同じ回答を再現できる引き継ぎ',
      scenario:
        '午前9時の依頼を午後に処理します。途中で二度公開版が変わります。各版の本文は保存済みです。受付時の内容で答えるには？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '番号と公開版の文書名だけを渡す。',
          correct: false,
          rationale: '同じ文書名でも中身は更新されます。午後に読み直すと別の版が選ばれます。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '受付で公開版の保存場所と世代を読み、番号と一緒に渡す。',
          correct: true,
          rationale:
            '受付で決めた世代を後から指定できます。番号は回答の照合に使い、世代は本文の特定に使います。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '受付時刻を渡し、直前に保存されたファイルを選ぶ。',
          correct: false,
          rationale:
            '保存済みでも未承認の原稿があり得ます。公開履歴を別に記録しない限り、保存時刻だけでは判定できません。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '同じ回答を再現できる引き継ぎ',
      answer: '受付で決めた世代を後から指定できます。番号は回答の照合に使い、世代は本文の特定に使います。',
    },
    labPredictionPrompt:
      '第3週の 4 単元を通して、ダミーファイルの版管理と非同期再試行でどの挙動を自分の目で確かめたいか？',
    labGuide: WEEK03_CORE_LAB_GUIDE,
  },
  {
    id: 'w03-p1',
    week: 3,
    part: 1,
    domain: '版管理・保管',
    estimatedMinutes: 8,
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
    shortTitle: 'Cloud Storage と世代',
    title: '原稿の保存と公開を分ける',
    tagline: '同じ manual.json を上書きしたのに、14日と30日の両方を読めるのはなぜ？',
    visualTypeLabel: 'Cloud Storage と世代',
    story: {
      episodeLabel: '第3週・1',
      hookTitle: '30日版はまだ審査中',
      request: '返品期限を書き換えた原稿が届きました。審査に通るまでは14日版を使います。',
      goal: '旧版を使う依頼が残っていても、次の原稿を準備できるようにします。',
      challenge: '同じファイル名を使い続けると、どの読み方が先に30日を返すでしょう。',
      nextBridge: {
        nextLessonId: 'w03-p2',
        nextLabel: 'Firestore と公開判定',
        teaser: '二人とも検証に合格したのに、後から公開した方が古くなるのはなぜ？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '名前だけで読むと何が選ばれるか',
        body: 'Cloud Storage の保存単位をオブジェクト、その入れ物をバケットと呼びます。同じバケット内の同じ名前に内容を書き込むと、新しい世代番号（generation）が付きます。図の101、102は説明用です。実際の番号を足し算で予想せず、保存時の値を取得します。\n版管理（Object Versioning）を有効にしてから上書きすると、古い世代は非現行版として残ります。名前だけなら現行版、名前と世代なら指定した版を読みます。メタデータだけの変更では、その世代の metageneration が変わります。',
      },
      {
        heading: '古い番号が手元にあっても、本体は必要',
        body: '非現行版にも保管費がかかります。ライフサイクル規則は条件に合う版を非同期に削除します。滞留・再試行・再調査に必要な期間は旧版を残し、進行中の依頼が参照する版も確認してください。世代番号に削除を止める力はありません。\nSoft Delete は削除したデータを復元するための猶予です。新規バケットでは通常7日ですが、実際の設定を確認します。論理削除中の版は通常の読み取りに使えません。復元後は新しい世代を確認し、依頼との対応を取り直します。完全に失われた版を最新版で代用すると別の回答になります。',
      },
      {
        heading: '上書きを許す条件を付ける',
        body: '現行版がない場合だけ作るなら ifGenerationMatch=0、読んだ世代がまだ現行の場合だけ更新するならその番号を指定します。競合して条件が外れると 412 が返ります。別の人の変更を読み直し、書き直してよいか判断します。',
      },
      {
        heading: '本文と索引を一組にする',
        body: '一つのオブジェクトの置き換えは一度に見えても、二つのファイルは別々に完成します。改訂ごとの新しい名前で一式を保存し、一覧ファイル（マニフェスト）に各ファイルの名前と世代を記録します。検証後に一覧への参照を一度で切り替えます。改訂ごとに名前が違えば、同名の世代数を数える規則では古い一式を掃除できません。',
      },
    ],
    examQuiz: {
      title: '旧版を何組残せるか',
      scenario:
        '毎晩 r1/、r2/ のように別々の名前で本文と索引を作ります。公開中と直前の2組を復旧用に残し、処理中の参照も壊したくありません。',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: 'すべての名前に numNewerVersions=3 を指定する。',
          correct: false,
          rationale: '別名で保存した r2 は、r1 と同名の新世代には数えられません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '作成から3日後に必ず消す。',
          correct: false,
          rationale: '公開に失敗した日や、処理が長引いた日を考えると、日数だけでは必要な組を判別できません。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '公開履歴と処理中の参照を調べ、保護対象から外れた組だけを削除する。',
          correct: true,
          rationale:
            '公開した順と依頼の参照先を使うと未公開の原稿を区別できます。削除中はその版への新規参照を防ぎ、削除前にも照合します。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '旧版を何組残せるか',
      answer:
        '公開した順と依頼の参照先を使うと未公開の原稿を区別できます。削除中はその版への新規参照を防ぎ、削除前にも照合します。',
    },
    labPredictionPrompt:
      '同じオブジェクト名へ `v1` → `v2` を上書きしたあと、`v1` の `generation` 指定で読み出すと何が返り、ライフサイクルを設定しないと保管費はどうなるか？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：バケットのバージョニングを ON にして `manual.json` を `v1` → `v2` と 2 回コピーしたあと、`gcp storage ls --all-versions "$URI"` で何世代確認できますか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：すでに存在するオブジェクトに対して `if-generation-match=0` を付けて再アップロードすると、上書き成功するか、エラーで止まるか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：オブジェクトのメタデータ（例：`Cache-Control`）だけを更新したとき、`generation` と `metageneration` のどちらが増えるか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
      ],
    },
  },
  {
    id: 'w03-p2',
    week: 3,
    part: 2,
    domain: '状態・参照',
    estimatedMinutes: 8,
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
    shortTitle: 'Firestore と公開判定',
    title: '公開版を古い原稿に戻さない',
    tagline: '二人とも検証に合格したのに、後から公開した方が古くなるのはなぜ？',
    visualTypeLabel: 'Firestore と公開判定',
    story: {
      episodeLabel: '第3週・2',
      hookTitle: '改訂の順番と完成の順番が違う',
      request: '担当Aが r2 を準備している間に、担当Bが緊急修正 r3 を作りました。',
      goal: '新しい改訂を優先し、承認された切り戻し以外では古い規約に戻さないようにします。',
      challenge: '両者とも作業開始時には r1 が公開中でした。いつ、何を読み直せばよいでしょう。',
      nextBridge: {
        nextLessonId: 'w03-p3',
        nextLabel: 'Cloud Tasks と再配信',
        teaser: '回答が保存された直後に通信が切れました。もう一度届いた依頼をどう扱う？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '二つの文書を読み分ける',
        body: 'Firestore は名前の付いた項目をまとめた文書を保存します。たとえば pointers/active_snapshot は pointers コレクションの中の一つの文書です。ここに公開中の改訂番号、一覧ファイルの場所と世代を持たせます。文書は最大1 MiB。数十 MB の本文は Cloud Storage に置きます。\nanswers/42 は別の文書です。42番の回答と使用した版を残します。次の人が読む公開版を変えても、先の人に何と答えたかは残ります。リビジョン名や保存時刻とは別に、業務上の改訂順を表す番号を決めます。',
      },
      {
        heading: '比較と書き込みを一つの判断にする',
        body: '「r1のままだ」と読んだ直後に他の担当者が r3 を書けるなら、確認と書き込みを別にしても競合は残ります。Firestore のトランザクション内で公開文書を読み、候補の改訂番号が大きいときだけ参照を更新します。後から調査できるよう、同じトランザクションで公開履歴も別の文書に記録します。\n競合時は SDK が処理をやり直すことがあります。毎回読み直して比較し、再試行の上限で失敗したら未公開として扱います。無条件の更新をトランザクションに入れるだけでは、古い候補も通ってしまいます。',
      },
      {
        heading: '何をやり直せるか',
        body: 'Firestore のトランザクションが取り消せるのは、その中のデータベース更新です。外部への通知は取り消せません。通知の予定だけを同時に保存し、別の処理が確定後に送ります。再送時の重複は次の単元で扱います。',
      },
      {
        heading: '期限を過ぎたロックが残っていたら',
        body: 'リースは「この担当がこの時刻まで作業できる」という期限付きの記録です。TTL は期限後の文書を通常24時間以内に掃除します。期限直後はまだ読めるため、引き継ぎ時は有効期限を比較し、確定時にも有効期限・所有者・取得ごとに変わる番号を確認します。期限切れの旧担当が後から完了を書き込むのを防ぐためです。',
      },
    ],
    examQuiz: {
      title: '二人の審査員が同じ文書を更新する',
      scenario:
        '審査員が改訂7を承認した直後、別の端末から改訂6の承認処理が再開されます。通常の公開は改訂順に進めます。',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '確定処理の中で公開中の番号を読み、候補が新しい場合だけ更新する。',
          correct: true,
          rationale:
            '改訂7が既に確定していれば6を見送れます。競合して処理が再実行されても同じ条件を検査できます。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '先に読み取った番号を使い、書き込みだけをトランザクションにする。',
          correct: false,
          rationale: '開いていた画面の値は既に古いかもしれません。競合判定に必要な読み取りを処理に含めます。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '完了時刻が後の処理を採用する。',
          correct: false,
          rationale: '審査の遅れを改訂の新しさと取り違えます。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '二人の審査員が同じ文書を更新する',
      answer: '改訂7が既に確定していれば6を見送れます。競合して処理が再実行されても同じ条件を検査できます。',
    },
    labPredictionPrompt:
      'Cloud Storage の新世代を書き込む前に Firestore の参照ポインタを更新すると何が起きるか？また TTL 期限切れ直後のドキュメントはクエリで見えるか？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：Firestore データベースを `asia-northeast1`（Native mode）で作ったあと、別リージョンへ移動したくなったら設定変更だけで移せるか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：Firestore のドキュメントに `expiresAt` を現在時刻の 1 分後に設定して TTL を有効にした場合、1 分 10 秒後に `get()` するとどうなるか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：GCS 側のスナップショットファイルが揃う前に Firestore の最新版ポインタを書き換えた場合、並行稼働中の検索 API には何が起きるか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
      ],
    },
  },
  {
    id: 'w03-p3',
    week: 3,
    part: 3,
    domain: '非同期・冪等性',
    estimatedMinutes: 9,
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
      {
        label: 'キューの試行ログ',
        url: 'https://docs.cloud.google.com/tasks/docs/monitor',
      },
      { label: '重複実行と配信の遅延', url: 'https://docs.cloud.google.com/tasks/docs/common-pitfalls' },
      {
        label: '試行回数と再試行期間',
        url: 'https://docs.cloud.google.com/tasks/docs/reference/rest/v2/RetryConfig',
      },
    ],
    ankiCardIds: ['pca-w03-009', 'pca-w03-010', 'pca-w03-011', 'pca-w03-012'],
    shortTitle: 'Cloud Tasks と再配信',
    title: '一度の依頼が二度届く理由',
    tagline: '回答が保存された直後に通信が切れました。もう一度届いた依頼をどう扱う？',
    visualTypeLabel: 'Cloud Tasks と再配信',
    story: {
      episodeLabel: '第3週・3',
      hookTitle: '回答は1件、配信記録は2件',
      request: '依頼42は一度しか登録していません。それでもワーカーに同じ依頼が届きました。',
      goal: '同じ操作を繰り返しても最終結果が変わらない、冪等な処理にします。',
      challenge: 'キューに見える成功と、データベースに残る成功の間で、何が起きたのでしょう。',
      nextBridge: {
        nextLessonId: 'w03-p4',
        nextLabel: 'Scheduler と実行時間',
        teaser: '起動の成功が記録されているのに、まだ改訂版が公開されないのはなぜ？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '同じ名前が効くのは、登録するとき',
        body: '同じキューへ同名タスクを続けて登録すると、重複検出期間内は ALREADY_EXISTS になります。既に登録された一つのタスクを配り直すときに、新規登録は行いません。\nHTTP 宛ての Cloud Tasks は期限内に 2xx（200〜299）を受けると成功扱いにします。受付が利用者へ返す202と違い、ワーカーがキューに202を返せばキューは成功として終えられます。未保存の作業を残して返すと、途中停止時に回収できません。',
      },
      {
        heading: '二人が同時に「まだない」と読める',
        body: 'まず読む、次に保存する、という二段階では二人とも未処理と判定できます。回答の保存自体が目的なら、同じ依頼IDの文書を「存在しない場合だけ新規作成」します。片方だけが成功します。衝突したら元の依頼と保存済みの結果が一致するか確かめてから成功を返します。これは計算自体が一度で済む保証ではありません。',
      },
      {
        heading: '外部の通知先に届いたか分からない場合',
        body: '送信後、完了を書き込む直前に停止すると、再送してよいか手元の記録だけでは分かりません。先に完了と書けば送信前の停止で未送信になります。\n調査結果、通知の内容、送信キーを保存します。宛先が同時に届いた要求も一件にまとめるなら、その保証期間内は同じ冪等キー・同じ内容で再送できます。\n保証がないときや期限が過ぎたときは、先方の履歴を照合します。二人が同時に「未配信」と読めるので、送信者を一人に絞ります。未配信で、先の試行も後から成立しないと確認できたときだけ再送します。不明なら保留します。',
      },
      {
        heading: 'やり直すほど混むとき',
        body: '初回を含む試行回数や再試行期間、待ち時間をキューで設定します。400 も失敗になるので、直らない入力は理由を安全に記録して隔離し、記録に成功したら 2xx で終える設計もあります。\n毎秒の配信率と同時に応答を待つ件数は別の制限です。配信率には短い集中もあり得ます。特定のURLに仕事を割り当てて流量を制御するなら Cloud Tasks、独立した複数の購読者に同じ出来事を知らせるなら Pub/Sub を検討します。',
      },
    ],
    examQuiz: {
      title: 'メールが二通届く事故を防ぐ',
      scenario:
        '通知先は同一キーの再送を24時間まとめて扱えます。送信を試み、応答を受け取る前に接続が切れ、10分後に再配信されました。',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '二度目の配信に新しい送信キーを振る。',
          correct: false,
          rationale: '宛先には新しい依頼に見えます。配信試行ごとに番号を変えると重複を検出できません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '元の送信予定を確認し、同じ内容とキーで宛先に再送する。',
          correct: true,
          rationale:
            '宛先の保証期間内なので、初回の成否にかかわらず同じ通知として扱えます。返された結果を記録します。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: 'タイムアウトした時点で送信済みにする。',
          correct: false,
          rationale: '宛先へ届く前に切れた可能性もあります。記録だけを進めると通知を失います。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: 'メールが二通届く事故を防ぐ',
      answer:
        '宛先の保証期間内なので、初回の成否にかかわらず同じ通知として扱えます。返された結果を記録します。',
    },
    labPredictionPrompt:
      '依頼 ID から一意に決まるタスク名を付けた 1 件のタスクで、ワーカーが初回処理後に `500` を返したとき、Cloud Tasks と Firestore の状態はどう推移するか？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：同じタスク名 `deliver-req-20261201-001` で `gcloud tasks create-http-task` を連続 2 回実行すると、2 回目は何エラーで返るか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-2',
          question:
            '入口の権限は反映済みです。初回の記録後に500を返し、次で204を返すと、配信回数と文書数はそれぞれいくつになりますか。',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：ワーカーが入力ミスに対して `400 Bad Request` を返した場合、Cloud Tasks はそこで再試行を止めるか、それとも再試行を続けるか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
      ],
    },
  },
  {
    id: 'w03-p4',
    week: 3,
    part: 4,
    domain: '定期起動',
    estimatedMinutes: 8,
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
      {
        label: 'ジョブのタスク制限時間',
        url: 'https://docs.cloud.google.com/run/docs/configuring/task-timeout',
      },
      {
        label: '起動 API の応答',
        url: 'https://docs.cloud.google.com/run/docs/reference/rest/v2/projects.locations.jobs/run',
      },
    ],
    ankiCardIds: ['pca-w03-013', 'pca-w03-014', 'pca-w03-015', 'pca-w03-016'],
    shortTitle: 'Scheduler と実行時間',
    title: '時計が待つのはどの処理か',
    tagline: '起動の成功が記録されているのに、まだ改訂版が公開されないのはなぜ？',
    visualTypeLabel: 'Scheduler と実行時間',
    story: {
      episodeLabel: '第3週・4',
      hookTitle: '午前2時の成功通知',
      request: '毎晩2時に索引を作り直します。今朝は起動が成功した直後も、昨日の版が公開されたままでした。',
      goal: '起動の受付、実行の終了、公開の確定を別々に確認します。',
      challenge: '更新頻度を上げたとき、前の作業を待つのは誰でしょう。',
      nextBridge: {
        nextLessonId: 'w04-p0',
        nextLabel: '二つの権限と全体像',
        teaser: 'ワーカーを呼ぶ権限は付けました。それでも規約を読めないとき、次に何を確かめる？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '午前2時はどこの時計か',
        body: 'cron 式は左から分・時・日・月・曜日です。0 2 * * * は毎日2時。既定の UTC は日本より9時間遅く、そのままなら日本時間11時です。毎日午前2時に動かすには Asia/Tokyo を指定します。図では重なりを見るため、間隔を10分に短縮しました。Cloud Run ジョブのタスクごとの制限時間は既定10分です。18分かかる単一タスクには余裕を持って25分を設定します。',
      },
      {
        heading: '起動する相手を URL で確かめる',
        body: 'Google のジョブ起動 API（run.googleapis.com の :run）へは OAuth アクセストークンを送ります。引数の上書きなしで実行する場合、起動用サービスアカウントに対象ジョブの roles/run.invoker を付けます。実行中に保存先を使う権限はジョブの実行用アカウントに渡します。\n非公開の Cloud Run サービス URL に送る場合は、対象サービスを宛先とした OIDC ID トークンを使います。ラボで試すのはこちらです。両方とも、設定者には起動用アカウントを割り当てる actAs 権限が必要です。',
      },
      {
        heading: '三つの終了時刻を記録する',
        body: '同じ Scheduler ジョブの通常の定期実行では、前の HTTP 応答を待つ間、次の呼び出しを開始しません。ただし起動 API は長い作業を追跡する Operation を返します。HTTP の応答を受けた時点で、実際のジョブはまだ動けます。\nScheduler の試行履歴、Cloud Run の実行結果、Firestore の公開版を順番に照合します。HTTP の待ち時間を延ばしても、既に返った応答の先までは待てません。',
      },
      {
        heading: '重複起動と再試行に備える',
        body: '起動が重なると困るなら、実行開始時に共有のリースを取り、確定時にも所有権を確認します。同じ予定回の重複には対象日などの業務キーを使います。異なる予定回も並行させたくないなら、予定日別のキーだけでは防げません。個々の依頼を一度だけ将来に予約する用途には Cloud Tasks の scheduleTime が使えます。',
      },
    ],
    examQuiz: {
      title: '午前6時に間に合わない',
      scenario:
        '起動 API は毎朝5時に成功し、5時40分に Cloud Run の実行も正常終了しました。公開履歴と、受付が読んだ版は記録済みです。6時の新規問い合わせで旧版が使われます。次に何を見る？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: 'Scheduler のタイムゾーンを変える。',
          correct: false,
          rationale: '実際の起動時刻が既に合っています。時刻をずらしても公開された版は分かりません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: 'API の応答待ちを60分に延ばす。',
          correct: false,
          rationale: '起動受付は返っています。待ち時間の変更で公開結果は検証できません。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '公開文書の改訂番号と更新履歴、受付が読んだ版を突き合わせる。',
          correct: true,
          rationale: '公開条件で更新を見送ったのか、受付が古い値を使ったのかを分けられます。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '午前6時に間に合わない',
      answer: '公開条件で更新を見送ったのか、受付が古い値を使ったのかを分けられます。',
    },
    labPredictionPrompt:
      'Cloud Scheduler で `Asia/Tokyo` 指定と既定 UTC の差、およびテスト後の `pause` / `delete` を忘れた場合のリスクは何か？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：非公開 Cloud Run サービスを叩く Cloud Scheduler ジョブを作るとき、設定を実行する開発者アカウント自身に起動用 SA に対するどの IAM 権限が必要になるか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：Cloud Run ジョブの `:run` API を Cloud Scheduler から叩くとき、認証オプションは `--oidc-service-account-email` と `--oauth-service-account-email` のどちらを選ぶか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：個人サンドボックスで実験したあと、Cloud Scheduler ジョブを `pause` も `delete` もせず放置すると何が起きるか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
      ],
    },
  },
];
