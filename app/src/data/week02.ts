import type { LabGuideData, LessonData } from '../types';

const WEEK02_CORE_LAB_GUIDE: LabGuideData = {
  title: '第2週 統合ラボ：week01-manual-api で 2 リビジョン分割・ロールバック・ダイジェスト固定を実測',
  sandboxSummary:
    '【週末の統合実測ラボ】この実測手順は第 2 週（Part 1〜4）を学び終えたあとに 1 回まとめて行います。第 1 週に個人サンドボックスへ作った非公開 Cloud Run（`week01-manual-api`・東京リージョン `asia-northeast1`・専用実行時 SA・`manual-docs` バケット）を壊さず継続発展させ、「0% 配備 → タグ URL 検証 → カナリア 10% → 再ビルドなし切り戻し → ダイジェスト確認」を最小コマンドで観測します。',
  predictions: [
    {
      id: 'pred-1',
      question:
        '予測 1：`--no-traffic --tag=ver2` で新リビジョンを配備した直後、通常の本番 URL へアクセスすると R1 と R2 のどちらが応答するか？また自動発行された `ver2` タグ URL を認証なしで呼ぶとどうなるか？',
      placeholder:
        '例：本番 URL は R1 が 100% 応答するはず。タグ URL も非公開サービスの入口 IAM が効くので、ID トークンなしなら 403 で止まるはず…',
    },
    {
      id: 'pred-2',
      question:
        '予測 2：`ver2` へ 10% のカナリア配信を行ったあと、障害を想定して `update-traffic` で `R1=100` へ切り戻すとき、コンテナの再ビルドは走るか？また `--remove-tags=ver2` を実行する前は `ver2` タグ URL へアクセスするとどうなるか？',
      placeholder:
        '例：R1 は不変リビジョンとして残っているので再ビルドなし。また通常 URL を R1=100% にしても、`--remove-tags=ver2` でタグを外すまでは権限者からタグ URL で R2 へ直通できるはず…',
    },
    {
      id: 'pred-3',
      question:
        '予測 3：配備時に Artifact Registry へ保存されたイメージを `gcloud artifacts docker images list` で見ると、`:latest` などのタグ以外にどんな識別子（不変 ID）が付いているか？',
      placeholder:
        '例：中身から計算された `sha256:...` のダイジェストが付いていて、Cloud Run の各リビジョンはそのダイジェストに固定されているはず…',
    },
  ],
  handDrawTheme:
    '紙や iPad に「Artifact Registry（イメージ A・`@sha256:...` と可動タグ `:latest`） → Cloud Run サービス（入口認証・通常 URL の割合配分・`ver2` タグ URL） → R1・R2 リビジョン（同じイメージでも環境変数違いで別版・不変） → 自動スケール（稼働インスタンスと同時処理枠）」と、別枠で「Cloud Run ジョブ（Job 定義 → Execution → 並列 Task → `exit 0` 終了）」を 1 枚に描いて振り返る。',
  handDrawChecklist: [
    '「ビルド主体（Cloud Build 用 SA）」「イメージ取得（本番 Cloud Run サービスエージェント）」「アプリ実行（実行時 SA）」が別々の矢印で描けているか',
    '「起動・Ready（Startup Probe）」「入口認証（Invoker）」「トラフィック配分（%）」「業務応答（200/500）」が独立した関門として区別されているか',
    'イメージ指紋（`@sha256:...`）とリビジョン（R1・R2）が 1 対 1 ではなく、同じイメージから環境変数や設定変更で別リビジョンが作れると描けているか',
    'サービス（HTTP 待機）とジョブ（Execution 内で Task 並列実行して終了）の終わらせ方の違いが描けているか',
  ],
  minimalCommands: [
    {
      title: '1. 現在の安定版リビジョン名と固定イメージ指紋を確認する（R1 の把握）',
      purpose: '既存 `week01-manual-api` の現行リビジョン名と `@sha256:...` イメージダイジェストを控える。',
      command: `gcloud run revisions list \\
  --service=week01-manual-api \\
  --region=asia-northeast1

# 現行 100% 稼働中のリビジョン名（R1）を指定して固定ダイジェストを確認
gcloud run revisions describe <R1のリビジョン名> \\
  --region=asia-northeast1 \\
  --format="value(status.imageDigest)"`,
      observe: '現行リビジョン（R1）が稼働中で、リビジョンに解決済みの `@sha256:...` ダイジェストが固定されていることを確認する。',
    },
    {
      title: '2. 本番 0% のまま新リビジョン（R2）を配備し、ver2 タグ URL で事前検証する',
      purpose: '第 1 週の環境変数を壊さず `--update-env-vars` で R2 を 0% 配備し、発行されたタグ URL で単体確認する。',
      command: `# 既存イメージのまま環境変数だけ更新し、本番 0% で新リビジョン（R2）を配備
gcloud run services update week01-manual-api \\
  --region=asia-northeast1 \\
  --update-env-vars="APP_VERSION=v2" \\
  --no-traffic \\
  --tag=ver2

# 自動発行されたタグ URL（TAG_URL）を確認（新形式の URL *.asia-northeast1.run.app では手動で ver2--- を足せないため必ず出力値を使う）
gcloud run services describe week01-manual-api \\
  --region=asia-northeast1 \\
  --flatten="status.traffic" \\
  --format="table(status.traffic.tag,status.traffic.url)"

# 確認した <TAG_URL> で入口認証テスト（認証なし → 403 / ID トークン付き → 200）
curl -i <TAG_URL>
curl -i -H "Authorization: Bearer $(gcloud auth print-identity-token)" <TAG_URL>`,
      observe: '出力されたタグ URL（`<TAG_URL>`）を認証なしで呼ぶと `403`、ID トークン付きで呼ぶと `200`（`APP_VERSION` を返す実装なら `v2`、未実装なら `gcloud run revisions describe` で環境変数差分を確認）となり、通常 URL では依然 `R1` が応答することを確認する。',
    },
    {
      title: '3. カナリア配信（ver2=10%）→ 想定障害で R1=100% へ切り戻し＆タグ解除',
      purpose: '再ビルドなしでトラフィック比率を段階切替し、R1 へ 100% 戻す操作とタグ URL の残存・解除を実測する。',
      command: `# カナリア 10% へ切替
gcloud run services update-traffic week01-manual-api \\
  --region=asia-northeast1 \\
  --to-tags=ver2=10

# ロールバック（直前の安定リビジョンへ 100% 戻す）
gcloud run services update-traffic week01-manual-api \\
  --region=asia-northeast1 \\
  --to-revisions=<R1のリビジョン名>=100

# この時点ではタグ URL が残っているため R2 へ届くことを確認
curl -i -H "Authorization: Bearer $(gcloud auth print-identity-token)" <TAG_URL>

# 検証が終わったら ver2 タグ URL を解除する（本番の障害切り戻し時はここまでで R1=100% を維持）
gcloud run services update-traffic week01-manual-api \\
  --region=asia-northeast1 \\
  --remove-tags=ver2

# 解除後にタグ URL が閉じることを確認
curl -i -H "Authorization: Bearer $(gcloud auth print-identity-token)" <TAG_URL>

# 【サンドボックス片付け専用】今回の R2 は無害な検証版のため、後続ラボで最新配備が 100% 流れるよう戻す場合のみ実行
# ※本番の障害切り戻し直後に --to-latest を打つと壊れた新版へ 100% 戻ってしまうため絶対に使わない
gcloud run services update-traffic week01-manual-api \\
  --region=asia-northeast1 \\
  --to-latest`,
      observe: '変更時刻を控え、ビルドが走らないことを確認する。`R1=100` に戻した直後は `--remove-tags=ver2` を打つまで `<TAG_URL>` から R2 に届くこと、解除後に直通が閉じることを確かめる。最後の `--to-latest` は今回の検証用片付け専用であり、本番の障害切り戻しでは実行しない点も押さえる。',
    },
    {
      title: '4. Artifact Registry のタグ vs ダイジェストを確認する',
      purpose: 'Cloud Build が保存したコンテナイメージの `@sha256:` 指紋とリビジョンの参照先を突き合わせる。',
      command: `gcloud artifacts docker images list \\
  asia-northeast1-docker.pkg.dev/<PROJECT_ID>/cloud-run-source-deploy/week01-manual-api \\
  --include-tags`,
      observe: 'Step 2 の `services update` ではイメージは増えず R1・R2 が同じ `DIGEST (sha256:...)` を共有していることを確認する。続けてソースを少し変えて `gcloud run deploy --source=.` を再実行すると新しいダイジェストが 1 つ増え、既存リビジョンは旧ダイジェストに固定されたまま残ることも確認できる。',
    },
  ],
  voiceExplainPrompts: [
    '「なぜ Cloud Run で毎晩 20 分かかるバッチを HTTP サービスの裏スレッドではなくジョブで動かすべきか？」をメモなしで 30 秒説明する。',
    '「起動（Ready）・入口認証（Invoker）・トラフィック配分（%）・業務応答の違い」と「なぜ再ビルドなしで切り戻せて、切り戻し直後も新版から応答が残ることがあるか」を説明する。',
    '「同時処理枠（台数 × 同時実行数）と処理時間が 429 をどう決めるか」「`@sha256:` イメージ指紋とリビジョンの違い」を説明し、観測結果・片付け状況を `PROGRESS.md` と `CHECKLIST.md` に記録する。',
  ],
  hiddenActorsTitle: '実機で踏みがちな「裏の登場人物」（4 つの別主体）',
  hiddenActors: [
    {
      label: '① 開発者 / CI（デプロイ担当者）',
      detail: 'Cloud Run の設定変更権限（`roles/run.developer` 等）と、実行時 SA を割り当てる `actAs` を持つ。別プロジェクトのイメージを指定する場合は自身にも参照権限が必要になる。',
    },
    {
      label: '② Cloud Build ビルド用 SA（第 1 週で実測した製造役）',
      detail: '`gcloud run deploy --source .` の裏でソース用 GCS からコードを読み、イメージをビルドして Artifact Registry へ push する主体（ソース読込・AR 書込・ログ書込権限が必要）。',
    },
    {
      label: '③ Cloud Run サービスエージェント（起動前の配送員）',
      detail: '`service-PROJECT_NUMBER@serverless-robot-prod.iam.gserviceaccount.com`。コンテナ起動前に Artifact Registry からイメージを pull する Google 管理 ID。別プロジェクトの共有 AR を使うときは**実行時 SA ではなくここ**に `roles/artifactregistry.reader` を付ける。',
    },
    {
      label: '④ 実行時 SA（起動後の接客係）',
      detail: 'コンテナ起動後にアプリコードが業務データ用の GCS や Firestore を読むときに名乗る自作 SA。起動前のイメージ pull やビルドには使われない。',
    },
  ],
  hierarchyLevelsTitle: '実機で迷いやすい「設定の 3 階層」（どこで効くか）',
  hierarchyLevels: [
    {
      label: '第 1 層：プロジェクト × リージョンのクォータ',
      detail: 'リージョン内の全サービスが共有する総 vCPU・総メモリ・API レートの天井。ここを超えると別サービスも含めて新規起動が制限される。',
    },
    {
      label: '第 2 層：サービス設定（入口・配分・サービス単位台数）',
      detail: 'どのリビジョンへ何 % 流すか（トラフィック配分）、入口認証（`--no-allow-unauthenticated`）、Ingress（ネットワークの入口制限、第 5 週）、サービス単位の最小・最大台数（`--min` / `--max`）など。ここを変えても新しいリビジョンは作られない。',
    },
    {
      label: '第 3 層：リビジョン設定（不変スナップショットの中身）',
      detail: '固定されたイメージダイジェスト、環境変数、CPU/メモリ、`concurrency`、リビジョン単位の最小・最大台数（`--min-instances` / `--max-instances`）、実行時 SA。1 項目でも変えて配備すると既存版は書き換わらず新しいリビジョンが 1 つ生成される。',
    },
  ],
};

export const WEEK02_LESSONS: LessonData[] = [
  {
    id: 'w02-p0',
    week: 2,
    part: 0,
    domain: '全体マップ',
    shortTitle: '今週の全体マップ＆前提ワード',
    title: '第2週 全体マップ：昼の検索・夜の更新・配備の倉庫',
    tagline: '同じシステムが「昼の検索（サービス）」「夜の更新（ジョブ）」「配備時（倉庫）」でどう動くか、そしてイメージ・リビジョン・インスタンスの 3 軸を 1 枚で掴む',
    story: {
      episodeLabel: '第2週プロローグ',
      hookTitle: '「安全に動いた」の先へ――運用とリリース 4 つの相談',
      request:
        '第 1 週で作った社内マニュアル API（`week01-manual-api`）が、最小権限・キーレス認証・予算通知付きで試験運用に入った。月曜朝の定例会議で、サポート部長・ドキュメント運用チーム・SRE 担当から「今月中に本番水準へ引き上げたい」と 4 つの相談が同時に挙がる。\n毎晩 20 分かかる PDF 1,000 件の検索索引バッチ、業務を止めず再ビルドなしで戻せる段階リリース、朝 9 時の初回アクセスだけ 4 秒待たされる遅延の解消、そしてチームで共有するコンテナイメージの再現性と権限管理だ。',
      goal:
        '個別フラグの暗記に入る前に、「昼の検索（Cloud Run サービス）」「夜の索引更新（Cloud Run ジョブ）」「配備時の倉庫（Artifact Registry）」がいつどう関わるのか、そして「イメージ」「リビジョン」「インスタンス」の 3 つの境界を 1 枚の地図で押さえる。',
      challenge:
        '第 2 週では「イメージ」「ダイジェスト」「リビジョン」「インスタンス」「同時実行数」「コールドスタート」「サービスエージェント」と似た言葉が一気に増える。とくに「ビルドしたイメージ」と「設定込みのリビジョン」を 1 対 1 だと思い込むと、後の週で環境変数変更や切り戻しの挙動を見誤りやすい。',
      nextBridge: {
        nextLessonId: 'w02-p1',
        nextLabel: '第5話：Cloud Run サービス vs ジョブへ',
        teaser:
          '昼の検索・夜の更新・配備時の地図が揃いました。定例会議で最初に取り上げたのは、ドキュメント運用チームからの「毎晩 20 分かかる PDF 索引バッチも、今の Cloud Run サービスにそのまま載せられますよね？」という相談でした。',
      },
    },
    visualTypeLabel: '昼・夜・配備時の切替全体図 ＋ 3 軸対応',
    estimatedMinutes: 4,
    examQuiz: {
      title: '第2週ウォーミングアップ：3 つの要素の役割分担',
      scenario:
        'Cloud Run で安全にアプリを更新し続ける設計を考えます。「ビルド済みコンテナの保管」「版の固定と切り戻し」「毎晩 20 分の夜間バッチ実行」を担う組み合わせとして最も適切なものはどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '保管＝Cloud Storage、切り戻し＝毎回ソースから再ビルド、夜間バッチ＝HTTP サービスで 20 分間接続を維持して実行。',
          correct: false,
          rationale:
            'コンテナイメージの保管には Artifact Registry を使います。障害のたびに再ビルドすると復旧が遅れ、HTTP サービスで長時間バッチを回すのもタイムアウトや並列制御の面で不適切です。',
        },
        {
          id: 'B',
          label: 'B',
          text: '保管＝Artifact Registry（ダイジェスト固定）、切り戻し＝不変リビジョンのトラフィック切替、夜間バッチ＝Cloud Run ジョブ。',
          correct: true,
          rationale:
            '正解。Artifact Registry に不変の完成品（`@sha256:` ダイジェスト）を保管し、HTTP 公開はサービス＋リビジョン配分切替、完結型バッチはジョブに役割分担するのが標準設計です。',
        },
        {
          id: 'C',
          label: 'C',
          text: 'すべてを 1 台の Compute Engine VM に載せ、SSH でログインして手動でコンテナを差し替える。',
          correct: false,
          rationale:
            'OS パッチ管理や手動差し替えの事故リスクが大きく、従量課金・自動伸縮できるサーバーレス実行基盤の利点を失います。',
        },
      ],
      summary:
        '第 2 週は「倉庫（Artifact Registry）→ 実行形態（サービス vs ジョブ）→ 版と配分（リビジョン＆トラフィック）→ 伸縮（スケール＆処理枠）」の 4 つのテーマを一連の流れで整理します。',
    },
    thinkingChart: [
      {
        label: '1. 「配備時の動き」と「実行時の動き」を分ける',
        detail:
          '社員の検索リクエストが毎回 Artifact Registry を通るわけではない。配備時に倉庫からイメージ指紋（`@sha256:...`）を固定し、昼の検索や夜の更新はその固定設定から起動して動く。',
      },
      {
        label: '2. 「待ち受け」か「やり切り」かで実行形態を選ぶ',
        detail:
          'HTTP リクエストに応答し続けるなら「Cloud Run サービス」、起動して処理を終えたら終了するバッチなら「Cloud Run ジョブ」。同じイメージから起動コマンドを切り替えて両方で動かすことも、用途別にイメージを分けることもできる。',
      },
      {
        label: '3. 「イメージ」「リビジョン」「インスタンス」の 3 軸を切り離す',
        detail:
          'イメージはビルド済みの箱（`@sha256:...`）、リビジョンはその箱に環境変数や上限を束ねた不変の版（R1・R2）、インスタンスは今この瞬間に動いている稼働台数。',
      },
    ],
    deepDiveParagraphs: [
      {
        heading: 'この週で絶対に混同しない 3 つの軸：「イメージ」「リビジョン」「インスタンス」',
        body: 'Cloud Run を学び始めると、「イメージ」「リビジョン」「インスタンス」の 3 つが頭の中で溶け合いがちです。とくに「新リビジョンを作った＝新しいイメージをビルドした」と 1 対 1 に思い込むと、設定変更だけの配備や切り戻しでつまずきます。\n**イメージ（Image）**は Artifact Registry に保管するビルド済みの完成品で、中身から計算される固有指紋（`@sha256:...` ダイジェスト）で識別します。\n**リビジョン（Revision）**は「どのイメージ指紋を、どの環境変数・CPU/メモリ・実行時 SA で動かすか」を丸ごと凍結した不変の版（R1・R2）です。イメージが 1 つだけでも、環境変数を変えれば別リビジョンが増えます。\n**インスタンス（Instance）**は、そのリビジョンを今この瞬間に動かしているコンテナの稼働台数です。アクセスがなければ 0 台に縮み、アクセスが集中すれば複数台へ自動で増えます。',
        callout: '「何の中身か（イメージ `@sha256:`）」「どの設定の版へ流すか（リビジョン＆トラフィック）」「今何台動かすか（インスタンス＆同時実行数）」を 3 層で分けて考えます。',
      },
      {
        heading: 'なぜ配備と実行のあいだに「倉庫（Artifact Registry）」が挟まるのか',
        body: 'もし本番リクエストのたびにソースコードから直接ビルドしていたら、外部ライブラリの更新で昨日と違う挙動になったり、起動に何分も掛かったりします。\n先にビルド済みのコンテナイメージを Artifact Registry へ保管し、Cloud Run の各リビジョンから `@sha256:...` の固有指紋で参照しておくからこそ、同じバイナリを何台でも再現よく起動でき、障害時にも再ビルドを待たずに旧リビジョンへトラフィックを戻せます。',
      },
    ],
    miniQuiz: {
      prompt: 'アクセスが急増したとき、自動で増えるのは「イメージ」「リビジョン」「インスタンス」のどれですか？また、同じイメージのまま環境変数だけ変えて配備したときに増えるのはどれですか？',
      answer: 'アクセス急増で自動で増えるのは「インスタンス（稼働台数）」です。同じイメージのまま環境変数だけ変えて配備したときに増えるのは「リビジョン（不変の版）」で、イメージ自体は増えません。',
    },
    flipCondition:
      '通常の Web API や完結型バッチを最小運用で動かすなら Cloud Run が第一候補ですが、Kubernetes 固有の細かなネットワーク制御や常駐デーモン、ステートフルな Pod 群が要件に加わった場合は、第 7 週で学ぶ GKE へ判断が移ります。',
    docLinks: [
      { label: 'Cloud Run の概要（サービスとジョブ）', url: 'https://docs.cloud.google.com/run/docs/overview/what-is-cloud-run' },
      { label: 'Artifact Registry の概要', url: 'https://docs.cloud.google.com/artifact-registry/docs/overview' },
    ],
    ankiCardIds: ['pca-w02-001 〜 pca-w02-016（Part 1〜4 で全 16 枚）'],
    labPredictionPrompt:
      '第 2 週の 4 単元を通して、`week01-manual-api` で確認したい操作と疑問はどれか？',
    labGuide: WEEK02_CORE_LAB_GUIDE,
  },
  {
    id: 'w02-p1',
    week: 2,
    part: 1,
    domain: '実行モデル',
    shortTitle: 'Cloud Run サービス vs ジョブ',
    title: 'Cloud Run サービス vs ジョブの設計境界',
    tagline: '「HTTP を待ち受け続ける窓口（サービス）」と「作業を終えたら終了コード 0 で帰る作業班（ジョブ）」を、時間の使い方と再試行の範囲で切り分ける',
    story: {
      episodeLabel: '第5話',
      hookTitle: '夜間 20 分の索引バッチも今の Cloud Run に載せていい？',
      request:
        'ドキュメント運用チームから「製品マニュアル PDF が 1,000 件を超えた。毎晩午前 2 時に Cloud Storage の `manual-docs` バケットを読み込み、検索用インデックスを作り直す夜間バッチを動かしたい。全件で約 20 分かかるが、第 1 週と同じ Cloud Run で運用を揃えたい」と相談を受けた。',
      goal:
        '昼間の検索 API（`week01-manual-api`）の安定性を脅かさず、同じコンテナ技術・専用実行時 SA・従量課金のまま、毎晩の重い索引更新を複数タスク並列かつ失敗部分だけの自動再試行付きで確実に完了させる。',
      challenge:
        '最初、チーム内では「既存の HTTP サービスに `/run-batch` を 1 本足して Cloud Scheduler から叩けば早い」という案が出た。ところが整理すると、20 分間 HTTP 接続を繋ぎっぱなしにすれば呼び出し側タイムアウトに引っかかり、逆にすぐ受付返事（`202 Accepted`）だけ返して裏スレッドへ逃がすと応答後の CPU 制限やコンテナ回収で途中停止してしまう。さらに 800 件目で失敗したとき、失敗した範囲だけをやり直す仕組みも自前になる。',
      nextBridge: {
        nextLessonId: 'w02-p2',
        nextLabel: '第6話：リビジョン・トラフィック段階切替＆ロールバックへ',
        teaser:
          '夜間バッチは「Cloud Run ジョブ＋Cloud Scheduler」へ綺麗に切り離せた。翌週には昼間のマニュアル検索 API に新ロジックを載せる本番リリースが迫ってくる。条件は「昼休みに無停止、問題が出たら再ビルドなしで戻せる安全網」だ。',
      },
    },
    visualTypeLabel: '時間軸ライフサイクル対比 ＋ Job/Execution/Task 包含図',
    estimatedMinutes: 6,
    foundationIntro: {
      heading: 'まず押さえる前提：プログラムの 2 つの終わり方（$PORT 待ち受け vs 終了コード）',
      body: '手元の PC で `python3 batch.py` のような集計スクリプトを動かすと、処理を終えた瞬間にプログラムが終了してターミナルの入力待ちへ戻ります。このときプログラムは OS へ「終了コード（Exit Code：`0`＝正常完了、`1` など `0` 以外＝失敗）」を必ず 1 つ返します。\n一方、Web アプリのサーバーを起動すると、プログラムは自動では終わらず、指定された受付番号（ポート番号、環境変数 `$PORT`、例：`8080`）を開いて外部からの HTTP 通信を待ち受け続けます（これを「ポートをリッスンする」と言います）。\nまた Web API で「受付だけ先に済ませて `202 Accepted` を返し、重い処理は裏スレッド（応答後に別系統で走らせ続ける処理）へ回す」手法は、24 時間動き続ける常駐サーバーでは使えても、リクエスト単位で CPU を制御する Cloud Run サービスではそのまま通用しません。',
      callout: '「HTTP ポートで待ち受け続けて返事をする」か、「やり切って終了コード `0` でプロセスを終わらせる」か。この根本契約の違いがサービスとジョブの境界です。',
    },
    examQuiz: {
      title: '毎晩 20 分かかる PDF 索引バッチの実行基盤は？',
      scenario:
        'Cloud Storage に置かれた製品マニュアル PDF 1,000 件を毎晩 2 時に読み込み、テキスト抽出と索引生成を行うコンテナ処理があります。完了まで約 20 分かかり、複数タスクに分割して並列実行したいです。HTTP 応答は不要です。最適な構成はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '既存の Cloud Run サービスに `/batch` エンドポイントを追加し、Cloud Scheduler から HTTP POST で 20 分間レスポンスを待ち続ける。',
          correct: false,
          rationale:
            'サービスは HTTP リクエスト応答向けです。長時間の HTTP 接続維持は呼び出し側のタイムアウトや切断、並列タスク分割の面で不向きです。',
        },
        {
          id: 'B',
          label: 'B',
          text: 'Cloud Run ジョブとして配備し、`--tasks` で複数タスクへ分割並列実行する。毎晩の起動トリガーに Cloud Scheduler を使う。',
          correct: true,
          rationale:
            '正解。Cloud Run ジョブはポート待ち受け不要で、処理を完了すると終了コード `0`（`exit 0`）で終了します。複数タスク並列（`CLOUD_RUN_TASK_INDEX`）や失敗タスク単位の再試行にも標準対応します。',
        },
        {
          id: 'C',
          label: 'C',
          text: 'Compute Engine VM を 24 時間起動し続け、VM 内の cron で毎晩コンテナを実行する。',
          correct: false,
          rationale:
            '1 日 20 分しか使わない処理のために 24 時間分の VM 料金と OS パッチ管理が発生し、サーバーレスの利点を活かせません。',
        },
        {
          id: 'D',
          label: 'D',
          text: 'Cloud Run サービスの `min-instances` を 10 に増やし、`202 Accepted` を返した後のバックグラウンドスレッドでバッチを回す。',
          correct: false,
          rationale:
            'Cloud Run サービスの既定（リクエストベース課金）では HTTP 応答返却後に CPU が極端に絞られ、スケールダウンやコンテナ回収で裏スレッドが途中終了します。',
        },
      ],
      summary:
        'HTTP で応答を返すなら「Cloud Run サービス」、HTTP ポートを持たず処理をやり切って `exit 0` で終了するなら「Cloud Run ジョブ」。同じ Cloud Run でもライフサイクルと契約が異なります。',
    },
    thinkingChart: [
      {
        label: '1. 入口と終わらせ方を見る（HTTP 応答か、プロセス終了か）',
        detail:
          'ポート（`$PORT`）を開いてリクエストに返事し続けるなら「サービス」。DB マイグレーション・集計・PDF 変換など処理を終えて `exit 0` で終わるなら「ジョブ」。',
      },
      {
        label: '2. 実行時間と CPU 割り当ての前提を確認する',
        detail:
          'サービスはリクエスト処理中のみ CPU が割り当てられるのが既定（最大 60 分）。ジョブは起動から終了まで継続して CPU が使え、タスク単位で既定 10 分・`--task-timeout` で最大 7 日（168 時間）まで延ばせる。',
      },
      {
        label: '3. 並列分担と失敗時の再試行単位を確認する',
        detail:
          'ジョブは 1 回の実行（Execution）の中で複数タスク（Task 0〜N-1）を並列起動でき、`CLOUD_RUN_TASK_INDEX` を手掛かりにアプリ側で担当範囲を分ける。失敗時は成功済みタスクに触れず失敗タスクだけ再試行される。',
      },
    ],
    deepDiveParagraphs: [
      {
        heading: 'なぜ HTTP サービスの中で重いバッチを回してはいけないのか',
        body: 'Cloud Run サービス（HTTP 受付型）は、「リクエストが届いてからレスポンスを返すまで」を 1 仕事として設計されています。既定の課金・CPU 設定（リクエストベース課金）では、レスポンスを返した瞬間にコンテナの CPU 割り当てが極端に絞られ、無通信が続けばコンテナ自体も停止します。\nそのため「すぐ `202 Accepted` を返して裏スレッドで 20 分処理する」実装は、応答後に処理が止まるリスクを抱えます（なお常時 CPU を割り当てるインスタンスベース課金へ変えても常時課金が増えるうえ、HTTP 応答後の裏処理はデプロイやスケールダウン（台数縮小）時のインスタンス終了から保護されず、並列タスク単位の再試行も得られません）。一方「20 分間 HTTP 接続を繋ぎっぱなし」にすると、途中のプロキシや Cloud Scheduler のタイムアウト制限に当たりやすく、1,000 件を 4 並列で分担・部分再試行する仕組みも自前で組む羽目になります。',
        callout: '「HTTP ポートで待ち受けて返事をするか」「`exit 0` でやり切って終わるか」を見れば、サービスとジョブの境界は明確に分かれます。',
      },
      {
        heading: 'ジョブの 3 層構造：Job 定義・Execution（実行）・Task（並列作業）',
        body: 'ジョブは処理の工程ではなく、「設計図 → 1 回分の実行 → その中の並列作業」という包含関係で捉えると迷いません。\n**Job（定義）**は、使うコンテナイメージ・実行時 SA・タスク数（`--tasks`）・リトライ回数（`--max-retries`）・タイムアウトをまとめた設計図です。\n**Execution（実行）**は、「月曜 02:00 の 1 回分」「火曜 02:00 の 1 回分」という毎回の実行単位です。\n**Task（タスク）**は、1 回の Execution の内側で並列に動く個別のコンテナです。たとえば `--tasks=4` とすれば、各コンテナに `CLOUD_RUN_TASK_INDEX`（`0`〜`3`）と `CLOUD_RUN_TASK_COUNT`（`4`）が渡るため、アプリ側で「Task 2 は PDF 501〜750 件」と担当を分けられます。\nTask 2 だけが `exit 1` で落ちても、すでに `exit 0` で終わった Task 0・1・3 はやり直さず、Task 2 だけが `max-retries` の範囲で再試行されます。なお再試行では同じ担当範囲がもう一度最初から走るため、途中まで書いたデータが二重登録されて結果が壊れないよう、PDF の ID や日付をキーに上書き更新する設計（**冪等設計**）にしておく必要があります。',
      },
      {
        heading: '起動トリガーと認証の違い',
        body: '呼び出し元の具体例も両者で異なります。\n**Cloud Run サービス**の呼び出し元は社内ポータルのブラウザ、他マイクロサービス、Pub/Sub Push、Cloud Tasks（個別の非同期キュー、第 3 週）などで、HTTP 経由で呼び出し、非公開サービスなら `roles/run.invoker` と OIDC ID トークンが必要です。\n**Cloud Run ジョブ**の起動トリガーは Cloud Scheduler（定時実行）、Cloud Workflows（複数処理を順番に繋ぐワークフロー基盤）、`gcloud run jobs execute`（手動実行）などで、呼び出し先は `*.run.app` の独自アプリではなく Google API（`run.googleapis.com`）のジョブ実行 API になるため、起動用の専用 SA に `roles/run.invoker` 等を最小権限で付与し、Google API 呼び出し用の OAuth アクセストークンで認証します。',
      },
    ],
    miniQuiz: {
      prompt: 'Cloud Run ジョブのコンテナは、Cloud Run サービスと同じように `$PORT`（例：8080 番ポート）で HTTP サーバーを待ち受ける必要がありますか？',
      answer: '不要です。ジョブはポートをリッスンせず、スクリプトやコマンドを実行して処理が終わったら終了コード `0` でプロセスを終了させます。逆にサービスは起動時に指定ポートで待ち受けないと起動確認（Startup Probe、第 6 話で詳説）を通過できず稼働可能（Ready）になりません。',
    },
    flipCondition:
      '毎晩 20 分の一括バッチなら Cloud Run ジョブが適しますが、もし「1 件 2 秒で終わる短い非同期処理を、ファイルアップロードのたびに毎分何百回も即時処理したい」という条件に変わると、毎回ジョブの Execution を立ち上げるより Cloud Tasks や Pub/Sub から Cloud Run サービス（HTTP）へ Push する構成へ判断が反転します。',
    docLinks: [
      { label: 'Cloud Run ジョブの作成と実行', url: 'https://docs.cloud.google.com/run/docs/create-jobs' },
      { label: 'サービスとジョブの使い分け', url: 'https://docs.cloud.google.com/run/docs/overview/what-is-cloud-run' },
      { label: 'Cloud Scheduler によるジョブ定期実行', url: 'https://docs.cloud.google.com/run/docs/execute/jobs-on-schedule' },
    ],
    ankiCardIds: ['pca-w02-001', 'pca-w02-002', 'pca-w02-003', 'pca-w02-004'],
    labPredictionPrompt:
      'もし HTTP ポートをリッスンしないバッチ用コンテナを誤って Cloud Run サービスとして配備したら、どの段階で失敗するか？',
    labGuide: {
      title: 'Part 1 実測メモ：Cloud Run ジョブの 4 タスク並列と部分再試行を確認',
      sandboxSummary:
        '【単元別の確認手順（任意）】週末の統合ラボとは別に、ジョブの `Execution / Task` 構造と `CLOUD_RUN_TASK_INDEX` の動きを Google 提供の公開クイックスタートイメージ（US ホスト上の学習用サンプル）で軽く試す手順です。本番では同リージョンの独自イメージを配置します。確認後は必ずジョブを削除して片付けます。',
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1（思考確認）：HTTP ポート（`$PORT`）を開かないバッチ用スクリプトを、誤って Cloud Run「サービス」として配備すると、何が失敗理由として表示されるか？',
          placeholder: '例：コンテナがポート 8080 をリッスンせず起動確認（Startup Probe）に失敗し、稼働可能（Ready）にならず配備失敗になるはず…',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：Cloud Run ジョブで `--tasks=4` のうち Task 2 だけが途中エラー（`exit 1`）になった場合、ジョブ全体の再試行はどう動くか？',
          placeholder: '例：成功した Task 0・1・3 はやり直さず、失敗した Task 2 だけが `max-retries` の回数まで自動再試行されるはず…',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：既存の `week01-manual-api`（サービス）と新しい夜間バッチ（ジョブ）は、同じ専用実行時 SA を使い回すべきか、分けるべきか？',
          placeholder: '例：API は読み取り専用（Object Viewer）、索引バッチは書き込みが必要なら、最小権限のため実行時 SA を分けるべき…',
        },
      ],
      handDrawTheme:
        '紙や iPad に「昼の HTTP サービス（`$PORT` 待ち受け → 応答後に CPU 制限・`202` 裏スレッドは途中停止）」と「夜のジョブ（`Job 定義` → 1 回分の `Execution` → 並列 `Task 0〜3`・`exit 0` 終了・失敗タスクのみ再試行）」を上下で対比して描く。',
      handDrawChecklist: [
        'サービスは HTTP ポート待ち受け＆リクエスト間のみ CPU 稼働（既定）、ジョブは起動〜`exit 0` まで継続稼働と描き分けられているか',
        '`Job 定義 → Execution → Task 0〜3` が工程の矢印ではなく包含関係で描けているか',
        '失敗した Task 2 だけ再試行され、再実行による二重登録を防ぐ冪等設計が必要な理由を添えられているか',
      ],
      minimalCommands: [
        {
          title: '1. 4 タスク並列と部分再試行をテスト用ジョブで確認する',
          purpose: 'ポートを持たないコマンドが `CLOUD_RUN_TASK_INDEX`（0〜3）を受け取って並列実行・`exit 0` で終了する様子と、失敗タスクのみ再試行される挙動を確認する。',
          command: `gcloud run jobs create week02-index-demo \\
  --region=asia-northeast1 \\
  --image=us-docker.pkg.dev/cloudrun/container/job-quickstart \\
  --service-account=<専用実行時SA> \\
  --tasks=4 \\
  --max-retries=2 \\
  --task-timeout=10m

# まず全タスク正常終了を確認
gcloud run jobs execute week02-index-demo \\
  --region=asia-northeast1 \\
  --wait

# 部分再試行を観測したい場合：確率で失敗させ、落ちたタスクだけ再試行される様子を確認
gcloud run jobs execute week02-index-demo \\
  --region=asia-northeast1 \\
  --update-env-vars="FAIL_RATE=0.5" \\
  --wait`,
          observe: '1 回の Execution の中で Task 0〜3 が並列完了し、完了後に稼働コンテナが残らないこと、`FAIL_RATE=0.5` では失敗したタスクのみ再試行されることを確認し、終了後は `gcloud run jobs delete week02-index-demo --region=asia-northeast1` で片付ける。',
        },
      ],
      voiceExplainPrompts: [
        '「なぜ毎晩 20 分かかるバッチを Cloud Run サービスの `202 Accepted`＋裏スレッドではなく Cloud Run ジョブで動かすべきか？」を 30 秒で説明する。',
        '「Job 定義・Execution・Task の包含関係」と「失敗タスクだけ再試行されるときに冪等性が必要な理由」を説明する。',
      ],
      hiddenActorsTitle: WEEK02_CORE_LAB_GUIDE.hiddenActorsTitle,
      hiddenActors: WEEK02_CORE_LAB_GUIDE.hiddenActors,
      hierarchyLevelsTitle: WEEK02_CORE_LAB_GUIDE.hierarchyLevelsTitle,
      hierarchyLevels: WEEK02_CORE_LAB_GUIDE.hierarchyLevels,
    },
  },
  {
    id: 'w02-p2',
    week: 2,
    part: 2,
    domain: 'リリース',
    shortTitle: 'リビジョン・段階切替＆ロールバック',
    title: 'リビジョン・トラフィック段階切替＆ロールバック',
    tagline: '「起動・Ready」「入口認証」「トラフィック配分」「業務応答」の 4 関門と、通常 URL／`ver2` タグ URL の 2 経路、切り戻し中の残留応答までを掴む',
    story: {
      episodeLabel: '第6話',
      hookTitle: '新バージョンで 500 急増！再ビルドなしで戻せる？',
      request:
        '環境変数で新しい検索ロジックを有効化したマニュアル API の新版（リビジョン `R2`）が完成した。サポート部長からは「コールセンターは昼も稼働中なので無停止で切り替えてほしい。もしエラーや回答崩れが出たら、再ビルドを待たずに前の安定版（`R1`）へ戻せる手順を確かめてから出してほしい」と念を押された。',
      goal:
        '本番ユーザーへ 1 件も流さない状態でクラウド実環境の `R2` を `ver2` タグ URL で事前検証し、問題なければ `10% → 50% → 100%` と段階移行する。異常時は再ビルドせずトラフィック配分だけ `R1=100%` へ戻し、反映後にエラーが収まったことまで確認する手順を確立する。',
      challenge:
        '普段通りに `gcloud run deploy` を打つと、コンテナが起動（Ready）した瞬間に本番トラフィックの 100% が `R2` へ切り替わる。厄介なのは「起動チェックに通った＝業務ロジックが正しい」ではない点だ。特定型番の検索だけで `500` を返す不具合が潜んでいれば、そのまま全利用者に影響が出てしまう。また `R1=100%` へ切り戻しても、直後のログに `R2` の `500` が数件残って慌てる事故も起きやすい。',
      nextBridge: {
        nextLessonId: 'w02-p3',
        nextLabel: '第7話：スケーリング・同時実行数・コールドスタートへ',
        teaser:
          'タグ URL 検証 → 10% カナリア → ロールバックと復旧確認の手順が定着し、新版も無事 100% 展開できた。ところが全社公開した翌朝、サポート窓口から「朝 9 時の 1 人目だけ 4 秒近く固まる」という相談が届く。',
      },
    },
    visualTypeLabel: '2 経路サービス配線図 ＋ 切り戻し同期タイムライン',
    estimatedMinutes: 7,
    foundationIntro: {
      heading: 'まず押さえる前提：「起動できた（Ready）」と「業務が正しい（200 OK）」は別物',
      body: 'Cloud Run に新しいリビジョンを配備すると、まず基盤側が「コンテナが立ち上がって `$PORT` を開けたか」を自動で点検します（これが **Startup Probe** です）。点検を通過するとリビジョンは **Ready** 状態になり、通過できなければ旧リビジョンがそのまま本番を守り続けます。\nただし Startup Probe が確認するのは「店が開店準備を終えてドアを開けられるか」までです。特定の検索キーワードでアプリが `500 Internal Server Error` を返す業務バグがあっても、リビジョン自体は `Ready` のままになります。だからこそ、本番 URL に流す前に専用ドア（リビジョンタグ URL：`https://ver2---...`、小文字英数字とハイフンで指定）で確かめ、そのあと 10% カナリアで実測します。',
      callout: '本番の「通常 URL」と、特定リビジョンへ直通する「タグ URL」は同じサービス内の独立した 2 経路ですが、非公開サービスなら両方とも入口認証（Invoker＋ID トークン）を通ります。',
    },
    examQuiz: {
      title: '本番へ流さず新リビジョンを検証し、段階切替する手順は？',
      scenario:
        '稼働中の非公開 Cloud Run サービス（現在 `R1` が 100%）に新リビジョン `R2` を配備します。いきなり本番ユーザーへ当てず、まず担当者だけが `R2` を動作確認し、その後 10% のトラフィックを流して異常がなければ 100% へ切り替えたいです。最適な手順はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '通常通り配備して `R2` に 100% 切り替え、エラーログが出たら旧ソースコードを取り出して再ビルド・再配備する。',
          correct: false,
          rationale:
            '事前検証なしに全ユーザーへ影響が及び、障害時も再ビルドに数分かかるため復旧が遅れます。',
        },
        {
          id: 'B',
          label: 'B',
          text: '`--no-traffic --tag=ver2` で本番 0% のまま配備し、専用タグ URL で動作確認後、`update-traffic` で 10% → 100% へ段階切替する。異常時はトラフィックだけ `R1=100%` へ戻す。',
          correct: true,
          rationale:
            '正解。リビジョンは不変（Immutable）なため、`--no-traffic` で起動・Ready とタグ URL 検証を終えてから段階配信でき、異常時も再ビルドせず `R1` へ配分を戻せます。',
        },
        {
          id: 'C',
          label: 'C',
          text: '別名の新しい Cloud Run サービス `week01-manual-api-v2` を毎回作り、全社内クライアントの接続先 URL を手動で書き換えてもらう。',
          correct: false,
          rationale:
            'サービス URL が変わると全呼び出し元の修正が必要になり、同一 URL 上での割合分割（カナリア配信）や切り戻しができません。',
        },
        {
          id: 'D',
          label: 'D',
          text: '`R1` リビジョンを削除してから `R2` を配備し、旧コンテナと混ざらないようにする。',
          correct: false,
          rationale:
            '安定稼働していた `R1` リビジョンを消すと、問題発生時にトラフィックを戻せる先を失います。',
        },
      ],
      summary:
        'Cloud Run のリビジョンは不変スナップショット。`0% タグ検証（--tag=ver2） → 10% カナリア → 50% → 100%` の段階切替と、ルーティング変更だけのロールバックが基本手順です。',
    },
    thinkingChart: [
      {
        label: '1. 4 つの関門を独立して切り分ける',
        detail:
          '① 起動・Ready（Startup Probe 通過）→ ② 入口認証（`roles/run.invoker`＋ID トークン）→ ③ トラフィック配分（通常 URL の % またはタグ URL）→ ④ 業務応答（200 / 500）。',
      },
      {
        label: '2. 0% 配備＋タグ URL で先に確かめる',
        detail:
          '`--no-traffic --tag=ver2` を使うと、本番 URL は `R1=100%` のまま自動発行されたタグ URL（例：`https://ver2---<サービスホスト>`。新形式の URL `*.asia-northeast1.run.app` では `gcloud run services describe` の出力値を使う）で `R2` 単体を検証できる（非公開サービスの入口認証も同様に効く）。',
      },
      {
        label: '3. 異常時は配分を戻し、反映後の新規リクエストで復旧を確かめる',
        detail:
          '安定版 `R1` は不変のまま残るため `update-traffic --to-revisions=<R1>=100` で再ビルド不要。反映前の処理中リクエストや `ver2` タグ URL 経由の応答が残り得るため、反映後の版別ログとエラー率低下を確認する。',
      },
    ],
    deepDiveParagraphs: [
      {
        heading: '再ビルドなしで戻せる仕組みと、切り戻し直後も R2 の 500 が残る理由',
        body: '従来のサーバー運用では 1 台のマシン上でアプリを上書きしていたため、旧版へ戻すには古いコードを取り出して再ビルド・再配置する必要がありました。\nCloud Run では配備のたびに「イメージ指紋・環境変数・実行時 SA・設定」を丸ごと凍結した**不変（Immutable）リビジョン**を作ります。前の `R1` がそのまま無傷で残っているため、ロールバックは「入口の振り分け表（サービス設定）を `R1: 100%` へ書き換えるだけ」で済み、再ビルドは走りません。\nただし、`R1=100%` を指定した瞬間に `R2` のエラーログがすぐゼロになるとは限りません。理由は 2 つあります。\n1 つ目は**切替反映の過渡状態と処理中リクエスト**です。配分変更が反映されるまでの短い移行中に届いたリクエストや、切替反映前に `R2` が受け付けていた処理（例：10 秒かかる検索 B）は、途中で強制切断されず `R2` のまま完了して遅れて `500` を返します。\n2 つ目は **`ver2` タグ URL の残存**です。通常 URL の配分を `R2: 0%` に戻しても、`--remove-tags=ver2` でタグを外さない限り、権限のある呼び出し元がタグ URL を叩けば直接 `R2` に届きます。だからこそ「切り戻しコマンドが通った＝復旧完了」と早合点せず、反映後に通常 URL が受け付けた新規リクエストの版別ログとエラー率低下を観測します。',
        callout: '「コマンド実行時刻」と「新規リクエストが R1 のみになった時刻」と「処理中だった R2 の応答が終わる時刻」を分けて見ると、切り戻し直後の 500 ログに惑わされません。',
      },
      {
        heading: '「配備したのに動かない」を切り分ける 4 つの関門',
        body: '実務や試験で不具合を切り分けるときは、入口から奥へ 4 関門のどこで止まったかを順に確認します。\n**① 起動・Ready**：コンテナが `$PORT` を開けない・起動直後に落ちる場合は Startup Probe に失敗し、新リビジョンは Ready にならず本番トラフィックは旧版 `R1` のまま保護されます。\n**② 入口認証**：Ready なのに `403 Forbidden` が返る場合は、呼び出し元に `roles/run.invoker` がないか ID トークンが付いていません（タグ URL でも同じ）。\n**③ トラフィック配分**：Ready なのに通常 URL から旧版しか返らない場合は、新版の配分が `0%` のままです。\n**④ 業務応答**：`R2` まで届いたのに `500` が返る場合は、アプリコードの不具合や実行時 SA の下流権限不足（GCS 読込不可など）であり、必要に応じて `R1=100%` へ切り戻します。',
      },
      {
        heading: 'トラフィックを戻しても DB の変更は元に戻らない（Expand and Contract）',
        body: 'Cloud Run のロールバックが元に戻せるのは「これから届く HTTP リクエストの行き先」だけです。もし `R2` のリリースと同時にデータベースから `R1` が参照していた旧列を削除してしまうと、トラフィックを `R1=100%` へ戻しても `R1` 自身が DB を読めず復旧できません。\nカナリア配信と切り戻しを安全に成立させるには、DB スキーマ変更を **① Expand（新列を追加し、R1・R2 の両方が動く互換状態にする）→ ② アプリを R2 へ完全移行 → ③ Contract（R1 へ戻す必要がなくなってから旧列を削除）** の 3 段階に分けます。',
      },
    ],
    miniQuiz: {
      prompt: '新リビジョン `R2` が起動時の環境変数不足でクラッシュし、Startup Probe を通過できませんでした。稼働中の `R1`（現在 100%）への本番トラフィックはどうなりますか？',
      answer: '影響を受けず `R1` に 100% 流れ続けます。Cloud Run は新リビジョンが Startup Probe を通過して Ready になるまでトラフィックを切り替えません。',
    },
    flipCondition:
      'アプリ単体の不具合であれば `update-traffic` で `R1=100%` に戻すだけで止血できますが、もし `R2` がすでに共有データベースの旧列削除や破壊的なデータ上書きを伴っていた場合は、トラフィック切り戻しだけでは復旧できず、データ側の復元や後方互換設計（Expand and Contract）が必要になります。',
    docLinks: [
      { label: '段階的ロールアウトとロールバック', url: 'https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration' },
      { label: 'リビジョンの管理（不変スナップショット）', url: 'https://docs.cloud.google.com/run/docs/managing/revisions' },
      { label: 'コンテナのヘルスチェック（Probe）', url: 'https://docs.cloud.google.com/run/docs/configuring/healthchecks' },
    ],
    consoleScreens: [
      {
        id: 'w02-p2-cloud-run-revisions',
        title: 'Cloud Run「リビジョン」タブ＆トラフィック管理',
        menuPath: 'Cloud Run › サービス詳細 › リビジョン',
        consoleUrl: 'https://console.cloud.google.com/run?hl=ja',
        imagePath: './screenshots/week02/w02-p2-cloud-run-revisions.png',
        expectedFile: 'app/public/screenshots/week02/w02-p2-cloud-run-revisions.png',
        width: 650,
        height: 438,
        caption: '不変リビジョン一覧、各版の Ready 状態、トラフィック配分（%）、およびリビジョンタグ URL を確認・変更する画面です。',
        lookFor: [
          {
            label: '「トラフィックを管理」ボタン',
            detail: '再ビルドなしで `R1: 90% / R2: 10%` への分割や、`R1: 100%` へのロールバックを実行する場所です。',
          },
          {
            label: 'リビジョンごとのタグ URL とダイジェスト',
            detail: '本番 0% のまま検証できる `https://<tag>---...` URL と、固定された `@sha256:...` イメージを確認できます。',
          },
        ],
      },
    ],
    ankiCardIds: ['pca-w02-005', 'pca-w02-006', 'pca-w02-007', 'pca-w02-008'],
    labPredictionPrompt:
      '`--no-traffic --tag=ver2` で配備した直後の本番 URL とタグ URL の挙動差、および `R1=100%` 切り戻し直後のログの見え方はどうなるか？',
    labGuide: WEEK02_CORE_LAB_GUIDE,
  },
  {
    id: 'w02-p3',
    week: 2,
    part: 3,
    domain: 'スケール',
    shortTitle: 'スケール・同時実行・コールドスタート',
    title: '自動スケーリング・コールドスタートと設定の 3 階層',
    tagline: 'コールドスタートの 3 対策、同時処理枠（台数 × 同時実行数）と処理時間が 429 を決める仕組み、設定の 3 階層を一本の線で繋ぐ',
    story: {
      episodeLabel: '第7話',
      hookTitle: '朝 9 時の 1 人目だけ 4 秒遅い…でも夜間課金と急増パンクも防ぎたい！',
      request:
        'マニュアル API を全社ポータルへ展開した翌朝、コールセンターから「毎朝 9 時に最初に検索した人だけ 4 秒近く待たされる。2 人目以降は 0.2 秒で返るのに、なぜ朝一番だけ遅いのか」と相談が届いた。同時に財務担当とインフラ担当からも「来月の新製品発表日でアクセスが急増したとき、コンテナが無制限に増えて請求や裏側の DB 接続がパンクしないよう上限を決めたい」と要望が入った。',
      goal:
        '0 台からの起動遅延（コールドスタート）が起きる仕組みと 3 対策の効く場所を整理し、「同時実行数（Concurrency）」「最大台数（`max-instances`）」「1 件の処理時間」が待機列と `429` にどう影響するかを見積もれるようにする。さらに設定の 3 階層を区別する。',
      challenge:
        '会議では「常時 10 台立てておけば速い」「暴走防止で `max-instances=1` に縛ろう」と極端な案が出た。前者では夜間も 10 台分のアイドル課金が膨らみ、後者ではピーク時に処理枠が詰まって `429 Too Many Requests` で業務が止まる。さらに「上限設定を変えたら今の稼働中リビジョンが書き換わるのか」という設定階層の疑問も残った。',
      nextBridge: {
        nextLessonId: 'w02-p4',
        nextLabel: '第8話：Artifact Registry とコンテナイメージ管理へ',
        teaser:
          'コールドスタート対策・同時処理枠の計算・設定の 3 階層まで見通せるようになった。残る宿題はイメージの倉庫管理。週明けにメンバーが `:latest` タグで再配備したところ、「昨日と同じ版に戻したはずなのに別物が動く」という事故が起きる。',
      },
    },
    visualTypeLabel: 'コールドスタート時間軸 ＋ 処理枠マス目シミュレータ ＋ 3 階層包含図',
    estimatedMinutes: 7,
    foundationIntro: {
      heading: 'まず押さえる前提：「I/O 待ち中心」と「CPU 集約・スレッド非安全」の違い',
      body: '1 台のコンテナで同時に何件のリクエストを捌けるかを考えるとき、アプリの中身が「何に時間を使っているか」が分かれ目になります。\n社内マニュアル API のように、Cloud Storage や外部 API・DB に問い合わせて返事を待つ時間が大半を占める処理を **I/O 待ち中心** と言います。返事を待っている間は CPU が空いているため、1 台のコンテナで同時に 40〜80 件を並行処理しても余裕があります（カフェ店員がお湯を沸かす待ち時間に別の注文も受けるイメージです）。\n反対に、動画変換や大規模なローカル計算のように 1 件だけで CPU を 100% 使い切る処理を **CPU 集約**、複数リクエストが同じ共有メモリを同時に書き換えて結果が壊れてしまう実装を **スレッド非安全** と言います。この場合は 1 台に複数リクエストを詰め込んではいけません。',
      callout: '「1 台が同時に何件持てるか（Concurrency）」「最大何台まで増やすか（`max-instances`）」「1 件が何秒で終わるか（処理時間）」の 3 つが揃って初めて、混雑時に捌き切れるかが決まります。',
    },
    examQuiz: {
      title: '朝イチのコールドスタートを抑えつつ暴走課金も防ぐ設定は？',
      scenario:
        '社内マニュアル API は夜間アクセスがゼロになりますが、平日の朝一番の 4 秒の起動遅延（コールドスタート）は抑えたいです。一方で、万が一のループやアクセス急増でもコンテナ台数の暴走や下流 DB の接続過多を防ぎたいです。最も適切な Cloud Run の設計はどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '`min-instances=0` のままにし、Cloud Billing の予算アラートを低く設定してコールドスタートを防ぐ。',
          correct: false,
          rationale:
            '予算アラートは費用通知であり、コンテナの起動遅延とは無関係です。`min-instances=0` では無通信後に 0 台へ縮むため朝一番の起動待ちが残ります。',
        },
        {
          id: 'B',
          label: 'B',
          text: '`min-instances=1` で常時 1 台をウォーム待機させつつ、`max-instances=5` で台数上限の目安を設け、コンテナイメージの軽量化や起動時 CPU ブーストを併用する。',
          correct: true,
          rationale:
            '正解。`min-instances=1` で 1 台目の初回起動待ちを回避でき、`max-instances=5` でスパイク時の台数暴走を抑えられます（夜間アイドル課金とのトレードオフがあり、2 台目以降の急増時は軽量化と CPU ブーストが効きます）。',
        },
        {
          id: 'C',
          label: 'C',
          text: '`concurrency=1` に下げて 1 台あたりの処理を軽くし、`max-instances=1` に固定する。',
          correct: false,
          rationale:
            '`concurrency=1` かつ `max-instances=1` では同時処理枠が 1 件しかなく、2 件目以降は待機列に入り、待機期限までに枠が空かなければ `429` になります。',
        },
        {
          id: 'D',
          label: 'D',
          text: 'Cloud Run ジョブへ移行して 24 時間起動し続ける。',
          correct: false,
          rationale:
            'Cloud Run ジョブはバッチ完結型であり、HTTP リクエストを受け付ける Web API には使えません。',
        },
      ],
      summary:
        'スケール設計は「`min-instances`（ウォーム待機 vs アイドル課金）」「`concurrency`（1 台の処理枠）」「`max-instances`（台数の上限目安）」と「1 件の処理時間」を組み合わせて決めます。',
    },
    thinkingChart: [
      {
        label: '1. コールドスタート対策はコストの低い順に組み合わせる',
        detail:
          'まずイメージ軽量化と初期化削減、次に起動時 CPU ブーストで起動区間を縮める。それでも朝一番の待ち時間を許容できない本番 API にだけ `min-instances >= 1` を置く。',
      },
      {
        label: '2. 同時処理枠（台数 × Concurrency）と処理時間で 429 を見積もる',
        detail:
          '同時到着件数が `max-instances × concurrency` を超えると超過分は待機列に入る。処理が速く待機期限内に枠が空けば完走するが、処理が遅く期限までに空かなければ `429` になる。',
      },
      {
        label: '3. 設定の 3 階層で「変更すると新リビジョンが増えるか」を区別する',
        detail:
          'クォータはリージョン共通の天井、サービス設定は入口・配分（リビジョン不変）、リビジョン設定は環境変数や `concurrency` など（変更すると必ず新リビジョンが生成）。`min/max-instances` はサービス単位・リビジョン単位の両方で設定できる。',
      },
    ],
    deepDiveParagraphs: [
      {
        heading: 'コールドスタートはなぜ起きるか、3 つの対策はどこを縮めるか',
        body: 'Cloud Run の既定（`min-instances=0`）では、アクセスがない時間に稼働台数が 0 台へ縮み、課金もゼロになります（**スケール・トゥ・ゼロ**）。\nところが 0 台の状態で朝一番のリクエストが届くと、Google Cloud の裏側で **① インスタンスの確保 → ② コンテナイメージの読込（配備時に取り込んだイメージの展開） → ③ アプリの初期化と Startup Probe 通過** が終わるまで最初の利用者が待たされます。これが**コールドスタート**です。\n対策はコストの低い順に 3 つあり、時間軸上で縮める場所がそれぞれ違います。\n**① コンテナイメージの軽量化と初期化削減**：不要なパッケージを削り、起動時の重い事前読込を省くことで、取得・初期化の区間そのものを短くします（追加課金ゼロ）。\n**② 起動時 CPU ブースト（Startup CPU Boost）**：コンテナが立ち上がる瞬間だけ一時的に CPU を増強し、初期化区間を速く抜けます。\n**③ `min-instances=1` 以上**：アクセスが来る前から 1 台をウォーム待機させておき、朝一番の 1 件目を即応させます。ただし待機中もアイドル課金が掛かり、さらにアクセス急増で 2 台目・3 台目が必要になったときは、その追加インスタンスでやはり新規起動待ちが起き得ます。だからこそ `min-instances` に頼り切らず、①②と併用するのが基本です。',
        callout: '開発環境や個人サンドボックスは `min-instances=0` でコストを最小に保ち、初回応答の遅れが業務に響く本番 API だけ `min-instances >= 1` とメリハリを付けます。',
      },
      {
        heading: '同時処理枠（max-instances × concurrency）と処理時間が 429 を決める仕組み',
        body: '**同時実行数（Concurrency）**は、1 台のコンテナインスタンスが同時に受け持てる HTTP リクエスト数の上限（既定 80）です。I/O 待ち中心の Web API なら 1 台で 40〜80 件を並行処理できるため、アクセスが増えても少ない台数で済み、新規コンテナを起動する回数（＝コールドスタートの発生回数）も減らせます。\n一方、**`max-instances`** はコンテナ台数の上限目安です。第 1 週で学んだ「暴走課金ガード」だけでなく、**裏側のデータベース（Cloud SQL 等）の最大接続数を超えてパンクさせないための安全弁**としても重要な役割を持ちます。\nここで重要なのが、同時到着リクエストが「台数 × 同時実行数」の同時処理枠を超えたときの動きです。たとえば 3 台 × 50 枠 ＝ 150 枠の状態で 200 件が一斉に到着すると、まず 150 件が処理枠に入り、溢れた 50 件はすぐエラーにはならず**待機列**に入ります。\nもし 1 件の処理が 4 秒で終わるなら、4 秒後に枠が一斉に空くため、待機していた 50 件も待機期限（図の例では 10 秒。実際の待機期限は 10 秒とコンテナインスタンスの平均起動時間の 3.5 倍のうち長い方）の前に枠へ入って全件処理できます。逆に下流 DB の遅延などで 1 件に 12 秒かかる状態だと、10 秒の待機期限が来ても 150 枠が 1 つも空かず、待機列に残っていた 50 件には **`429 Too Many Requests`** が返されます（なおすでに処理枠に入っていた 150 件は完了まで続きます。また `min-instances=1` の状態から急増した瞬間は、2 台目・3 台目のコールドスタートが終わるまでの間、一時的に 1 台分の枠だけで受け止めて残りを待機させます）。',
        callout: '429 が出たときは「台数上限（`max-instances`）」「1 台の枠（`concurrency`）」だけでなく、「1 件の処理時間（下流の遅れ）」と「上位のクォータ」をセットで確認します。',
      },
      {
        heading: '設定の 3 階層：クォータ・サービス・リビジョン',
        body: '「サービス A の上限を上げたのにクォータ上限で起動できず、別サービスまで影響を受けた」「設定を変えたら新しい版が増えた」といった混乱は、設定が効く 3 つの階層を混ぜると起きます。\n**第 1 層：プロジェクト × リージョンのクォータ**。リージョン内の全サービスが共有する総 vCPU・総メモリ・API レートの天井です。ここを使い切ると、別サービスの新規インスタンス起動も制限されます。\n**第 2 層：サービス設定**。トラフィック配分（%）、入口認証（`roles/run.invoker`）、Ingress（ネットワークの入口制限、第 5 週）などが属します。変更しても新しいリビジョンは作られません。\n**第 3 層：リビジョン設定**。イメージ指紋、環境変数、CPU/メモリ、`concurrency`、実行時 SA が属します。1 項目でも変えて配備すると既存版は書き換わらず、新しい不変リビジョンが 1 つ生成されます。\nなお Cloud Run の公式仕様では、最小・最大台数は**サービス単位**と**リビジョン単位**の両方で指定できます。サービス単位の台数設定（`--min` / `--max` やコンソールのサービスレベル設定）なら既存リビジョンのまま上限を変えられますが、リビジョン単位の `--max-instances` や `--min-instances` を変更して配備すると新しいリビジョンが 1 つ生成されます（サービス単位は全リビジョン合計の台数に、リビジョン単位は各リビジョン個別に効きます。単一リビジョン稼働時に両方を指定した場合は、最大台数は小さい方、最小台数は大きい方が効きます）。また最大台数は急激なトラフィック変動時に一時的に超過する場合があるため、絶対の硬い壁ではなく上限目安として余裕を持って設計します。',
      },
    ],
    decisionCasesTitle: '要件別のスケール設定の選び方',
    decisionCases: [
      {
        situation: '個人サンドボックスや社内検証環境（初回 2〜4 秒待ちを許容）',
        choice: '`min-instances=0` ＋ 低い `max-instances`（例：2〜3）',
        whyAndTradeoff: '使わない時間帯の課金をゼロに抑えられる。朝一番だけコールドスタートが起きる。',
      },
      {
        situation: '昼間稼働の社内マニュアル API（初回遅延を抑えつつ DB 接続数も保護）',
        choice: '`min-instances=1` ＋ `concurrency=40〜80` ＋ DB 上限から逆算した `max-instances` ＋ 軽量化＆CPU ブースト',
        whyAndTradeoff: '1 台目の初回待ちを防ぎ、急増時も DB 接続枯渇を抑える。1 台分の夜間アイドル課金が掛かり、2 台目以降の新規起動は軽量化で縮める。',
      },
      {
        situation: '動画変換・ローカル推論など CPU を 100% 使い切る処理やスレッド非安全な処理',
        choice: '`concurrency=1`（またはごく少数）＋ 十分な CPU/メモリ',
        whyAndTradeoff: '既定の `80` のままだと複数リクエストが CPU を奪い合って遅延・タイムアウトやデータ破損が起きる。台数は増えやすいので `max-instances` と費用見積もりを合わせる。',
      },
    ],
    miniQuiz: {
      prompt: '同時リクエスト数が 120 件あり、Cloud Run の `concurrency` が 80、`max-instances` が 5 に設定されています。単純計算で必要なコンテナ台数は何台ですか？また同じ 120 件でも `concurrency=10`・`max-instances=5` ならどうなりますか？',
      answer: '単純計算では `120 ÷ 80 = 1.5` を切り上げて `2` 台で、`max-instances=5` の範囲に収まります（実際の稼働台数は CPU 使用率や起動時間にも左右されます）。一方 `concurrency=10` かつ `max-instances=5` だと同時処理枠が 50 件しかなく、残りの 70 件は待機列に入り、待機期限内に枠が空かなければ `429` が返ります。',
    },
    flipCondition:
      'I/O 待ち中心の通常 Web API では `concurrency` を高め（既定 80）に保って必要台数とコールドスタートを減らすのが基本です。しかし、動画エンコードや大規模ローカル推論のように 1 リクエストで CPU を 100% 使い切る処理や、スレッド非安全なライブラリを動かす条件に変わると、`concurrency=1`（またはごく少数）へ意図的に下げる判断へ反転します。',
    docLinks: [
      { label: '最小インスタンス数の設定', url: 'https://docs.cloud.google.com/run/docs/configuring/min-instances' },
      { label: '最大インスタンス数の設定', url: 'https://docs.cloud.google.com/run/docs/configuring/max-instances' },
      { label: '同時実行数（Concurrency）の設定', url: 'https://docs.cloud.google.com/run/docs/configuring/concurrency' },
      { label: 'コールドスタート最適化のヒント', url: 'https://docs.cloud.google.com/run/docs/tips/general' },
    ],
    ankiCardIds: ['pca-w02-009', 'pca-w02-010', 'pca-w02-011', 'pca-w02-012'],
    labPredictionPrompt:
      '`week01-manual-api` の `concurrency` や環境変数を変更して配備したとき、新しいリビジョンは生成されるか？',
    labGuide: {
      title: 'Part 3 実測メモ：concurrency・コールドスタート・min-instances の解除を確認',
      sandboxSummary:
        '【単元別の確認手順（任意）】週末の統合ラボに加えて、`--concurrency` 更新による新リビジョン生成、無通信後のコールドスタート観測、および `min-instances=0` への戻しを確認する手順です。',
      predictions: [
        {
          id: 'pred-1',
          question:
            '予測 1：`week01-manual-api` で `--concurrency=40` を更新して配備すると、既存リビジョンが書き換わるか、それとも新しいリビジョンが生成されるか？',
          placeholder: '例：`concurrency` はリビジョン層の設定なので、既存版は書き換わらず新しいリビジョンが 1 つ作られるはず…',
        },
        {
          id: 'pred-2',
          question:
            '予測 2：`min-instances=0` のサービスへ 15 分以上ぶりに最初のリクエストを送ったときと、直後に 2 回目を送ったときで、応答時間（ミリ秒）とコンテナ起動ログはどう違うか？',
          placeholder: '例：1 回目はコールドスタートでコンテナ起動ログが出て数秒かかり、2 回目はウォーム状態の同インスタンスに当たり数十〜数百 ms で返るはず…',
        },
        {
          id: 'pred-3',
          question:
            '予測 3：学習用の個人サンドボックスで作業が終わったあと、`min-instances=1` を設定したまま放置するとどうなるか？',
          placeholder: '例：リクエストがなくてもアイドルインスタンス料金が発生し続けるので、学習後は必ず `min-instances=0` に戻す必要がある…',
        },
      ],
      handDrawTheme:
        '紙や iPad に「① 0 台起動（確保→取得→初期化）と 3 対策が縮める場所」「② 同時処理枠（台数 × 同時実行数）＋待機列＋処理時間と待機期限（429）」「③ クォータ／サービス／リビジョンの 3 階層」を 1 枚に描いて振り返る。',
      handDrawChecklist: [
        'イメージ軽量化・起動時 CPU ブースト・`min-instances=1`（＋2 台目以降の起動待ち）の違いを描き分けられているか',
        '同時到着件数が `max-instances × concurrency` を超えたとき、即 429 ではなく「待機列 → 待機期限内に枠が空けば完走／空かなければ 429」と描けているか',
        'サービス設定（リビジョン不変）とリビジョン設定（変更で新リビジョン生成）の境界、および `min/max` のサービス単位・リビジョン単位の違いが描けているか',
      ],
      minimalCommands: [
        {
          title: '1. concurrency を更新して新リビジョン生成を確認する',
          purpose: 'リビジョン設定層（`--concurrency`）の更新で既存版が残ったまま新版が 1 つ増えることを確かめる。',
          command: `gcloud run services update week01-manual-api \\
  --region=asia-northeast1 \\
  --concurrency=40

gcloud run revisions list \\
  --service=week01-manual-api \\
  --region=asia-northeast1`,
          observe: '既存の安定版リビジョンが残ったまま新しいリビジョンが 1 つ増えていることを確認する。',
        },
        {
          title: '2. リビジョン単位の min-instances=1 を短時間試し、確認後すぐ 0 へ戻す',
          purpose: 'ウォーム待機とアイドル課金解除の切り替え手順を手で確認する（`--min-instances` はリビジョン層のためここでも新版が作られる）。',
          command: `# 1 台ウォーム待機を一時確認
gcloud run services update week01-manual-api \\
  --region=asia-northeast1 \\
  --min-instances=1

# 学習後は必ず 0 に戻してアイドル課金を止める
gcloud run services update week01-manual-api \\
  --region=asia-northeast1 \\
  --min-instances=0`,
          observe: '個人サンドボックスで作業を終える前に必ず `--min-instances=0` に戻ったことを確認する（サービス単位でリビジョンを増やさず調整したい場合は `--min` / `--max` を使う）。',
        },
        {
          title: '3. 無通信後の 1 回目と 2 回目の応答時間を実測する（予測 2 の確認）',
          purpose: '`min-instances=0` で 15 分以上無通信にしたあとのコールドスタートとウォーム応答の差を手元で観測する。',
          command: `SERVICE_URL=$(gcloud run services describe week01-manual-api --region=asia-northeast1 --format="value(status.url)")
TOKEN=$(gcloud auth print-identity-token)

# 1 回目（無通信後の初回：コールドスタート）と直後の 2 回目（ウォーム）の応答秒数を比較
curl -s -o /dev/null -w "1st: %{time_total}s\\n" -H "Authorization: Bearer $TOKEN" "$SERVICE_URL"
curl -s -o /dev/null -w "2nd: %{time_total}s\\n" -H "Authorization: Bearer $TOKEN" "$SERVICE_URL"`,
          observe: '1 回目が数秒かかり、直後の 2 回目が数十〜数百 ms で返ること、また Cloud Logging 上で 1 回目のみコンテナ起動ログが記録されていることを確認する。',
        },
      ],
      voiceExplainPrompts: [
        '「同時処理枠（`max-instances × concurrency`）を超えた瞬間になぜ即 429 になるとは限らず、1 件の処理時間と待機期限で結果が分かれるか？」を 30 秒で説明する。',
        '「`min-instances=1` でも急増時の 2 台目以降でコールドスタートが起き得る理由」と「設定の 3 階層（クォータ・サービス・リビジョン）の違い」を説明する。',
      ],
      hiddenActorsTitle: WEEK02_CORE_LAB_GUIDE.hiddenActorsTitle,
      hiddenActors: WEEK02_CORE_LAB_GUIDE.hiddenActors,
      hierarchyLevelsTitle: WEEK02_CORE_LAB_GUIDE.hierarchyLevelsTitle,
      hierarchyLevels: WEEK02_CORE_LAB_GUIDE.hierarchyLevels,
    },
  },
  {
    id: 'w02-p4',
    week: 2,
    part: 4,
    domain: 'レジストリ',
    shortTitle: 'Artifact Registry とイメージ管理',
    title: 'Artifact Registry とコンテナイメージの安全な管理',
    tagline: '「イメージ指紋（`@sha256`）とリビジョンの分離」「可動タグ `:latest` の罠」「プロジェクト境界をまたぐ裏方主体の権限」を線で押さえる',
    story: {
      episodeLabel: '第8話',
      hookTitle: ':latest で戻したつもりが別物＆共有倉庫からの pull で 403！',
      request:
        '開発メンバーが 3 人に増え、`week01-manual-api` のコンテナイメージを共有ビルドプロジェクトの Artifact Registry で一元管理し始めた。ところが週明けに 2 つの問題が同時に起きる。1 つ目は検証環境で「昨日動いていた `:latest` で再配備した」はずなのに、別メンバーの上書き push で違う中身が動いてしまったこと。2 つ目は監査で「古いイメージが溜まり続け、脆弱性チェックも未設定」と指摘を受けたことだ。',
      goal:
        'Artifact Registry を本番標準のイメージ倉庫として設計し、`@sha256:...` ダイジェスト固定による再現性、Cloud Run と同リージョン配置、プロジェクト境界をまたぐ正しい主体の最小権限 IAM、脆弱性スキャンとクリーンアップポリシーまで一貫した管理手順を整える。',
      challenge:
        'さらに共有ビルドプロジェクトの Artifact Registry から本番プロジェクトの Cloud Run へ配備しようとした瞬間、「イメージを pull できない（403 Permission Denied）」で止まった。慌ててアプリの「実行時 SA（`sa-reader`）」へ `roles/artifactregistry.reader` を付けたのにエラーは消えない――起動前に倉庫から箱を運ぶ裏方主体（Cloud Run サービスエージェント）を見落としていたのだ。',
      nextBridge: {
        nextLessonId: 'w03-p0',
        nextLabel: '第3週全体マップ（Cloud Storage・Firestore・Tasks・Scheduler）へ',
        teaser:
          'コンテナを再現よく保管し、段階リリース・伸縮・切り戻しできる土台が整いました。第 3 週では、マニュアル本体や回答履歴をどう守るか――Cloud Storage の版管理、Firestore の参照ポインタ分離、Cloud Tasks の再試行と冪等性へ進みます。',
      },
    },
    visualTypeLabel: 'イメージ参照結線図 ＋ プロジェクト境界の権限実験図',
    estimatedMinutes: 6,
    foundationIntro: {
      heading: 'まず押さえる前提：「イメージ指紋（@sha256）」と「リビジョン（R1・R2）」の切り離し',
      body: 'Artifact Registry に置かれる**イメージ**は、ビルドして固めたバイナリの箱（例：イメージ A `@sha256:4a81…`）です。一方、Cloud Run の**リビジョン**は「どのイメージ指紋を、どの環境変数や設定で動かすか」を凍結した版（例：`R1`・`R2`）です。\nこの 2 つは 1 対 1 ではありません。同じイメージ A を指したまま環境変数だけ変えれば、イメージは 1 つのまま `R1` と `R2` の 2 つのリビジョンが生まれます。また「タグ」という言葉も、Artifact Registry 側の `:latest`（イメージに貼る可動ラベル）と Cloud Run 側の `ver2`（リビジョンに貼る専用 URL 用ラベル）の 2 か所に出てくるため、どの対象に付くタグかを位置で区別します。',
      callout: '「箱そのもの（イメージ A・`@sha256:`）」と「その箱を動かす設定の版（リビジョン R1・R2）」を切り離して覚えると、上書き push 時や環境変数変更時の動きを正確に予測できます。',
    },
    examQuiz: {
      title: '再現性のある本番リリースと共有リポジトリからの pull 権限は？',
      scenario:
        '共有ビルド用プロジェクトの Artifact Registry（東京リージョン）に保管したコンテナイメージを、本番プロジェクトの Cloud Run（東京リージョン）へ配備します。昨日と同じバイナリを確実に再現でき、かつ最小権限で pull させる設計として最も適切なものはどれですか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: 'イメージは `:latest` タグで指定し、Cloud Run の「実行時サービスアカウント」に共有リポジトリの `roles/artifactregistry.reader` を付ける。',
          correct: false,
          rationale:
            '2 点とも誤りです。`:latest` は上書きで中身が変わるため再現性がなく、さらに起動前のイメージ pull を行うのは実行時 SA ではなく「Cloud Run サービスエージェント」です。',
        },
        {
          id: 'B',
          label: 'B',
          text: 'イメージを不変のダイジェスト（`@sha256:...`）で指定し、本番プロジェクトの「Cloud Run サービスエージェント」に共有リポジトリ単体の `roles/artifactregistry.reader` を付ける。',
          correct: true,
          rationale:
            '正解。ダイジェスト指定で中身を厳密に固定でき、別プロジェクトの AR から pull する主体である本番の Cloud Run サービスエージェントへ対象リポジトリ単体の読み取りロールを付与するのが最小権限です（なお別プロジェクトのイメージを指定するデプロイ担当者／CI 側にも対象リポジトリの参照権限が必要です）。',
        },
        {
          id: 'C',
          label: 'C',
          text: '旧 Container Registry（`gcr.io`）へ移行し、リポジトリをインターネット公開（`allUsers`）にして誰でも pull できるようにする。',
          correct: false,
          rationale:
            'Container Registry（GCR）は廃止済みであり、社内イメージを `allUsers` で公開するのは重大なセキュリティ違反です。',
        },
        {
          id: 'D',
          label: 'D',
          text: '米国マルチリージョンの Artifact Registry に保管し、本番プロジェクトの `Owner` 権限を Cloud Build SA へ付与する。',
          correct: false,
          rationale:
            'Cloud Run と別リージョンに置くとイメージ取得遅延やクロスリージョン転送費が増え、`Owner` 付与も最小権限に反します。',
        },
      ],
      summary:
        'Artifact Registry 設計の 4 原則は「① `@sha256:...` ダイジェストで固定 ② Cloud Run と同リージョン配置 ③ リポジトリ単位の最小権限（起動前 pull 主体はサービスエージェント）④ 脆弱性スキャン＆クリーンアップポリシー」。',
    },
    thinkingChart: [
      {
        label: '1. タグ（可動ラベル）ではなくダイジェスト（固有指紋）で固定する',
        detail:
          '`:latest` や `:prod` は別のイメージへ貼り替わる。本番配備や切り戻しの再現性を保つには、中身から生成される `@sha256:...` で指定する。',
      },
      {
        label: '2. 誰がどの線で倉庫に触るかを切り分ける',
        detail:
          'AR へ push するのは「ビルド用 SA（`writer`）」、起動前に AR から pull するのは「本番の Cloud Run サービスエージェント（`reader`）」（別 PJ 配備ではデプロイ担当者／CI にも対象リポジトリの参照権限が必要）。実行時 SA は起動後に業務データを読む ID であり pull には使われない。',
      },
      {
        label: '3. リージョン配置・脆弱性スキャン・古い世代の掃除まで設計する',
        detail:
          'Cloud Run と同じリージョン（`asia-northeast1`）にリポジトリを作り、Artifact Analysis で脆弱性を検知し、クリーンアップポリシーで古い不要イメージの保管費を抑える。',
      },
    ],
    deepDiveParagraphs: [
      {
        heading: 'なぜ `:latest` ではなく `@sha256:...` ダイジェスト固定なのか',
        body: 'コンテナの「タグ（`:latest` や `:prod`）」は、倉庫の箱に貼る付け替え可能なラベルです。別メンバーが同じタグで新しいイメージ B を push すると、`:latest` のラベルはイメージ B へ移動します。\nここで動きを 2 段階で分けて押さえます。まず **B を `:latest` で上書き push した直後**、すでに配備済みの Cloud Run リビジョン（`R1`・`R2`）が急に B へ書き換わるわけではありません。Cloud Run は配備を受け付けた時点でタグを内部の `@sha256:...` に解決してリビジョンへ固定するからです。\n問題が起きるのは **その後に `:latest` 指定のまま新規配備（または再配備）した瞬間** です。新しいリビジョン `R3` は移動後のイメージ B を引いてしまい、「検証したはずのイメージ A と違うバイナリが本番に出る」事故になります。最初から不変の暗号ハッシュ（`@sha256:...` ダイジェスト）を指定すれば、中身が 1 バイトでも変われば別値になるため、テスト通過済みバイナリを 100% 再現できます。',
        callout: '同じイメージ A（`@sha256:4a81…`）を指したまま環境変数だけ変えれば、イメージは 1 つのまま `R1`・`R2` の 2 リビジョンが作られます。イメージの数とリビジョンの数は別々に数えます。',
      },
      {
        heading: 'なぜ旧 Container Registry（GCR）ではなく Artifact Registry なのか',
        body: 'かつて使われていた Container Registry（`gcr.io`）はプロジェクト共通の Cloud Storage バケットを裏側で使う仕組みだったため、アプリごとの細かな IAM 分離や Docker 以外の言語パッケージ管理ができませんでした。\n現在の標準である **Artifact Registry**（`asia-northeast1-docker.pkg.dev/...`）には次の 4 つの強みがあります。\n**① リポジトリ単位の IAM 分離**：チームやアプリごとにリポジトリを分け、必要な主体にだけ `reader` / `writer` を付けられます。\n**② 同リージョン配置**：Cloud Run と同じ `asia-northeast1` に置くことでイメージ取得を速くし、リージョン間の転送費をなくせます。\n**③ 多言語パッケージの統一管理**：Docker イメージだけでなく Python・npm・Maven・Helm なども同じ基盤で管理できます。\n**④ 脆弱性スキャンと自動掃除**：Artifact Analysis で既知脆弱性（CVE）を検知しつつ、クリーンアップポリシーで直近の安定世代を残して古い不要イメージを自動削除し、保管費の膨張を防げます。',
      },
      {
        heading: 'プロジェクト境界をまたぐ 4 つの主体：どの線にどの権限を付けるか',
        body: '共有ビルドプロジェクト（倉庫側）と本番プロジェクト（動かす側）を分けると、「誰が何にアクセスしているか」の境界がはっきり現れます。\n**① Cloud Build ビルド用 SA（共有ビルド PJ）**：ソース保管用 GCS からコードを読み込み（`roles/storage.objectViewer`）、ビルドしたイメージを Artifact Registry へ **push**（`roles/artifactregistry.writer`）し、ビルドログを書き出します。\n**② デプロイ担当者 / CI（本番 PJ）**：リビジョンを配備し、実行時 SA を割り当てる `actAs`（`roles/iam.serviceAccountUser`）を使います（別プロジェクトのイメージを指定する場合は、配備時のイメージ存在確認・タグ解決のため担当者側にも対象リポジトリの参照権限が必要になります）。\n**③ 本番 Cloud Run サービスエージェント（Google 管理：`service-PROJECT_NUMBER@serverless-robot-prod.iam.gserviceaccount.com`）**：コンテナ起動前に、プロジェクト境界をまたいで共有 Artifact Registry からイメージを **pull** します。同一プロジェクト内なら自動付与されていますが、別プロジェクトの AR を使うときは**共有 AR リポジトリ側で本番サービスエージェントへ `roles/artifactregistry.reader` を明示付与**する必要があります。\n**④ 実行時 SA（自作 SA・本番 PJ）**：コンテナが起動した**あと**に、アプリが業務データ用の GCS や Firestore を読むときに名乗る ID です。イメージ pull の線とは無関係なため、実行時 SA に `artifactregistry.reader` を足しても pull 時の 403 は解消しません。',
      },
    ],
    miniQuiz: {
      prompt: '共有ビルドプロジェクトの Artifact Registry に置いたイメージを、本番プロジェクトの Cloud Run へ配備したところ「イメージを pull できない」権限エラーになりました。実行時 SA に `roles/artifactregistry.reader` を付けても直らないのはなぜですか？どの主体に付けるべきですか？',
      answer: '実行時 SA はコンテナ起動後にアプリが業務データへアクセスするための ID であり、起動前のイメージ pull には使われないためです。pull を担う本番プロジェクトの「Cloud Run サービスエージェント（`service-PROJECT_NUMBER@serverless-robot-prod.iam.gserviceaccount.com`）」へ共有リポジトリの `roles/artifactregistry.reader` を付与します（なお別プロジェクトのイメージを指定して配備するデプロイ担当者／CI 側にも対象リポジトリの参照権限が必要です）。',
    },
    flipCondition:
      '既知の脆弱性を検知して可視化するだけなら Artifact Registry＋Artifact Analysis で対応できますが、「脆弱性スキャンと承認を通過した署名済みイメージ以外は本番 Cloud Run への配備自体を強制ブロックしたい」という厳格なガバナンス要件が加わった場合は、Binary Authorization（第 12〜13 週）を組み合わせる設計へ進みます。',
    docLinks: [
      { label: 'Artifact Registry の概要とリポジトリ設計', url: 'https://docs.cloud.google.com/artifact-registry/docs/overview' },
      { label: 'アクセス制御（IAM ロールとサービスエージェント）', url: 'https://docs.cloud.google.com/artifact-registry/docs/access-control' },
      { label: '別プロジェクトのイメージを Cloud Run へデプロイ', url: 'https://docs.cloud.google.com/run/docs/deploying#other-projects' },
      { label: 'クリーンアップポリシーによる古いイメージ自動削除', url: 'https://docs.cloud.google.com/artifact-registry/docs/repositories/cleanup-policy' },
    ],
    consoleScreens: [
      {
        id: 'w02-p4-artifact-registry',
        title: 'Artifact Registry「リポジトリ」一覧（リージョン・形式・スキャン状態）',
        menuPath: 'Artifact Registry › リポジトリ',
        consoleUrl: 'https://console.cloud.google.com/artifacts?hl=ja',
        imagePath: './screenshots/week02/w02-p4-artifact-registry.png',
        expectedFile: 'app/public/screenshots/week02/w02-p4-artifact-registry.png',
        width: 650,
        height: 438,
        caption: 'リポジトリ一覧でロケーション（Cloud Run と同リージョンか）、形式（Docker）、脆弱性スキャンの有効・無効を確認する画面です。リポジトリ名を開いた先の画面で各イメージの `@sha256:...` ダイジェストやリポジトリ単体の「権限」タブを確認します。',
        lookFor: [
          {
            label: '場所列（`asia-northeast1（東京）`）',
            detail: 'Cloud Run と同じリージョンにリポジトリが配置されているかを確認します。',
          },
          {
            label: 'スキャン列とリポジトリ詳細への入口',
            detail: '脆弱性スキャンの状態を確認でき、`cloud-run-source-deploy` をクリックした先で各イメージのダイジェスト一覧とリポジトリ単位 IAM を確認します。',
          },
        ],
      },
    ],
    ankiCardIds: ['pca-w02-013', 'pca-w02-014', 'pca-w02-015', 'pca-w02-016'],
    labPredictionPrompt:
      'ソースを少し変えて `gcloud run deploy --source .` を 2 回実行したあと、Artifact Registry 側にはいくつのダイジェストが保存され、Cloud Run の各リビジョンはどう参照しているか？',
    labGuide: WEEK02_CORE_LAB_GUIDE,
  },
];
