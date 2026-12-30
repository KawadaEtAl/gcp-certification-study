import type { LabGuideData, LessonData } from '../types';

const WEEK03_CORE_LAB_GUIDE: LabGuideData = {
  title: '第3週ラボ：GCS の版管理・Firestore の参照先分離・Cloud Tasks の再試行と冪等性を実測する',
  sandboxSummary:
    '同じ Bash セッションのまま、個人用のサンドボックスプロジェクトだけで実施します。このラボでは「世代指定の読み取り」「完了記録の作成（冪等性）」「Cloud Scheduler によるサービス呼び出し」の 3 つを独立して検証するため、全体図にある受付アプリや夜間ジョブ本体は作成しません。API の有効化やデータ保管には少額の費用が発生する場合があります。途中でコマンドが失敗したらそこで止め、作成済みのリソース名を控えたうえで原因を確認してください。',
  predictions: [
    {
      id: 'pred-1',
      question:
        '予測 1：バケットでオブジェクトバージョニングを有効化し、同じ名前 `snapshots/manual.json` を `v1` → `v2` へ上書きしたあと、Firestore の参照ポインタを `v1` の `generation` に向けたまま読み出すと、どの内容が返りますか？また Soft Delete（既定 7 日）との違いは何ですか？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
    {
      id: 'pred-2',
      question:
        '予測 2：Cloud Tasks で依頼 ID から一意に決まる固定のタスク名を付けて投入した 1 件のタスクに対し、ワーカーが処理を終えた直後にタイムアウト（または `500`）を返した場合、Cloud Tasks は再試行しますか？タスク名の重複チェックだけで二重処理を防げますか？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
    {
      id: 'pred-3',
      question:
        '予測 3：Cloud Scheduler で `--time-zone` を省略して `0 2 * * *` を登録すると、日本時間の何時に実行されますか？また非公開の Cloud Run サービスと Cloud Run ジョブ起動 API では、認証トークンの指定がどう違いますか？',
      placeholder: '先に予想を書き、観測した結果と違う点を追記する',
    },
  ],
  handDrawTheme:
    '図を見ずに、受付・キュー（Cloud Tasks）・ワーカー・回答の保存先（Firestore）の 4 つを紙に描きます。依頼 42 が固定した世代番号と、応答が失われた地点を書き込み、再配信の矢印までつないでください。',
  handDrawChecklist: [
    '利用者へ返す `202` と、キューへ返す `204` の矢印の向きと相手が合っていますか？',
    '同じ依頼 ID が 2 回届いたとき、どの 1 操作で 2 件目の保存を防いでいますか？',
  ],
  minimalCommands: [
    {
      title: '1. API 有効化とバケットの版管理・ライフサイクル設定（実機制約に注意）',
      purpose:
        'まず個人サンドボックスのプロジェクトと請求先を確認し、ラボ専用のバケットを作成します。以降のコマンドはすべて同じ Cloud Shell または Bash セッションで実行してください。',
      command:
        '# 自分の個人サンドボックスのプロジェクト ID に置き換える\nPROJECT=\'YOUR-SANDBOX-PROJECT-ID\'\ngcp() { gcloud --project="$PROJECT" "$@"; }\ngcp billing projects describe "$PROJECT"\ngcp projects describe "$PROJECT" --format=\'table(projectId,name)\'\n# 表示されたプロジェクトと請求先を確認してから、次の行へ進む\n\nREGION=asia-northeast1\nSUFFIX=$(date -u +%Y%m%d%H%M%S)\nBUCKET="$PROJECT-w3-$SUFFIX"\nDB="week03-$SUFFIX"\nSERVICE="w3-worker-$SUFFIX"\nQUEUE="w3-delivery-$SUFFIX"\nSCHEDULE="w3-trigger-$SUFFIX"\nWORKDIR=$(mktemp -d "${TMPDIR:-/tmp}/w3.XXXXXXXX")\n\ngcp services enable storage.googleapis.com firestore.googleapis.com \\\n  cloudtasks.googleapis.com cloudscheduler.googleapis.com run.googleapis.com \\\n  cloudbuild.googleapis.com artifactregistry.googleapis.com iam.googleapis.com\n\ngcp storage buckets create "gs://$BUCKET" \\\n  --location="$REGION" --uniform-bucket-level-access --public-access-prevention\ngcp storage buckets update "gs://$BUCKET" --versioning\ngcp storage buckets describe "gs://$BUCKET"\n\ncat > "$WORKDIR/lifecycle.json" <<\'EOF\'\n{\n  "rule": [{\n    "action": {"type": "Delete"},\n    "condition": {"isLive": false, "numNewerVersions": 3}\n  }]\n}\nEOF\ngcp storage buckets update "gs://$BUCKET" --lifecycle-file="$WORKDIR/lifecycle.json"',
      observe:
        '新しいバケットの設定表示で、版管理（`versioning`）と Soft Delete の保持期間がそれぞれ別枠で設定されていることを確認します。\nバケット設定の反映を待つため、版管理を有効にしてからオブジェクトを上書き・削除するまでは 30 秒以上空けてください。`numNewerVersions: 3` は現行版も含めて自分より新しい世代が 3 つ以上になった非現行版に一致し、実際の削除は非同期で行われます。',
      scopeNote: '端末で変数を定義し、GCP にバケットを作成',
    },
    {
      title: '2. ダミーファイルを 2 世代作り、Firestore の参照先と分ける',
      purpose:
        '同じオブジェクト名で `v1`、`v2` を順に上書き保存したうえで、Firestore の `pointers/active_snapshot` ドキュメントに `v1` の URI と世代番号を記録します。バケット名などの変数は前の手順からそのまま引き継ぎます。',
      command:
        '# 版管理を有効にしてから 30 秒以上経過したことを確認\nURI="gs://$BUCKET/snapshots/manual.json"\nprintf \'%s\\n\' \'{"version":"v1","body":"返品期限は14日"}\' > "$WORKDIR/manual.json"\ngcp storage cp "$WORKDIR/manual.json" "$URI"\nV1=$(gcp storage objects describe "$URI" --format=\'value(generation)\')\nprintf \'%s\\n\' \'{"version":"v2","body":"返品期限は30日"}\' > "$WORKDIR/manual.json"\ngcp storage cp "$WORKDIR/manual.json" "$URI"\ngcp storage ls --all-versions "$URI"\n\ngcp firestore databases create --database="$DB" --location="$REGION" --type=firestore-native\nDOCS="https://firestore.googleapis.com/v1/projects/$PROJECT/databases/$DB/documents"\nPOINTER="$DOCS/pointers/active_snapshot"\nfirestore() {\n  curl --fail --silent --show-error \\\n    -H "Authorization: Bearer $(gcp auth print-access-token)" "$@"\n}\nprintf \'{"fields":{"gcsUri":{"stringValue":"%s"},"generation":{"stringValue":"%s"}}}\\n\' \\\n  "$URI" "$V1" > "$WORKDIR/pointer.json"\nfirestore -X PATCH -H \'Content-Type: application/json\' \\\n  --data-binary "@$WORKDIR/pointer.json" "$POINTER"\n\n# Firestore から参照先を取得し、世代指定あり／なしで結果を比較\nfirestore "$POINTER" > "$WORKDIR/current.json"\nPINNED_URI=$(python3 -c \\\n  \'import json,sys; print(json.load(sys.stdin)["fields"]["gcsUri"]["stringValue"])\' \\\n  < "$WORKDIR/current.json")\nPINNED_GEN=$(python3 -c \\\n  \'import json,sys; print(json.load(sys.stdin)["fields"]["generation"]["stringValue"])\' \\\n  < "$WORKDIR/current.json")\ngcp storage cat "$PINNED_URI#$PINNED_GEN"\ngcp storage cat "$URI"',
      observe:
        'オブジェクト名だけで読むと最新の `v2`（「返品期限は30日」）が返り、Firestore が指す `#generation` を付けて読むと `v1`（「返品期限は14日」）を読み分けられることを確認します。\nこの手順ではラボ専用の Firestore データベースを作成し、`gcloud` でログイン中の自分のアカウント権限でアクセスしています。',
      scopeNote: '端末で JSON を作成し、GCP へ保存して読み分けを確認',
    },
    {
      title: '3. ワーカー用と起動用のサービスアカウントを準備する',
      purpose:
        'タスクやスケジューラから呼び出す「起動用 SA」と、ワーカーが Firestore に書き込む「実行時 SA」を分けて作成します。個人サンドボックスの管理権限を持つユーザーで実行してください。',
      command:
        'RUNTIME="w3-runtime-$SUFFIX"\nTASKS_CALLER="w3-tasks-$SUFFIX"\nSCHEDULER_CALLER="w3-clock-$SUFFIX"\nfor ID in "$RUNTIME" "$TASKS_CALLER" "$SCHEDULER_CALLER"; do\n  gcp iam service-accounts create "$ID"\ndone\nRUNTIME_SA="$RUNTIME@$PROJECT.iam.gserviceaccount.com"\nTASKS_SA="$TASKS_CALLER@$PROJECT.iam.gserviceaccount.com"\nSCHEDULER_SA="$SCHEDULER_CALLER@$PROJECT.iam.gserviceaccount.com"\nOPERATOR=$(gcloud config get-value account)\nNUMBER=$(gcp projects describe "$PROJECT" --format=\'value(projectNumber)\')\nTASKS_AGENT="service-$NUMBER@gcp-sa-cloudtasks.iam.gserviceaccount.com"\n\nfor SA in "$RUNTIME_SA" "$TASKS_SA" "$SCHEDULER_SA"; do\n  gcp iam service-accounts add-iam-policy-binding "$SA" \\\n    --member="user:$OPERATOR" --role=roles/iam.serviceAccountUser\ndone\ngcp iam service-accounts add-iam-policy-binding "$TASKS_SA" \\\n  --member="serviceAccount:$TASKS_AGENT" --role=roles/iam.serviceAccountUser\ngcp projects add-iam-policy-binding "$PROJECT" \\\n  --member="serviceAccount:$RUNTIME_SA" --role=roles/datastore.user',
      observe:
        '各サービスアカウントをリソースに割り当てる操作者には `roles/iam.serviceAccountUser`（`actAs`）が必要です。また、Cloud Tasks のサービスエージェントにも起動用 SA に対する `roles/iam.serviceAccountUser` を付与します。\nもし `403` が出た場合は、API 有効化に伴ってサービスエージェントが生成されたかと、IAM の反映が完了しているかを確認してください。',
      scopeNote: 'GCP の IAM（SA と権限）を設定',
    },
    {
      title: '4. 初回だけ完了記録の直後に 500 を返すワーカーを作る',
      purpose:
        'ラボ専用の非公開 Cloud Run サービスをデプロイします。Firestore で同じ依頼 ID をドキュメント ID にして新規作成（`create`）できるのは 1 回だけなので、その書き込みを完了記録として二重処理を防ぎます。',
      command:
        'mkdir -p "$WORKDIR/worker"\ncat > "$WORKDIR/worker/requirements.txt" <<\'EOF\'\nFlask\ngoogle-cloud-firestore\ngunicorn\nEOF\ncat > "$WORKDIR/worker/Procfile" <<\'EOF\'\nweb: gunicorn --bind :$PORT main:app\nEOF\ncat > "$WORKDIR/worker/main.py" <<\'PY\'\nimport os\nimport re\n\nfrom flask import Flask, request\nfrom google.api_core.exceptions import Conflict\nfrom google.cloud import firestore\n\napp = Flask(__name__)\ndb = firestore.Client(project=os.environ["LAB_PROJECT"], database=os.environ["LAB_DB"])\n\n\n@app.post("/worker/deliver")\ndef deliver():\n    payload = request.get_json(silent=True)\n    request_id = payload.get("requestId") if isinstance(payload, dict) else None\n    if not isinstance(request_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,100}", request_id):\n        return "invalid requestId", 400\n\n    receipt = db.collection("lab_receipts").document(request_id)\n    try:\n        receipt.create({"requestId": request_id, "finishedAt": firestore.SERVER_TIMESTAMP})\n    except Conflict:\n        print(f"{request_id} already_recorded 204", flush=True)\n        return "", 204\n\n    # The durable write succeeded. Simulate failure before acknowledgement.\n    print(f"{request_id} recorded_then_failed 500", flush=True)\n    return "simulated failure after recording", 500\n\n\n@app.post("/internal/trigger")\ndef trigger():\n    print("scheduler_trigger_received", flush=True)\n    return "", 204\nPY\n\ngcp run deploy "$SERVICE" --source="$WORKDIR/worker" --region="$REGION" \\\n  --service-account="$RUNTIME_SA" --no-allow-unauthenticated \\\n  --set-env-vars="LAB_DB=$DB,LAB_PROJECT=$PROJECT"\nURL=$(gcp run services describe "$SERVICE" --region="$REGION" --format=\'value(status.url)\')\nfor SA in "$TASKS_SA" "$SCHEDULER_SA"; do\n  gcp run services add-iam-policy-binding "$SERVICE" --region="$REGION" \\\n    --member="serviceAccount:$SA" --role=roles/run.invoker\ndone',
      observe:
        'ソースからのデプロイには、第2週でも確認したビルド用主体への `roles/run.builder` が必要です。デプロイ後は、実行時 SA が Firestore 書き込み権限を持ち、起動用 SA がこのサービスの呼び出し権限（`roles/run.invoker`）を持つ分離構成になります。\nなおこのラボ用ワーカーは、依頼 ID だけを受け取って新規作成の成否を試す最小構成です。依頼本文や版も受け取る本番設計では、既存記録と内容が一致するかも照合します（ここでは外部通知や規約本文の読み取りは行いません）。',
      scopeNote: '端末でコードを作成し、GCP へデプロイ',
    },
    {
      title: '5. Cloud Tasks で再試行・二重登録・完了記録の数を比較する',
      purpose:
        'Cloud Run のサービス URL を OIDC の `audience` に指定してタスクを投入します。初回は完了記録の直後に `500` を返し、再配信時に既存記録を確認して `204` で終える動きを実測します。',
      command:
        'gcp tasks queues create "$QUEUE" --location="$REGION" \\\n  --max-dispatches-per-second=2 --max-concurrent-dispatches=2 \\\n  --max-attempts=3 --max-retry-duration=0s --min-backoff=5s --log-sampling-ratio=1\ngcp tasks queues describe "$QUEUE" --location="$REGION"\n\nREQUEST_ID="req-$SUFFIX"\nenqueue() {\n  gcp tasks create-http-task "deliver-$REQUEST_ID" \\\n    --queue="$QUEUE" --location="$REGION" --method=POST \\\n    --url="$URL/worker/deliver" \\\n    --oidc-service-account-email="$TASKS_SA" --oidc-token-audience="$URL" \\\n    --header=\'Content-Type: application/json\' \\\n    --body-content="{\\"requestId\\":\\"$REQUEST_ID\\"}"\n}\nenqueue\nenqueue  # ALREADY_EXISTS は想定どおり\nsleep 15\ngcp logging read "resource.type=\\"cloud_tasks_queue\\" AND resource.labels.queue_id=\\"$QUEUE\\"" --order=asc --limit=50 --format="yaml(timestamp,jsonPayload)"\ngcp run services logs read "$SERVICE" --region="$REGION" --limit=20\nfirestore "$DOCS/lab_receipts/$REQUEST_ID"',
      observe:
        '直後の同名タスク投入は `ALREADY_EXISTS` で拒否されます。初回の配信で記録を作った直後に `recorded_then_failed 500`、再配信では `already_recorded 204` がログに出るのが目印です。Firestore ドキュメントの `createTime` と `updateTime` が初回のまま 1 件分であることも見比べます。\nキューのログは `--log-sampling-ratio=1` で全件出力しています。同じタスク名の送信記録（`AttemptDispatch`）だけを配信回数として数え、応答記録（`AttemptResponse`）と照合してください（作成や応答の行は配信回数に足しません）。ログ反映が遅いときは末尾 3 行だけ再実行し、欠けが残る場合は総数を未確定として扱います。\nもし IAM 反映前の `403` が試行上限（`maxAttempts=3`）を消費して `500` 後の再配信を見られなかった場合は、反映を待ってから別の架空依頼として `REQUEST_ID="again-$SUFFIX"` を設定し `enqueue` し直します（※実際の業務リクエストの再試行では依頼 ID を変えません）。',
      scopeNote: 'GCP へタスク登録し、ログと Firestore 文書を確認',
    },
    {
      title: '6. Cloud Scheduler の日本時間設定と認証を確かめる',
      purpose:
        '`Asia/Tokyo` と午前 2 時の cron 式を設定します。ここでの宛先はログを残すだけの非公開 Cloud Run サービス（`*.run.app`）なので、OIDC ID トークンを指定します。',
      command:
        'gcp scheduler jobs create http "$SCHEDULE" \\\n  --location="$REGION" --schedule="0 2 * * *" --time-zone="Asia/Tokyo" \\\n  --uri="$URL/internal/trigger" --http-method=POST \\\n  --oidc-service-account-email="$SCHEDULER_SA" --oidc-token-audience="$URL"\ngcp scheduler jobs describe "$SCHEDULE" --location="$REGION" \\\n  --format=\'yaml(schedule,timeZone,scheduleTime,state)\'\nsleep 10\ngcp scheduler jobs run "$SCHEDULE" --location="$REGION"\nsleep 10\ngcp scheduler jobs describe "$SCHEDULE" --location="$REGION" --format="yaml(lastAttemptTime,status)"\ngcp run services logs read "$SERVICE" --region="$REGION" --limit=20\ngcp scheduler jobs pause "$SCHEDULE" --location="$REGION"',
      observe:
        '`timeZone` が `Asia/Tokyo`、次回予定時刻 `scheduleTime` が日本時間午前 2 時相当の UTC 表記（`17:00:00Z`）になっていることを確認し、`lastAttemptTime` とワーカー側の `scheduler_trigger_received` ログを照合します。\nログの到着が遅い場合は再検索してください。作成直後に未試行状態のままなら少し待ってから `resume` → 再度 `run` を試し、確認後は必ず `pause` します（なお手動実行の成功は、予定時刻に自動発火すること自体の証明にはなりません）。',
      scopeNote: 'GCP で定期実行ジョブを作成・手動起動・停止',
    },
    {
      title: '7. ラボで作ったリソースを片付ける',
      purpose:
        '表示されたリソース名がこのラボで作成したものと一致することを確認し、定期実行ジョブ・キュー・サービス・データベース・バケット・サービスアカウントの順に削除します。',
      command:
        '# このラボで作った名前と同じか確認。削除時の確認プロンプトは残す\nprintf \'%s\\n\' "$PROJECT" "$SCHEDULE" "$QUEUE" "$SERVICE" "$DB" "$BUCKET"\ngcp scheduler jobs delete "$SCHEDULE" --location="$REGION"\ngcp tasks queues delete "$QUEUE" --location="$REGION"\ngcp run services delete "$SERVICE" --region="$REGION"\ngcp firestore databases delete --database="$DB"\ngcp storage rm --all-versions "gs://$BUCKET/**"\ngcp storage buckets delete "gs://$BUCKET"\ngcp projects remove-iam-policy-binding "$PROJECT" \\\n  --member="serviceAccount:$RUNTIME_SA" --role=roles/datastore.user\nfor SA in "$RUNTIME_SA" "$TASKS_SA" "$SCHEDULER_SA"; do\n  gcp iam service-accounts delete "$SA"\ndone\n# 共有リポジトリは維持し、ラボサービス専用のイメージだけを特定する\ngcp artifacts docker images list \\\n  "$REGION-docker.pkg.dev/$PROJECT/cloud-run-source-deploy/$SERVICE" --include-tags\ncase "$WORKDIR" in */w3.????????) rm -r -- "$WORKDIR" ;; esac',
      observe:
        'Soft Delete が有効なバケットでは、削除したデータにも保持期間中は保管料がかかる場合があります。\nArtifact Registry ではこのラボ用サービスのイメージ名・タグ・ダイジェストを確認し、不要なイメージだけをダイジェスト指定で削除します。ソースの一時保管先もビルド詳細で確認し、共有バケットやリポジトリ全体は消さないようにしてください。',
      scopeNote: '対象名を照合して GCP とローカル一時フォルダを整理',
    },
  ],
  voiceExplainPrompts: [
    '問い合わせを受け付けたあとに公開版が変わりました。何をどのタイミングで渡し、何をいつまで残せば、受付当時の規約で同じ回答を作れますか？',
    '実測した「完了記録のあとの `500`」と「入口での `403`」をどう見分けましたか？配信回数と完了記録数の違いも含めて説明してください。',
    'このラボで実測した「非公開サービスの呼び出し」を「夜間バッチの Cloud Run ジョブ起動」に換えると、宛先 URL・認証トークン・完了確認の方法はどう変わりますか？',
  ],
  hiddenActorsTitle: '実機で見落としやすい「裏の登場人物」（4 つの主体）',
  hiddenActors: [
    {
      label: '① Cloud Tasks サービスエージェント',
      detail:
        '`service-PROJECT_NUMBER@gcp-sa-cloudtasks.iam.gserviceaccount.com`。キューがワーカーへ OIDC トークンを発行して送信するときに裏側で働く Google 管理の主体です。',
    },
    {
      label: '② Cloud Scheduler サービスエージェント',
      detail:
        '`service-PROJECT_NUMBER@gcp-sa-cloudscheduler.iam.gserviceaccount.com`。予定時刻に指定された起動用 SA のトークンを発行する Google 管理の主体です。',
    },
    {
      label: '③ タスク／スケジューラに紐づける起動用 SA（＋設定者の `actAs`）',
      detail:
        'タスクやスケジューラジョブの設定時に `--oidc-service-account-email`（または `--oauth-service-account-email`）へ指定する専用 SA です。宛先 Cloud Run の `roles/run.invoker` はこの SA へ付与し、さらに設定を行う開発者・CI 側にはこの SA に対する `iam.serviceAccounts.actAs` が必要になります。',
    },
    {
      label: '④ 非同期ワーカーの実行時 SA（ランタイム ID）',
      detail:
        'Cloud Tasks からのリクエストを受け取ったワーカーコンテナが、Firestore のリースや完了記録を読み書きしたり、Cloud Storage から規約本文を読んだりするときに名乗る ID です。起動用 SA と分けるのが最小権限の基本です。',
    },
  ],
  hierarchyLevelsTitle: '実機で整理すべき「4 サービスの階層構造（親と子）」',
  hierarchyLevels: [
    {
      label: 'Cloud Storage：バケット ＞ オブジェクト名 ＞ 世代（`generation` / `metageneration`）',
      detail:
        '既定のフラットな名前空間では、フォルダに見える `/` もオブジェクト名の一部（文字列）にすぎません。中身を書き換えると新しい `generation` が生まれ、メタデータ更新だけでは `metageneration` だけが増えます。',
    },
    {
      label: 'Firestore：データベース ＞ コレクション ＞ ドキュメント（上限 1 MiB）＞ サブコレクション',
      detail:
        '必ずコレクションとドキュメントが交互に並びます。ロケーションは作成後に変更できず、モードを変更できるのも空のデータベースだけです。',
    },
    {
      label: 'Cloud Tasks：ロケーション ＞ キュー（流量・再試行設定）＞ タスク（個別依頼）',
      detail:
        '流量制御や再試行ポリシーはキュー層で決め、個別のデータと配信予定時刻（`scheduleTime`）はタスク層で持ちます。',
    },
    {
      label:
        'Cloud Scheduler：ロケーション ＞ スケジューラジョブ（cron・タイムゾーン・宛先）＞ 各時刻の試行（Attempt）',
      detail:
        '同じ Scheduler ジョブの通常の定期実行では、前の HTTP 応答を待つ間は次を開始しません。ただし `:run` API が起動受付の応答を返したあとも前回の Cloud Run ジョブ本体が動いていれば、次の定期実行と重なることがあります。',
    },
  ],
  fillInBlanksTitle: '図の外にある設定を確認する',
  fillInBlanks: [
    {
      id: 'slot0',
      category: '版の固定',
      prompt: 'オブジェクト名と一緒に本文の版を指定するのは【　】である。',
      choices: ['`generation`', '`metageneration`'],
      answerIndex: 0,
      explanation: '本文の世代を指定するのは `generation` です。`metageneration` はその世代のメタデータの版を表します。',
    },
    {
      id: 'slot1',
      category: '再試行',
      prompt: '配信レートと再試行の設定を持つのは【　】である。',
      choices: ['回答の文書', 'キュー', '公開版の文書'],
      answerIndex: 1,
      explanation: '配信レートや再試行ポリシーはキュー層で設定し、同じキューを通るすべてのタスクに共通で適用されます。',
    },
    {
      id: 'slot2',
      category: '実行の許可',
      prompt: 'ジョブ起動 API が呼び出し権限（Invoker）を照合する相手は【　】である。',
      choices: ['ジョブの実行時 SA', '起動用 SA', 'Scheduler のサービスエージェント'],
      answerIndex: 1,
      explanation: '対象ジョブの `roles/run.invoker` を付与する相手は起動用 SA です。ジョブ実行中に保存先へアクセスする権限は、別の実行時 SA へ分けます。',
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
    shortTitle: '今週の全体マップ（一件の依頼を追う）',
    title: '第3週 全体マップ：版管理・状態・非同期キュー・定期起動',
    tagline:
      '午前 1 時 59 分に受けた問い合わせが、午前 2 時の規約改訂をまたいでも食い違わない 4 サービスの連携を一枚で掴む',
    visualTypeLabel: '第3週 全体フロー図 ＋ 階層構造図',
    story: {
      episodeLabel: '第3週プロローグ',
      hookTitle: '午前 1 時 59 分の問い合わせと、午前 2 時の規約改訂',
      request:
        '第2週で無停止リリースと夜間索引バッチの土台が整った社内マニュアル回答アプリに、サポート部門から新たな相談が来た。「返品期限などの複雑な問い合わせは回答生成に数分かかるため、受付番号だけ即座に返して裏側で非同期に作ってほしい。ただし、ちょうど毎晩午前 2 時の規約改訂をまたいでも、受け付けた時点の規約で正しく答えてほしい」という依頼だ。',
      goal: '受付・非同期キュー・回答ワーカー・夜間改訂ジョブ・保存先（Cloud Storage / Firestore）の 4 サービスの役割を一枚の地図でつなぎ、改訂をまたいでも食い違わない構造を掴む。',
      challenge:
        '受付と回答作成を別のサービスへ分けると、午前 1 時 59 分に受けた依頼 42 を裏側で処理し始める頃には午前 2 時の改訂が走ってしまう。どこに何を残して引き継げば、受付時点の規約を再現できるのか。',
      nextBridge: {
        nextLessonId: 'w03-p1',
        nextLabel: '第9話：Cloud Storage の版管理と世代へ',
        teaser: '全体像が見えたところで最初の論点へ。同じ `manual.json` を上書きしたのに、14 日版と 30 日版の両方を読める仕組みとは？',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '受付番号だけでは、当時の規約の版は決まらない',
        body: '受付番号 `42` が識別できるのは「どの問い合わせか」だけであり、後から番号だけを見返しても、その瞬間にどの規約が公開されていたかは分かりません。そのため受付サービスは、依頼を受けた時点でまず Firestore の公開版ポインタを 1 度読み取り、「依頼 42 はこの版で答える」という基準を確定させます。\nそのうえで、本文の保存場所と世代番号を依頼番号 `42` とセットにして Cloud Tasks へ渡します。キューは処理待ちの依頼を安全に預かる置き場であり、キューへの登録成功を確認できて初めて、受付サービスは利用者へ HTTP `202`（受付済み）と受付番号を返せます。なお、キューからの配信は受付の応答とは独立して進むため、利用者の画面に `202` が届く前に裏側の処理が始まることもあります。',
      },
      {
        heading: '同じ Cloud Run でも、役割と待ち方が違う',
        body: 'Cloud Tasks のキューは、指定された URL へ HTTP リクエストを送り、処理完了の応答を待ちます。この受け手になるのが HTTP に応答し続ける **Cloud Run サービス**（ここではワーカーと呼びます）です。ワーカーは指定された世代の本文を Cloud Storage から読み込み、作った回答を Firestore の `answers/42` に保存してからキューへ `204` を返します。利用者は後から受付サービス経由で自分の回答を照会します。\n一方で、毎晩の規約改訂は時刻を起点に動きます。Cloud Scheduler がジョブ起動 API を呼び、索引づくりを終えたら終了する **Cloud Run ジョブ** が動きます。新しい原稿を保存したあと、検証に通らなければ公開版を切り替えずに済むため、改訂が失敗しても通常の問い合わせ対応は止まりません。',
      },
      {
        heading: '受付の途中で通信が切れたらどう備えるか',
        body: 'もしキューへ登録する前に `202` を返して受付サービスが停止すると、利用者の手元に番号だけが残って回答が永遠に作られません。逆に、キューへの登録は成功したのに利用者への `202` 応答だけが途中で失われるケースもあり得ます。\nこうした場合に利用者が安心して再送できるよう、初回送信の前に一意な依頼 ID を決めておき、再送時には同じ ID と元の依頼内容が一致するかを照合します（図の `42` は見やすさのために短くした例です）。',
      },
    ],
    examQuiz: {
      title: '同じ回答を再現できる引き継ぎ',
      scenario:
        '午前 9 時に受け付けた依頼を、午後に非同期ワーカーで処理します。その間に公開版が 2 回切り替わりました（各版の本文自体は保存されています）。受付時点の規約で答えるには、受付からキューへ何を渡すべきですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '受付番号と、Firestore 上の公開版ドキュメント名だけを渡す。',
          correct: false,
          rationale:
            '同じドキュメント名でも中身は改訂のたびに書き換わります。午後にワーカーが読み直すと、受付時とは別の新しい版が選ばれてしまいます。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '受付時に公開版ドキュメントから保存場所と世代番号を読み取り、受付番号と一緒に渡す。',
          correct: true,
          rationale:
            '受付時点で決めた世代番号をタスクに固定しておけば、午後になって公開版が変わっても当時の本文を指定して読み出せます。受付番号は回答の照合に、世代番号は本文の特定に使います。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '受付時刻だけを渡し、その直前に保存されたファイルを Cloud Storage から選ぶ。',
          correct: false,
          rationale:
            'バケットには保存済みでも未承認の原稿があり得ます。公開履歴を別に管理しない限り、ファイルの保存時刻だけでは「当時公開中だった版」を特定できません。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '同じ回答を再現できる引き継ぎ',
      answer:
        '受付時点で公開版から読み取った保存場所と世代番号を、受付番号と一緒にタスクへ渡します。受付番号は回答の照合、世代番号は当時の本文の特定という別々の役割を持ちます。',
    },
    labPredictionPrompt:
      '第3週の 4 単元を通して、ダミーファイルの版管理と非同期再試行でどの挙動を自分の目で確かめたいですか？',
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
    shortTitle: 'Cloud Storage の版管理と世代',
    title: 'Cloud Storage：オブジェクトの版管理・世代とライフサイクル',
    tagline:
      '同じオブジェクト名へ上書きしても「名前だけ」「公開ポインタ」「世代固定」で読み分けられる仕組みと、削除・復元の落とし穴を掴む',
    visualTypeLabel: 'Cloud Storage 世代参照図',
    story: {
      episodeLabel: '第9話',
      hookTitle: '審査中の 30 日版を保存したら、受付済みの問い合わせまで変わった？',
      request:
        'ドキュメント運用チームから「来週公開予定の『返品期限 30 日』版の原稿を、今のうちに Cloud Storage の `manual.json` へ保存して事前検証したい。ただし審査が通るまでは、現行の 14 日版を使い続けたい」と相談を受けた。',
      goal: '14 日版を参照する問い合わせが裏側で動いている間も、次の 30 日版を安全に保存・検証でき、不要になった古い世代の保管料も膨らまないようにする。',
      challenge:
        '同じファイル名 `manual.json` へそのまま上書きすると、名前だけで読んでいる処理には即座に未審査の 30 日版が見えてしまう。かといって古い版を無限に残せば保管料がかさみ、消しすぎれば処理中の依頼が読めなくなる。',
      nextBridge: {
        nextLessonId: 'w03-p2',
        nextLabel: '第10話：Firestore の参照分離と公開判定へ',
        teaser: '原稿の版管理は整理できた。次は「どれを公開中とするか」を管理する Firestore で、担当 A と担当 B の改訂がすれ違う問題にぶつかる。',
      },
    },
    deepDiveParagraphs: [
      {
        heading: 'ファイル名だけで読むと、何が選ばれるか',
        body: 'Cloud Storage では保存するデータの単位をオブジェクト、その入れ物をバケットと呼びます。同じバケット内の同じ名前へ中身を書き込むたび、一意な世代番号（`generation`）が新しく採番されます（図の `101`・`102` は説明用の簡略番号です。実際の番号は足し算で予測せず、保存時に返る値を取得して使います）。\nバケットの版管理（Object Versioning）を有効にしてから上書きすると、古い世代は消えずに **非現行版（noncurrent）** として残ります。その結果、「名前だけ」で読めば常に最新の現行版が返り、「名前＋`#generation`」で読めば指定した旧版を読み出せます。なお、中身の本文は変えずメタデータだけを更新した場合は `generation` は増えず、`metageneration` だけが増えます。',
      },
      {
        heading: '古い世代番号を控えていても、本体が消えれば読めない',
        body: '非現行版にも現行版と同じ保管料がかかるため、運用ではライフサイクル管理（Lifecycle）で古い世代を自動削除します。ただし削除ルールは非同期に走り、世代番号を手元に控えているからといって削除を止める力はありません。キューの滞留・再試行・事後調査に必要な期間を見込んで旧版を残し、処理中の依頼が参照している版を消さない設計が必要です。\nまた、新規バケットで既定で有効になっている **Soft Delete（論理削除）** は、誤削除後にデータを復元するための猶予期間（既定では 7 日が多いものの、必ず実設定を確認）です。論理削除された版はゴミ箱領域に移るため、通常の読み取り API では取得できません。\n復元を実行すると同じオブジェクト名の新しい現行版として戻るため、版管理が有効なバケットでは現在の最新世代が非現行版へ押し出されます（版管理が無効な場合は最新世代自体が上書き削除されます）。そのため、復元する **前に**「名前だけで読んでいる他の処理へ影響しないか」を確認し、復元後に新しく付いた世代番号を照合して依頼へ対応づけます。なお、指定された世代が完全に失われているのに最新版で代用すると、受付時の約束とは別の回答になるため避けなければなりません。',
      },
      {
        heading: '意図しない同時上書きを防ぐ前提条件',
        body: '複数の処理が同じオブジェクト名へ同時に書き込むおそれがあるときは、書き込みリクエストに前提条件（Precondition）を添えます。まだ存在しない場合だけ新規作成したいなら `ifGenerationMatch=0`、自分が読んだ世代がまだ現行のときだけ上書きしたいなら `ifGenerationMatch=<世代番号>` を指定します。\nもし直前に別の処理が書き込んでいて条件が外れた場合、Cloud Storage は HTTP `412 Precondition Failed` で安全に拒否します。拒否された側は最新の状態を読み直してから、改めて上書きしてよいか判断します。',
      },
      {
        heading: '本文と索引の 2 ファイルを一組で切り替える',
        body: '単一オブジェクトの置き換えは一瞬（原子的）に切り替わりますが、本文ファイルと索引ファイルのように 2 つ以上ある場合、両方は別々のタイミングで完成します。同じ名前で 1 つずつ上書きすると、「新本文＋旧索引」が混ざる瞬間が生まれてしまいます。\nこれを防ぐには、改訂ごとに別々の名前（例：`r1/`、`r2/`）でファイル一式を保存し、各ファイルの名前と世代番号をまとめた一覧ファイル（マニフェスト）を用意します。検証が終わってから公開ポインタを新しい一覧へ一度に切り替えれば、中途半端な混在を防げます。ただし改訂ごとにオブジェクト名が変わる場合、同名の世代数を数えるライフサイクル規則（`numNewerVersions`）だけでは古い一式を掃除できない点に注意が必要です。',
      },
    ],
    examQuiz: {
      title: '改訂ごとに別名で保存した旧版を、何組残せるか',
      scenario:
        '毎晩 `r1/`、`r2/` のように改訂ごとの別パスで「本文＋索引」の一式を作成しています。公開中と直前の 2 組を復旧用に残しつつ、処理中の依頼が参照している組も壊さずに古いファイルを掃除するには、どの方法が適切ですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: 'バケット全体に `numNewerVersions=3` のライフサイクル規則を設定する。',
          correct: false,
          rationale:
            '`numNewerVersions` は「同じオブジェクト名」の新しい世代だけを数えます。`r2/` は `r1/` と名前が異なるため、新しい世代としてカウントされません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '作成から 3 日経過したオブジェクトを無条件で削除する規則を設定する。',
          correct: false,
          rationale:
            '改訂の公開に失敗した日が続いたり、非同期処理が長引いたりした場合、経過日数だけでは「復旧用や処理中に必要な組」かどうかを判別できず、必要な版を消してしまう危険があります。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '公開履歴と処理中の参照先を照合し、保護対象から外れた組だけを明示的に削除する。',
          correct: true,
          rationale:
            '公開した順序と進行中の依頼が指す参照先を突き合わせることで、未公開の原稿や利用中の版を正確に区別できます。削除作業中もその版への新規参照を防ぎ、削除直前にも保護対象でないか再確認します。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '改訂ごとに別名で保存した旧版を、何組残せるか',
      answer:
        '公開履歴と処理中の依頼の参照先を照合し、保護対象から外れた組だけを明示的に削除します。別パスのオブジェクトは `numNewerVersions` では整理できず、経過日数だけでは未公開原稿や滞留中の参照を見分けられません。',
    },
    labPredictionPrompt:
      '同じオブジェクト名へ `v1` → `v2` を上書きしたあと、`v1` の `generation` 指定で読み出すと何が返りますか？またライフサイクルを設定しないと保管費はどうなりますか？',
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
            '予測 2：すでに存在するオブジェクトに対して `if-generation-match=0` を付けて再アップロードすると、上書きに成功しますか？それともエラーで止まりますか？',
          placeholder: '先に予想を書き、解説や実測結果と違う点を追記する',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：オブジェクトのメタデータ（例：`Cache-Control`）だけを更新したとき、`generation` と `metageneration` のどちらが増えますか？',
          placeholder: '先に予想を書き、解説や実測結果と違う点を追記する',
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
    shortTitle: 'Firestore の参照分離と公開判定',
    title: 'Firestore：参照ポインタの分離・トランザクション・TTL',
    tagline:
      '複数の改訂が並行しても古い原稿で公開版を巻き戻さないトランザクション設計と、外部通知・期限切れロックの扱いを整理する',
    visualTypeLabel: 'Firestore 公開競合シーケンス図',
    story: {
      episodeLabel: '第10話',
      hookTitle: '通常改訂と緊急修正がすれ違い、公開版が巻き戻った',
      request:
        '法務・運用チームが並行してマニュアルを改訂する運用が始まった。担当 A が通常改訂 `r2` を準備している最中に、担当 B が法改正対応の緊急修正 `r3` を先に仕上げて公開した。ところがその直後、遅れて承認を終えた `r2` の処理が走ると、公開中の規約が `r2` へ巻き戻ってしまった。',
      goal: '複数人が同時に改訂を進めても、意図的な切り戻し以外で古い改訂に上書きされず、過去の問い合わせ回答の記録も壊れない状態管理を Firestore で組む。',
      challenge:
        '担当 A も担当 B も作業開始時に見ていた公開版は `r1` で、それぞれの原稿自体に不備はない。どのタイミングで何を読み直せば巻き戻りを防げるのか、さらに競合で処理がやり直されたとき外部通知が重複しないかも課題になった。',
      nextBridge: {
        nextLessonId: 'w03-p3',
        nextLabel: '第11話：Cloud Tasks の再配信と冪等性へ',
        teaser: '公開版の競合は防げた。次は非同期ワーカーの本番試験で、「1 回しか登録していない依頼が 2 回届く」現象に直面する。',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '「公開ポインタ」と「個別回答」を別の文書に分ける',
        body: 'Firestore は、名前付きの項目（フィールド）をまとめた「ドキュメント」を「コレクション」の中に格納するデータベースです。たとえば `pointers/active_snapshot` というドキュメントには、現在公開中の改訂番号と、一覧ファイル（マニフェスト）の保存場所・世代番号だけを持たせます。Firestore の 1 ドキュメント上限は `1 MiB` なので、数十 MB ある規約本文は Cloud Storage に置き、Firestore 側には軽量な参照と状態だけを残します。\n一方、個別の問い合わせ結果である `answers/42` は別のコレクションのドキュメントとして保存し、回答本文と「どの版を使って答えたか」を一緒に記録します。こうして役割を分けておけば、次の利用者のために公開版ポインタを切り替えても、過去の依頼 42 に何と答えたかの記録は書き換わりません。また、ファイル名や保存時刻に頼らず、業務上の改訂順を表す番号を明示的に持たせるのが安全です。',
      },
      {
        heading: '比較と書き込みを 1 つのトランザクションにまとめる',
        body: 'もし「今は `r1` のままだ」と事前に画面で確認したあと、別の処理として書き込みを行うと、そのわずかな隙間に他の担当者が `r3` を公開しても気づけず、遅れて完了した `r2` で上書きしてしまいます。\nこれを防ぐには、Firestore の **トランザクションの中で** 現在の公開ポインタを読み直し、「候補の改訂番号が現行より大きいときだけ更新する」という判定と書き込みをひとまとめにします。後から経緯を追えるよう、同じトランザクション内で公開履歴も別ドキュメントに記録しておきます。途中で他の更新と競合した場合、SDK がトランザクション関数を自動で再実行するため、毎回読み直して条件を再判定できます（再試行上限に達して失敗したら未公開として扱います）。\n逆に、読み直しや条件分岐を入れず無条件の書き込みだけをトランザクションに入れても、古い候補による上書きは防げません。なお、障害時に意図的に旧版へ戻すときは、この「番号が増えるときだけ更新する」ルールに弾かれないよう「旧版の内容を指す新しい改訂番号」を発行するか、現行番号を前提条件にした別手順で切り替えます。',
      },
      {
        heading: 'トランザクションが取り消せる範囲と、外へ出すべき処理',
        body: 'Firestore のトランザクションが安全にやり直せるのは、そのトランザクション内にある **データベースの更新だけ** です。コールバック関数の中で外部チャットやメール通知 API を直接呼んでしまうと、競合による再実行のたびに同じ通知が何通も飛んでしまい、しかもデータベースのように取り消せません。\n外部への通知が必要なときは、トランザクション内では「通知予定（アウトボックス）」をドキュメントとして一緒に保存するだけにとどめ、トランザクションの確定後に別処理から送信します。送信時の再送や重複への備えは、次の単元で扱います。',
      },
      {
        heading: '期限切れのロックが残っていたときの判定',
        body: '排他制御に使うリースは、「どの担当処理が、いつまで作業権を持っているか」を記録した期限付きドキュメントです。Firestore の TTL（Time-to-Live）は期限を過ぎたドキュメントを自動で掃除してくれますが、削除は非同期（通常 24 時間以内）のため、期限が切れた直後はドキュメントがまだデータベース上に残って読み取れてしまいます。\nしたがって、「ドキュメントがあるからまだ有効」とみなしてはいけません。作業を引き継ぐときは必ず現在時刻と有効期限を比較し、さらに完了を確定する瞬間にも **有効期限・所有者・取得のたびに変わる番号（世代やトークン）** を再確認します。こうすることで、一時停止していた旧担当が後から復帰しても、後任の作業を上書きせずに止められます。',
      },
    ],
    examQuiz: {
      title: '2 人の審査員が同じ公開ドキュメントを更新する',
      scenario:
        '審査員が改訂 7 を承認して公開した直後、別の端末で一時中断していた改訂 6 の承認処理が再開されました。通常の公開では改訂番号が大きい方だけを反映したい場合、どう実装すべきですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '確定トランザクションの中で公開中の改訂番号を読み直し、候補が現行より新しい場合だけ更新する。',
          correct: true,
          rationale:
            'トランザクション内で最新の公開番号（改訂 7）を読み直せば、改訂 6 は古いと判定して更新を見送れます。競合して SDK が処理を再実行した場合も、同じ条件で安全に再判定されます。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '審査開始時に読み取った番号をそのまま使い、書き込み部分だけをトランザクションにする。',
          correct: false,
          rationale:
            '画面を開いた時点の値はすでに古くなっている可能性があります。競合判定に使う読み取りまでトランザクションに含めなければ、古い改訂での上書きを防げません。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: '処理が完了した時刻が後のものを最新として採用する。',
          correct: false,
          rationale:
            '審査や処理の完了時刻が遅れただけの古い原稿を「新しい改訂」と取り違えてしまい、公開版が巻き戻ります。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '2 人の審査員が同じ公開ドキュメントを更新する',
      answer:
        'トランザクションの中で公開中の改訂番号を読み直し、候補の方が新しい場合だけ更新します。競合して処理が再実行されても毎回最新値と比較できるため、遅れて届いた古い改訂による巻き戻りを防げます。',
    },
    labPredictionPrompt:
      'Cloud Storage の新世代を書き込む前に Firestore の参照ポインタを更新すると何が起きますか？また TTL 期限切れ直後のドキュメントはクエリで見えますか？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：Firestore データベースを `asia-northeast1`（Native mode）で作ったあと、別リージョンへ移動したくなったら設定変更だけで移せますか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：Firestore のドキュメントに `expiresAt` を現在時刻の 1 分後に設定して TTL を有効にした場合、1 分 10 秒後に `get()` するとどうなりますか？',
          placeholder: '先に予想を書き、解説や実測結果と違う点を追記する',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：GCS 側のスナップショットファイルが揃う前に Firestore の最新版ポインタを書き換えた場合、並行稼働中の検索 API には何が起きますか？',
          placeholder: '先に予想を書き、解説や実測結果と違う点を追記する',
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
    shortTitle: 'Cloud Tasks の再配信と冪等性',
    title: 'Cloud Tasks：再配信の仕組みとワーカー側の冪等性設計',
    tagline:
      '固定タスク名による登録の重複防止と、ワーカー側の二重処理防止を切り分け、応答消失や外部通知でも安全にやり直せる設計を掴む',
    visualTypeLabel: 'Cloud Tasks 再配信シーケンス図',
    story: {
      episodeLabel: '第11話',
      hookTitle: '依頼は 1 回しか登録していないのに、ワーカーが 2 回動いた',
      request:
        '重い回答生成を Cloud Tasks で非同期化する試験を始めた。重複登録を防ぐためタスク名も依頼 ID で固定し、確かにキューへ登録したのは 1 回だけだ。ところがログを確認すると、同じ依頼 42 がワーカーへ 2 回配信されていた。',
      goal: 'ネットワーク瞬断やタイムアウトで同じ依頼が何度届いても、回答の保存や外部メール通知が二重に起きない「冪等（べきとう）」なワーカーを設計する。',
      challenge:
        '調べると、1 回目のワーカーは Firestore へ回答を保存した直後に通信が切れていた。キュー側とデータベース側で「成功」の見え方がすれ違ったとき、タスク名固定だけではなぜ防げないのか。',
      nextBridge: {
        nextLessonId: 'w03-p4',
        nextLabel: '第12話：Cloud Scheduler と実行時間・認証へ',
        teaser: '非同期ワーカーの冪等性が固まった。第3週の最後は毎晩 2 時の定期実行――「起動成功」と出たのに公開版が変わらない謎を追う。',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '固定タスク名で重複を防げるのは「キューへの登録時」だけ',
        body: '同じキューへ同じ名前のタスクを続けて登録すると、重複検出期間内は `ALREADY_EXISTS` で拒否されます。しかし、これは **新規登録の重複を防ぐ仕組み** にすぎません。すでに登録された 1 件のタスクをキューが配り直す（再配信する）ときには新規登録は起きないため、タスク名固定だけでは再配信による二重処理を防げません。\nHTTP ターゲットの Cloud Tasks は、制限時間内にワーカーから `2xx`（`200`〜`299`）を受け取ったときにだけ配信成功とみなします。受付サービスが利用者へ「預かりました」と返す `202` とは意味が異なり、もしワーカーがキューへ `202` を返すと、キューは「このタスクは完了した」と判断して終了してしまいます。まだ保存が終わっていない作業を残したまま `2xx` を返すと、途中停止したときに回収できなくなるため、永続化が完了してから `200` / `204` を返す必要があります。',
      },
      {
        heading: '「読んでから書く」2 段階では、同時到着を防げない',
        body: 'ワーカー側で「まず Firestore を読んで未処理か確かめ、未処理なら保存する」という 2 段階に分けると、ほぼ同時に届いた 2 つの配信がどちらも「まだ未処理だ」と判定してしまい、二重に書き込んでしまいます。\n回答を Firestore に保存すること自体がゴールなら、依頼 ID をドキュメント ID にして **「存在しない場合だけ新規作成（`create`）」** を使います。同時に動いても成功するのは 1 つだけで、もう一方は衝突（`Conflict`）エラーになります。衝突した側は「すでに保存されている結果が、元の依頼内容と一致するか」を確かめたうえで `204` を返せば安全に終えられます（ただし、これは保存の重複を防ぐ仕組みであり、途中の計算処理自体が必ず 1 回しか走らない保証ではありません）。',
      },
      {
        heading: '外部システムへの通知や送金が絡むときの考え方',
        body: 'データベースの保存だけで完結せず、外部のメール配信や決済 API を呼ぶ場合は一段難しい問題が起きます。外部へ送信した直後、完了記録を Firestore に書く前にワーカーが落ちると、手元の記録だけでは「実際に届いたのか、届く前に切れたのか」が分かりません。逆に「先に完了と書いてから送信する」と、送信直前に落ちたとき二度と送られなくなってしまいます。\nそのため、調査結果・通知内容・送信用の **冪等キー** をあらかじめ保存しておきます。同時到着した複数のワーカーが別々のキーをランダムに作ってしまわないよう、冪等キーは依頼 ID から一意に導出するか、Firestore の `create` で配信意図ドキュメントを 1 件だけ先に確定させて同じキーを使い回します。送信先の外部 API が「同時到着も含めて同じ冪等キーの要求を 1 件にまとめる仕組み」を提供しているなら、その保証期間内はまったく同じ冪等キーと内容で安全に再送できます。\n送信先にそうした保証がない場合や保証期間を過ぎた場合は、先方の履歴 API で送信済みか照合します。このときも複数のワーカーが同時に「未配信」と読んで二重送信してしまうおそれがあるため、リースなどで送信担当を 1 つに絞り、「未配信であり、かつ前回の試行が後から遅れて成立する可能性もない」と確認できたときだけ再送します。判断がつかない場合は無理に再送せず保留にします。',
      },
      {
        heading: '再試行の設計と、Cloud Tasks・Pub/Sub の使い分け',
        body: '初回を含む最大試行回数（`maxAttempts`）、再試行期間、待ち時間（バックオフ）はキュー層で設定します。なお、入力ミスなどを示す HTTP `400` でも `2xx` 以外なので Cloud Tasks は再試行を続けます。何度やり直しても直らない恒久エラーだと判明している場合は、原因を安全に記録して隔離（デッドレター相当の保管）し、隔離の保存に成功したあとで `2xx` を返して再試行ループを止める設計もあります。\n流量制御では、毎秒の配信レート（`maxDispatchesPerSecond`）と、同時に応答を待つ最大件数（`maxConcurrentDispatches`）が別々の制限である点に注意します。1 件の処理が遅ければ同じ配信レートでも同時実行数は膨らみ、短いバーストも起こり得ます。特定の宛先 URL へ仕事を割り当てて流量や再試行を細かく制御したいなら **Cloud Tasks**、1 つの出来事を独立した複数の購読サービスへ一斉に知らせたいなら **Pub/Sub** を選びます。',
      },
    ],
    examQuiz: {
      title: 'メールが二通届く事故を防ぐ',
      scenario:
        '外部の通知 API は、同じ冪等キーで送られたリクエストを 24 時間重複排除してくれます。ワーカーが通知を送信したところ応答を受け取る前に接続が切れ、10 分後に Cloud Tasks から同じタスクが再配信されました。ワーカーはどう振る舞うべきですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: '2 回目の配信なので、新しく採番した送信キーを付けて再送する。',
          correct: false,
          rationale:
            '配信の試行ごとにキーを変えてしまうと、通知先 API からはまったく別の新規依頼に見えてしまい、重複排除が働かず二通届いてしまいます。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '保存しておいた元の送信予定を確認し、初回と同じ内容・同じ冪等キーで再送する。',
          correct: true,
          rationale:
            '宛先の 24 時間保証期間内なので、初回が実際に届いていたかどうかにかかわらず同じ通知 1 件として処理してもらえます。返ってきた結果を完了記録へ保存します。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: 'タイムアウトした時点で送信済みとみなし、再送せず終了する。',
          correct: false,
          rationale:
            '通知先へ届く前にネットワークが切れた可能性もあります。結果を確認せず完了扱いにしてしまうと、利用者へ通知がまったく届かない事故になります。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: 'メールが二通届く事故を防ぐ',
      answer:
        '保存しておいた送信予定から、初回とまったく同じ内容・同じ冪等キーで再送し、返ってきた結果を記録します。宛先の保証期間内なら初回の成否にかかわらず 1 通にまとめてもらえます。',
    },
    labPredictionPrompt:
      '依頼 ID から一意に決まるタスク名を付けた 1 件のタスクで、ワーカーが初回処理後に `500` を返したとき、Cloud Tasks と Firestore の状態はどう推移しますか？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：同じタスク名 `deliver-req-20261201-001` で `gcloud tasks create-http-task` を連続 2 回実行すると、2 回目は何というエラーで返りますか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：入口の権限は反映済みとします。初回の記録作成後にワーカーが `500` を返し、次の再配信で `204` を返すと、配信回数と Firestore の文書数はそれぞれいくつになりますか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：ワーカーが入力ミスに対して `400 Bad Request` を返した場合、Cloud Tasks はそこで再試行を止めますか？それとも再試行を続けますか？',
          placeholder: '先に予想を書き、解説や実測結果と違う点を追記する',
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
    shortTitle: 'Cloud Scheduler と実行時間・認証',
    title: 'Cloud Scheduler：タイムゾーン・起動 API 応答と重複実行',
    tagline:
      '「起動の受付」「ジョブ本体の終了」「公開の確定」の 3 段階を切り分け、OAuth / OIDC の選択と重複実行への備えを整理する',
    visualTypeLabel: 'Cloud Scheduler 応答待ち vs 実処理タイムライン',
    story: {
      episodeLabel: '第12話',
      hookTitle: '午前 2 時の「起動成功」ログが出たのに、公開版が変わっていない',
      request:
        'ドキュメント運用チームから「毎晩午前 2 時に規約の索引を作り直す定期実行を Cloud Scheduler で組んだが、履歴には『起動成功』と出ているのに昨日の版が公開されたままだった。さらに今後は更新頻度を 10 分おきへ縮めたい」と相談を受けた。',
      goal: '「起動の受付」「ジョブ本体の終了」「公開の確定」という 3 段階を別々に確認でき、タイムゾーンずれやジョブの重複実行も起きない定期起動を設計する。',
      challenge:
        '起動 API 自体はすぐ成功を返しているのに、肝心の索引更新が終わっていない。しかも更新間隔を 10 分に縮めたとき、18 分かかる前のジョブが終わるのを誰が待つのかが曖昧なままだった。',
      nextBridge: {
        nextLessonId: 'w04-p0',
        nextLabel: '第4週プロローグ：認証基盤の整理と第4週全体マップへ',
        teaser: '第3週の 4 サービスがつながり、いよいよ第1段階の締めくくりへ。本番前テストで「403 で止まった」の一言が届き、認証と監視の総仕上げが始まる。',
      },
    },
    deepDiveParagraphs: [
      {
        heading: '午前 2 時はどこのタイムゾーンか、何分で切れるか',
        body: 'cron 式は左から「分・時・日・月・曜日」の順で書き、`0 2 * * *` は毎日 2 時を意味します。ところが Cloud Scheduler の既定タイムゾーンは `Etc/UTC`（日本より 9 時間遅れ）なので、タイムゾーンを省略すると日本時間の午前 11 時に動いてしまいます。日本の午前 2 時に動かすには `--time-zone=Asia/Tokyo` の明示が必須です。\nまた、Cloud Run ジョブの 1 タスクあたりの制限時間（タイムアウト）は既定で 10 分です。図のように 18 分かかる単一タスクを動かすには、余裕を持って 25 分などへ延長しておく必要があります（図では処理の重なりを見やすくするため、起動間隔を 10 分に縮めています）。',
      },
      {
        heading: '宛先の URL から認証トークンを見分ける',
        body: 'Cloud Scheduler が呼び出す宛先によって、添えるトークンの種類が変わります。Google Cloud 公式のジョブ起動 API（`run.googleapis.com` の `:run`）を呼ぶ場合は **OAuth アクセストークン** を使います。引数の上書きなしで起動する場合、起動用 SA に対象ジョブの `roles/run.invoker` を付与します（ジョブの実行中に GCS や Firestore へアクセスする権限は、別の「実行時 SA」へ分けます）。\n一方、自分でデプロイした非公開の Cloud Run サービス（`*.run.app`）を呼ぶ場合は、サービス URL を宛先（`audience`）にした **OIDC ID トークン** を使います（第3週のラボで試すのはこちらです）。どちらの構成でも、スケジューラを作成する開発者や CI 側には、起動用 SA を割り当てる `iam.serviceAccounts.actAs` 権限が必要です。',
      },
      {
        heading: '「起動成功」は「処理完了」ではない：3 つの時刻を突き合わせる',
        body: '同じ Cloud Scheduler ジョブの通常の定期実行では、前回の HTTP 応答を待っている間は次の呼び出しを始めません。ただし HTTP サービス宛てであっても、試行タイムアウト後の再試行や手動実行とは重なり得ます。さらに、Cloud Run ジョブの起動 API（`:run`）は起動を受け付けた時点で長時間処理を追跡するための `Operation` オブジェクトを返し、すぐに HTTP 応答を終えてしまいます。つまり Scheduler から見れば「応答を受け取った＝今回の依頼は完了」になりますが、実際のジョブ本体はその裏側でまだ動き続けているのです。\nそのため、Scheduler の HTTP 待ち時間をどれだけ延ばしても、すでに返ってしまった応答の先にあるジョブ本体までは待てません。運用で確認するときは、① Cloud Scheduler の試行履歴（起動できたか）、② Cloud Run ジョブの実行結果（最後まで成功したか）、③ Firestore の公開版ポインタ（本当に切り替わったか）の 3 段階を順に突き合わせます。',
      },
      {
        heading: '重複起動・再試行・単発予約への備え',
        body: '起動間隔よりジョブの実行時間が長引いて重なると困る場合は、ジョブの開始時に Firestore などで共有リースを取得し、公開を確定する瞬間にも所有権を再確認して排他制御を行います。「対象日」などの業務キーは同じ実行回の重複再試行を防ぐのに役立ちますが、別の実行回同士の並行実行までは防げないため、用途を分けて考えます。\nまた、Cloud Scheduler 自体の再試行回数（`max-retry-attempts`）は既定で `0`（再試行なし）なので、起動失敗時にやり直したい場合は回数と期間を明示しておきます。なお、定期実行ではなく「改訂の 3 日後に一度だけ確認する」といった個別依頼の将来予約には、Cloud Scheduler ではなく Cloud Tasks の `scheduleTime` を使うのが自然です。',
      },
    ],
    examQuiz: {
      title: '午前 6 時に間に合わない原因を絞る',
      scenario:
        '毎朝 5 時に起動 API が成功し、5 時 40 分には Cloud Run ジョブの実行も正常終了していました。公開履歴と、受付サービスが読んだ版のログも残っています。ところが 6 時の新規問い合わせで依然として旧版が使われています。次に何を確認すべきですか？',
      choices: [
        {
          id: 'case-A',
          label: 'A',
          text: 'Cloud Scheduler のタイムゾーン設定を変更する。',
          correct: false,
          rationale:
            '実際に午前 5 時に起動できているため、タイムゾーンのずれではありません。起動時刻を動かしても「なぜ旧版のままか」は分かりません。',
        },
        {
          id: 'case-B',
          label: 'B',
          text: '起動 API の HTTP 応答待ち時間（deadline）を 60 分へ延ばす。',
          correct: false,
          rationale:
            '起動 API の受付応答はすでに正常に返っており、ジョブ自体も 5 時 40 分に完了しています。HTTP 待ち時間を延ばしても公開結果は確認できません。',
        },
        {
          id: 'case-C',
          label: 'C',
          text: 'Firestore の公開ドキュメントの改訂番号・更新履歴と、6 時の受付が読んだ版を突き合わせる。',
          correct: true,
          rationale:
            'ジョブ完了までは確認済みなので、次の段階である「公開条件に弾かれて更新を見送ったのか、それとも受付側が古い参照を読んだのか」を直接切り分けられます。',
        },
      ],
      summary: '',
    },
    miniQuiz: {
      prompt: '午前 6 時に間に合わない原因を絞る',
      answer:
        'Firestore の公開ドキュメントの改訂番号・更新履歴と、受付側が読んだ版を突き合わせます。起動とジョブ完了までは正常なので、公開判定で見送られたのか受付の読み取りに問題があるのかを直接切り分けられます。',
    },
    labPredictionPrompt:
      'Cloud Scheduler で `Asia/Tokyo` 指定と既定 UTC の差、およびテスト後の `pause` / `delete` を忘れた場合のリスクは何ですか？',
    labGuide: {
      ...WEEK03_CORE_LAB_GUIDE,
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：非公開 Cloud Run サービスを呼び出す Cloud Scheduler ジョブを作るとき、設定を実行する開発者アカウント自身に起動用 SA に対するどの IAM 権限が必要になりますか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：Cloud Run ジョブの `:run` API を Cloud Scheduler から呼び出すとき、認証オプションは `--oidc-service-account-email` と `--oauth-service-account-email` のどちらを選びますか？',
          placeholder: '先に予想を書き、解説や実測結果と違う点を追記する',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：個人サンドボックスで実験したあと、Cloud Scheduler ジョブを `pause` も `delete` もせず放置すると何が起きますか？',
          placeholder: '先に予想を書き、観測した結果と違う点を追記する',
        },
      ],
    },
  },
];
