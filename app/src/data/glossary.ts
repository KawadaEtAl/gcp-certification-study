import type { GlossaryCategoryId, GlossaryTerm, LessonId } from '../types';

export const GLOSSARY_CATEGORY_LABELS: Record<GlossaryCategoryId, string> = {
  basics: '共通基礎',
  'w01-p1': 'Part 1・IAM',
  'w01-p2': 'Part 2・認証',
  'w01-p3': 'Part 3・階層',
  'w01-p4': 'Part 4・予算',
  w02: '第2週・Run/AR',
  w03: '第3週・保管/状態/非同期',
  w04: '第4週・Build/Log/監視',
  w05: '第5週・VPC/FW/NAT',
  overview: '全体像',
};

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  // 共通・基本用語（Web / クラウド基礎）
  {
    id: 'iam',
    term: 'IAM',
    subtitle: 'Identity and Access Management',
    category: 'basics',
    lessons: ['w00-overview', 'w01-p1', 'w01-p2', 'w01-p3'],
    aliases: ['アクセス管理', '権限管理', 'アイアム'],
    summary:
      'Google Cloud 内で「誰が」「何に対して」「どんな操作をしてよいか」を管理する仕組み。',
    analogy: '会社の入館証と各部屋のアクセス権台帳。',
    examPoint:
      'すべての Google Cloud サービスに横断して効く土台。基本は「プリンシパル（誰）× ロール（何ができる）× リソース（どこで）」の 3 点セットで考える。',
    relatedIds: ['principal', 'role-permission', 'least-privilege', 'resource-hierarchy'],
  },
  {
    id: 'principal',
    term: 'プリンシパル（主体）',
    subtitle: 'Principal',
    category: 'basics',
    lessons: ['w01-p1', 'w01-p2', 'w01-p3'],
    aliases: ['主体', '誰が', 'アカウント'],
    summary:
      'Google Cloud を操作する「誰か」のこと。人間の Google アカウントだけでなく、サービスアカウントや Google グループも含む。',
    analogy: '入館証を持っている「人」や「ロボット」そのもの。',
    examPoint:
      'トラブル調査や試験問題では、まず「今アクセスしようとしているプリンシパルは誰か（人か、CI か、アプリの実行時 ID か）」を特定する。',
    relatedIds: ['iam', 'service-account', 'runtime-sa'],
  },
  {
    id: 'role-permission',
    term: 'ロールと権限',
    subtitle: 'Role / Permission',
    category: 'basics',
    lessons: ['w01-p1', 'w01-p3'],
    aliases: ['roles/', 'パーミッション', '役割'],
    summary:
      '個別の操作許可が「権限」（例：`storage.objects.get`）、それらを用途別に束ねたセットが「ロール」（例：`roles/storage.objectViewer`）。',
    analogy: '権限＝「コピー機を使う権利」、ロール＝「閲覧専用ゲスト」という役割パック。',
    examPoint:
      'Google Cloud では権限を 1 つずつ直接付けるのではなく、ロール単位でプリンシパルに付与する。',
    relatedIds: ['iam', 'basic-vs-predefined-roles', 'least-privilege'],
  },
  {
    id: 'least-privilege',
    term: '最小権限の原則',
    subtitle: 'Least Privilege',
    category: 'basics',
    lessons: ['w00-overview', 'w01-p1', 'w01-p3'],
    aliases: ['最小権限', 'セキュリティ原則'],
    summary:
      '目的を果たすのに必要な最小限の権限だけを渡し、余計な権限は付けないセキュリティの基本原則。',
    analogy: '掃除業者に「会議室の鍵」だけ渡し、社長室の金庫の鍵は渡さない。',
    examPoint:
      'PCA 試験で最頻出の判断軸。読み取りしか不要なアプリに書き込み権限や `Editor` を付ける選択肢は原則不正解になる。',
    relatedIds: ['basic-vs-predefined-roles', 'allow-inheritance', 'secret-manager'],
  },
  {
    id: 'service-account',
    term: 'サービスアカウント（SA）',
    subtitle: 'Service Account',
    category: 'basics',
    lessons: ['w01-p1', 'w01-p2', 'w01-p3'],
    aliases: ['SA', 'サービスID', 'ロボットアカウント'],
    summary:
      '人間ではなく、アプリや CI などのプログラムが Google Cloud を操作するときに使う専用アカウント。',
    analogy:
      '人間の代わりに働く「ロボット専用の社員証」。受付で顔確認やパスワード入力をする代わりに、時間限定の入館バーコードを自動でかざして部屋に入る。',
    examPoint:
      'デフォルト SA は権限が広すぎるため、本番・演習とも用途別の専用 SA を作って必要最小限のロールだけを付ける。',
    relatedIds: ['runtime-sa', 'sa-json-key', 'act-as', 'impersonation'],
  },
  {
    id: 'container',
    term: 'コンテナ',
    subtitle: 'Container',
    category: 'basics',
    lessons: ['w00-overview', 'w01-p1', 'w01-p2', 'w01-p4'],
    aliases: ['Docker', 'イメージ', 'コンテナイメージ'],
    summary:
      'アプリ本体と、それを動かすのに必要なライブラリや設定をひとまとめに梱包した実行単位（箱）。',
    analogy: '中身と道具が一式入った引っ越しコンテナ。Mac でも Cloud Run でも同じように動かせる。',
    examPoint:
      'Cloud Run はこのコンテナを渡すだけで自動で公開・スケーリングしてくれる。秘密鍵をイメージ内に焼き込まないのが鉄則。',
    relatedIds: ['cloud-run', 'gke-gce', 'max-instances'],
  },
  {
    id: 'http-status',
    term: 'HTTP ステータス',
    subtitle: 'HTTP Status Codes',
    category: 'basics',
    lessons: ['w01-p1', 'w01-p2', 'w02-p1', 'w02-p2', 'w02-p3', 'w03-p3', 'w03-p4', 'w05-p0'],
    aliases: ['200', '401', '403', '404', '502', '504', 'Permission Denied', '認可エラー'],
    summary:
      'HTTP 通信の結果を伝える 3 桁の応答番号。`200` は成功、`202` は受付済み（完了は非同期）、`204` は成功（本文なし）。`400` は不正な要求、`401` は認証が必要、`403` はアクセス拒否、`404` は対象なし、`409` は状態競合、`412` は前提条件の不一致、`429` は要求過多、`500` はサーバー内部エラー、`502` は Bad Gateway（下流サーバーからの不正応答・接続失敗）、`503` は一時的な利用不能、`504` は Gateway Timeout（下流サーバーの応答タイムアウト）を示す。',
    analogy:
      'お店やビルでの返事の番号。`200`＝「どうぞ成功です」、`401`＝「まず身分証を見せてください」、`403`＝「入館・閲覧はお断りします」（ビルの受付で断られたのか、中の書庫で断られたのかは別）、`404`＝「その部屋はありません」、`500` 番台＝「こちらの設備トラブルです」。',
    examPoint:
      '`403` という番号だけでは認証の成否も拒否した場所も特定できない（なお Cloud Run の入口 IAM は未認証アクセスにも `403` を返す）。呼び出し元・宛先 URL・拒否を返したサービスのログを突き合わせて切り分ける。',
    relatedIds: ['run-invoker', 'runtime-sa', 'control-data-plane'],
  },
  {
    id: 'api',
    term: 'API',
    subtitle: 'Application Programming Interface',
    category: 'basics',
    lessons: ['w01-p1', 'w01-p2', 'w01-p4'],
    aliases: ['Google Cloud API', 'API呼び出し'],
    summary:
      'アプリや CI から Google Cloud の機能（バケットを読む、シークレットを取る等）をプログラム経由で呼び出すための窓口。',
    analogy: 'レストランの注文カウンター。ルール通りにリクエストを送ると、裏側で処理して結果を返してくれる。',
    examPoint:
      'Google Cloud の操作は裏側ではすべて API 呼び出し。API を呼ぶときは認証トークンと IAM 権限の両方が必要。',
    relatedIds: ['id-vs-oauth-token', 'quotas'],
  },
  {
    id: 'ci-cd',
    term: 'CI / CD（外部 CI）',
    subtitle: 'Continuous Integration / Delivery',
    category: 'basics',
    lessons: ['w01-p2'],
    aliases: ['CI', 'GitHub Actions', 'Cloud Build', '自動デプロイ'],
    summary:
      'コードを GitHub などに push したときに、自動でテスト・ビルド・デプロイを走らせる仕組み（GitHub Actions、Cloud Build など）。',
    analogy: '原稿を提出すると自動で校正・印刷・棚への配置までやってくれる全自動ライン。',
    examPoint:
      'GitHub Actions のような「外部 CI」は Google Cloud の外で動くため、キーレス認証には Workload Identity Federation を使う。',
    relatedIds: ['oidc-token', 'wif', 'sa-json-key'],
  },
  {
    id: 'sync-vs-async',
    term: '同期処理 と 非同期処理',
    subtitle: 'Synchronous vs Asynchronous',
    category: 'basics',
    lessons: ['w01-p4', 'w03-p0', 'w03-p3'],
    aliases: ['同期', '非同期', 'ラグ', '遅延'],
    summary:
      '同期＝リクエストのその場で判定・結果を待つ仕組み。非同期＝裏側で後から集計・通知・処理を進める仕組み（時間差＝ラグがある）。',
    analogy: '同期＝レジでその場で残高チェック、非同期＝月末に届くクレジットカード明細メール。',
    examPoint:
      'Part 4 の核心。クォータや `max-instances` は同期でその場で止まるが、予算アラートは非同期のためラグがあり自動停止に使えない。',
    relatedIds: ['billing-budget', 'quotas', 'max-instances', 'pubsub'],
  },

  // Part 1：Cloud Run と 3 つの権限境界
  {
    id: 'cloud-run',
    term: 'Cloud Run',
    subtitle: 'フルマネージド コンテナ実行基盤',
    category: 'w01-p1',
    lessons: ['w00-overview', 'w01-p1', 'w01-p2', 'w01-p3', 'w01-p4'],
    aliases: ['サーバーレス', 'クラウドラン'],
    summary:
      'コンテナを渡すだけで動かせるフルマネージドなサーバーレス実行基盤。アクセスに応じて自動増減し、使わないときは 0 台まで縮小できる。',
    analogy: 'お客さんが来たときだけ店員が増えて、誰もいないときは家賃ゼロになるポップアップ店舗。',
    examPoint:
      'サーバー構築や OS パッチ管理が不要。PCA では「コンテナを最小運用で動かしたい」ときの第一候補。',
    relatedIds: ['container', 'run-invoker', 'runtime-sa', 'max-instances'],
  },
  {
    id: 'cloud-storage',
    term: 'Cloud Storage（バケット / オブジェクト）',
    subtitle: 'オブジェクトストレージ',
    category: 'w01-p1',
    lessons: ['w00-overview', 'w01-p1', 'w01-p3', 'w03-p0', 'w03-p1', 'w03-p2'],
    aliases: ['GCS', 'バケット', 'オブジェクト'],
    summary:
      'PDF・画像・テキストなどのファイルを容量無制限で保管できるクラウド倉庫。入れ物が「バケット」、中のファイルが「オブジェクト」。',
    analogy: 'バケット＝倉庫の部屋、オブジェクト＝部屋に置くダンボール箱。',
    examPoint:
      '読み取り専用なら `roles/storage.objectViewer` をプロジェクト全体ではなく対象バケット単体に絞って付けるのが最小権限。',
    relatedIds: ['object-viewer', 'runtime-sa', 'least-privilege', 'allow-inheritance'],
  },
  {
    id: 'object-viewer',
    term: 'Storage Object Viewer',
    subtitle: 'roles/storage.objectViewer',
    category: 'w01-p1',
    lessons: ['w01-p1'],
    aliases: ['Object Viewer', 'オブジェクト閲覧者', 'storage.objects.get'],
    summary:
      'Cloud Storage バケット内のオブジェクトを一覧表示・読み取りできる事前定義ロール。オブジェクトの作成・上書き・削除権限は含まれない。',
    analogy:
      '資料室で目録を見てマニュアルを読むための「閲覧証」。本を書き換えたり棚から処分したりする権利は含まない。',
    examPoint:
      '非公開 Cloud Run からマニュアルを読む構成では、呼び出し元ではなく「実行時 SA」に対して「対象バケット単体」で付与するのが最小権限の王道。',
    relatedIds: ['cloud-storage', 'runtime-sa', 'least-privilege', 'basic-vs-predefined-roles'],
  },
  {
    id: 'runtime-sa',
    term: '実行時サービスアカウント（サービス ID）',
    subtitle: 'Runtime Service Account / Service Identity',
    category: 'w01-p1',
    lessons: ['w01-p1', 'w01-p2', 'w01-p3'],
    aliases: ['実行時ID', 'ランタイムSA', 'サービスID'],
    summary:
      'Cloud Run 上で動いているアプリ自身が、裏側の Storage や Secret Manager へアクセスするときに名乗る ID。',
    analogy: 'お店の中で倉庫へ荷物を取りに行く「スタッフの名札」。お客さん（呼び出し元）の名札とは別物。',
    examPoint:
      '「呼び出し元に Storage 権限を付けてもアプリは読めない」という頻出ひっかけの核心。データを読むのは実行時 ID。',
    relatedIds: ['service-account', 'run-invoker', 'act-as', 'metadata-server'],
  },
  {
    id: 'run-invoker',
    term: 'Invoker（Cloud Run 起動元）',
    subtitle: 'roles/run.invoker',
    category: 'w01-p1',
    lessons: ['w01-p1', 'w01-p2', 'w03-p3', 'w03-p4'],
    aliases: ['インボーカー', '呼び出し権限', '認証が必要'],
    summary: '非公開の Cloud Run サービスの「入口」を呼び出してよい許可を与えるロール。',
    analogy: '会員制店舗の「入店許可証」。',
    examPoint:
      'デプロイ担当者や実行時 ID ではなく、呼び出し元（クライアント／社内アプリ等）に対して付与する。入口で拒否されると 403 になる。',
    relatedIds: ['cloud-run', 'runtime-sa', 'id-vs-oauth-token', 'http-status'],
  },
  {
    id: 'act-as',
    term: 'actAs（サービスアカウント利用権限）',
    subtitle: 'iam.serviceAccounts.actAs / roles/iam.serviceAccountUser',
    category: 'w01-p1',
    lessons: ['w01-p1', 'w01-p2', 'w03-p4'],
    aliases: ['serviceAccountUser', 'アクトアズ', '権限昇格'],
    summary:
      '「このサービスアカウントをアプリに割り当てて使ってよい」という許可。代表ロールは `roles/iam.serviceAccountUser`。',
    analogy:
      '「社長室の鍵を持ったロボットに、代わりに仕事をお願いしてよい」という操作許可。開発者自身が社長室に入れなくても、そのロボットを勝手に操れたら裏口になってしまうため、ロボットごとに操作できる人を絞る。',
    examPoint:
      'デプロイ権限だけで強い SA を勝手に割り当てられる「権限昇格」を防ぐための仕組み。拒否されたら割り当て先 SA 側の IAM を見る。',
    relatedIds: ['service-account', 'runtime-sa', 'control-data-plane'],
  },
  {
    id: 'control-data-plane',
    term: 'Control Plane と Data Plane',
    subtitle: '管理側（設定時）vs 実行側（リクエスト処理）',
    category: 'w01-p1',
    lessons: ['w01-p1'],
    aliases: ['コントロールプレーン', 'データプレーン', 'Ingress', '入口'],
    summary:
      'Control Plane＝デプロイや権限設定などの「管理・設定側」、Data Plane＝実際のユーザーリクエストやデータ読み書きの「実行側」。',
    analogy: 'Control Plane＝店舗の設計・シフト管理、Data Plane＝実際の接客と商品受け渡し。',
    examPoint:
      'Cloud Run の障害は「設定時（デプロイ）」「入口（Ingress）」「実行時（Data Plane）」の 3 境界に分けると一発で原因が絞れる。',
    relatedIds: ['act-as', 'run-invoker', 'runtime-sa'],
  },
  {
    id: 'basic-vs-predefined-roles',
    term: '基本ロール と 事前定義ロール',
    subtitle: 'Basic Roles (Owner / Editor / Viewer) vs Predefined Roles',
    category: 'w01-p1',
    lessons: ['w01-p1'],
    aliases: ['Editor', 'Owner', '編集者', 'レガシーロール'],
    summary:
      '基本ロールはプロジェクト全体に広く効く昔ながらの粗いロール。事前定義ロールはサービス・操作ごとに細かく用意された推奨ロール。',
    analogy: '基本ロール＝全室のマスターキー、事前定義ロール＝「倉庫の閲覧だけできる鍵」。',
    examPoint:
      '本番や試験で `Editor` などの基本ロールを選ぶのは原則 NG。必要な事前定義ロール（例：`roles/storage.objectViewer`）を選ぶ。',
    relatedIds: ['role-permission', 'least-privilege'],
  },

  // Part 2：鍵を使わない認証（ADC / WIF / トークン）
  {
    id: 'sa-json-key',
    term: 'サービスアカウントの JSON キー',
    subtitle: 'Service Account Key (長期秘密鍵)',
    category: 'w01-p2',
    lessons: ['w01-p1', 'w01-p2'],
    aliases: ['JSON鍵', '秘密鍵', '長期キー', 'キーレス'],
    summary: 'サービスアカウントになりすますための秘密鍵が入った JSON ファイル。',
    analogy: '無期限でコピーし放題の「物理の合い鍵」。',
    examPoint:
      '手動で消すまでずっと有効なため漏えい時の被害が大きく、管理負担も重い。Google Cloud では発行しない（キーレス運用）のが鉄則。',
    relatedIds: ['short-lived-token', 'adc', 'wif', 'service-account'],
  },
  {
    id: 'short-lived-token',
    term: '短命トークン',
    subtitle: 'Short-lived Credentials (TTL 約1時間)',
    category: 'w01-p2',
    lessons: ['w01-p2'],
    aliases: ['TTL', '有効期限', '一時トークン'],
    summary: '数分〜約 1 時間で自動的に期限切れになる使い捨ての認証情報。',
    analogy: '1 時間だけ有効な自動失効パス。',
    examPoint:
      '期限前にライブラリが自動で取り直す。仮に漏えいしても影響時間がごく短く、鍵のローテーション運用も不要になる。',
    relatedIds: ['sa-json-key', 'adc', 'metadata-server', 'wif'],
  },
  {
    id: 'adc',
    term: 'ADC',
    subtitle: 'Application Default Credentials（トークン自動取得）',
    category: 'w01-p2',
    lessons: ['w01-p2', 'w04-p0', 'w04-p1'],
    aliases: ['デフォルト認証情報', 'application-default login'],
    summary:
      '「トークン不要」ではなく、コードに鍵や取得処理を書かなくても Google Cloud クライアントライブラリが実行環境（Cloud Run / Cloud Build のメタデータサーバー、ローカル Mac の `application-default login`）から短命トークンを自動取得して添付する仕組み。',
    analogy: '職場では社員証、自宅では自宅キーを自動でポケットから取り出してゲートにかざしてくれる仕組み。',
    examPoint:
      '同じプロジェクト内でもトークン認証自体は毎回行われている。コードを書くアプリ側は ADC が自動取得し、コードを書かない Cloud Scheduler / Cloud Tasks は設定で明示指定する。',
    relatedIds: ['metadata-server', 'runtime-sa', 'short-lived-token', 'id-vs-oauth-token', 'service-agent-vs-user-sa'],
  },
  {
    id: 'metadata-server',
    term: 'メタデータサーバー',
    subtitle: 'metadata.google.internal (169.254.169.254)',
    category: 'w01-p2',
    lessons: ['w01-p2'],
    aliases: ['169.254.169.254', 'リンクローカル'],
    summary:
      'Cloud Run や Compute Engine の中からだけアクセスできる Google Cloud 内部の窓口。',
    analogy: '社内ネットワークからだけつながる「入館証の自動発券機」。',
    examPoint:
      'アプリが JSON キーを持たずに短命トークンを受け取れる理由。外部 CI（GitHub Actions 等）からは届かないため、外部では WIF を使う。',
    relatedIds: ['adc', 'runtime-sa', 'wif'],
  },
  {
    id: 'oidc-token',
    term: 'OIDC トークン',
    subtitle: 'OpenID Connect Token',
    category: 'w01-p2',
    lessons: ['w01-p2'],
    aliases: ['OIDC', 'JWT', 'IdP', '外部身分証'],
    summary:
      'GitHub Actions などの外部サービスが、「今動いているのは間違いなくこのリポジトリのジョブだ」とデジタル署名付きで証明する短命の身分証。',
    analogy: '発行元の公印が入った、数分で失効するその場限りの入場証。',
    examPoint:
      'Workload Identity Federation にこの OIDC トークンを見せることで、JSON キーなしで Google Cloud の短命トークンと交換できる。',
    relatedIds: ['ci-cd', 'wif', 'sts', 'sa-json-key'],
  },
  {
    id: 'wif',
    term: 'Workload Identity Federation（WIF）',
    subtitle: 'Workload Identity 連携',
    category: 'w01-p2',
    lessons: ['w01-p2'],
    aliases: ['WIF', 'ワークロードアイデンティティ', 'attributeCondition', 'プール'],
    summary:
      'Google Cloud の外側（GitHub Actions・AWS・Azure 等）の身分証（OIDC トークン等）を、Google Cloud の短命トークンに交換してくれる仕組み。',
    analogy: '外部のパスポートを確認して、GCP 専用の 1 時間パスに交換してくれる「両替所」。',
    examPoint:
      '試験で「外部 CI / AWS / Azure からキーレスで GCP を呼ぶ」と出たら最有力候補。必ず `attributeCondition` でリポジトリやブランチを絞る。',
    relatedIds: ['oidc-token', 'sts', 'ci-cd', 'adc'],
  },
  {
    id: 'sts',
    term: 'STS',
    subtitle: 'Security Token Service',
    category: 'w01-p2',
    lessons: ['w01-p2'],
    aliases: ['トークン交換', 'セキュリティトークンサービス'],
    summary:
      'Workload Identity Federation の裏側で、外部の OIDC トークンを検証して Google Cloud の短命トークンへ交換するサービス。',
    analogy: '両替所の窓口でパスポートの真偽をチェックして交換券を渡す担当者。',
    examPoint:
      '外部 CI 認証のフローでは「外部 IdP（OIDC 発行）→ GCP STS（交換）→ GCP API 呼び出し」の順で動く。',
    relatedIds: ['wif', 'oidc-token', 'short-lived-token'],
  },
  {
    id: 'id-vs-oauth-token',
    term: 'ID トークン と OAuth アクセストークン',
    subtitle: 'OIDC ID Token (宛先付き身分証) vs OAuth 2.0 Access Token (Google API 入館証)',
    category: 'w01-p2',
    lessons: ['w01-p1', 'w01-p2', 'w03-p4', 'w04-p0'],
    aliases: ['IDトークン', 'アクセストークン', 'aud', 'JWT', 'OAuth', 'OIDC ID トークン'],
    summary:
      'OIDC ID トークンは「誰が・どの宛先（`aud`）を呼んだか」を示す宛先付き身分証（自作の非公開 Cloud Run サービス `*.run.app` 向け）。OAuth アクセストークンは Google Cloud の公式 API（`*.googleapis.com`：GCS / Firestore / Cloud Run ジョブ `:run` API 等）を操作するための入館証。',
    analogy:
      'ID トークン＝「〇〇様（宛先）へ面会に来た△△です」と宛名まで書いてある名刺、OAuth アクセストークン＝Google の倉庫や金庫などの設備を使うための施設利用チケット。',
    examPoint:
      '宛先が `*.run.app`（自作サービス）なら OIDC ID トークン、`*.googleapis.com`（Google API）なら OAuth アクセストークンと宛先ドメインで一発判定する。',
    relatedIds: ['run-invoker', 'api', 'short-lived-token', 'adc', 'service-agent-vs-user-sa'],
  },
  {
    id: 'impersonation',
    term: 'サービスアカウントの借用',
    subtitle: 'Impersonation (--impersonate-service-account)',
    category: 'w01-p2',
    lessons: ['w01-p2'],
    aliases: ['借用', 'なりすまし検証', 'impersonate'],
    summary:
      'JSON キーをダウンロードせず、許可されたユーザーが一時的に別サービスアカウントの権限を借りて操作・検証する仕組み。',
    analogy: '管理者の立ち会いのもと、その場だけ作業用の名札を借りて動作確認すること。',
    examPoint:
      'Mac ローカルで「本番の実行時 SA と同じ権限で動くか」を安全にテストしたいときに `--impersonate-service-account` を使う。',
    relatedIds: ['adc', 'service-account', 'sa-json-key'],
  },

  // Part 3：リソース階層と Secret Manager
  {
    id: 'resource-hierarchy',
    term: 'リソース階層',
    subtitle: 'Organization → Folder → Project → Resource',
    category: 'w01-p3',
    lessons: ['w00-overview', 'w01-p3'],
    aliases: ['組織', 'フォルダ', 'プロジェクト', '階層'],
    summary:
      'Google Cloud のすべてのリソースを整理する 4 段階の入れ子構造（組織 → フォルダ → プロジェクト → 個別リソース）。',
    analogy: '会社（組織）→ 事業部（フォルダ）→ チーム案件（プロジェクト）→ 個別の金庫や倉庫（リソース）。',
    examPoint:
      'IAM ポリシーはこの階層の上から下へ自動的に引き継がれる。付与する階層を 1 段上げるだけで影響範囲が一気に広がる。',
    relatedIds: ['allow-inheritance', 'iam-deny', 'iam'],
  },
  {
    id: 'allow-inheritance',
    term: 'Allow ポリシーの継承（和集合）',
    subtitle: 'Effective Allow Policy Inheritance',
    category: 'w01-p3',
    lessons: ['w01-p3'],
    aliases: ['継承', '和集合', '足し算', 'Allowポリシー'],
    summary:
      '上位階層で付けた Allow（許可）は、配下の全リソース（将来作られるものも含む）へ「足し算」で継承されるルール。',
    analogy: 'ビル全体に入れるパスを持つ人は、各部屋の許可リストに名前がなくても入れてしまう。',
    examPoint:
      '子リソース側の IAM を空にしても上位の許可は消せない。「子に載っていないのに読める」ときはプロジェクト・フォルダ・組織・グループを確認する。',
    relatedIds: ['resource-hierarchy', 'iam-deny', 'least-privilege'],
  },
  {
    id: 'iam-deny',
    term: 'IAM Deny ポリシー',
    subtitle: '許可しない（Deny Policy）',
    category: 'w01-p3',
    lessons: ['w01-p3'],
    aliases: ['Deny', '許可しない', 'ガードレール', '拒否ポリシー'],
    summary: '上位から継承された Allow より優先して特定の操作を強制ブロックするルール。',
    analogy: '全館パスを持っていても「この部屋だけは絶対立入禁止」と止める非常ロック。',
    examPoint:
      'まず「上位の広すぎる Allow を外す」のが第一選択。広い Allow を維持しつつ例外的に操作を禁止したいガードレール用途で使う。',
    relatedIds: ['allow-inheritance', 'resource-hierarchy'],
  },
  {
    id: 'secret-manager',
    term: 'Secret Manager',
    subtitle: 'roles/secretmanager.secretAccessor',
    category: 'w01-p3',
    lessons: ['w01-p3'],
    aliases: ['シークレット', 'APIキー管理', 'secretAccessor', '秘密情報'],
    summary:
      'API キーや DB パスワードなどの秘密情報を暗号化して安全に保管・バージョン管理するサービス。',
    analogy: '鍵のかかった専用の貸金庫。誰がいつ開けたかも監査ログに残る。',
    examPoint:
      'アプリに 1 件だけ読ませたいときは、プロジェクト全体ではなく対象シークレット単体に `roles/secretmanager.secretAccessor` を付ける。',
    relatedIds: ['allow-inheritance', 'least-privilege', 'runtime-sa'],
  },

  // Part 4：予算通知とクォータ（FinOps）
  {
    id: 'billing-budget',
    term: 'Cloud Billing と 予算アラート',
    subtitle: 'Cloud Billing Budgets & Alerts',
    category: 'w01-p4',
    lessons: ['w01-p4'],
    aliases: ['予算', 'お支払い', 'しきい値', 'FinOps', '自動停止'],
    summary:
      '利用料金を集計する仕組みが Cloud Billing。設定したしきい値（50% / 90% / 100% 等）に達したらメールや Pub/Sub で知らせるのが予算アラート。',
    analogy: '利用額を教えてくれる「お知らせアラーム」。ブレーカー（自動停止装置）ではない。',
    examPoint:
      '課金データの集計には数分〜数時間の非同期ラグがあり、予算の 100% に達しても利用は自動停止しない。',
    relatedIds: ['sync-vs-async', 'quotas', 'max-instances', 'pubsub'],
  },
  {
    id: 'quotas',
    term: 'クォータ（割り当て）',
    subtitle: 'Quotas & System Limits',
    category: 'w01-p4',
    lessons: ['w01-p4', 'w02-p3'],
    aliases: ['割り当て', 'システム上限', 'リミット'],
    summary:
      'API リクエスト数や vCPU 数など、サービスごとのリソース利用量を同期的に頭打ちにする上限設定。',
    analogy: '蛇口に付ける「1 分あたりの最大水量リミッター」。',
    examPoint:
      '金額（円・ドル）の上限ではなく「利用量」の上限。暴走課金を防ぐために予算アラートとセットで設計する。',
    relatedIds: ['billing-budget', 'max-instances', 'sync-vs-async'],
  },
  {
    id: 'max-instances',
    term: 'max-instances（最大インスタンス数）',
    subtitle: 'Cloud Run Scaling Limit',
    category: 'w01-p4',
    lessons: ['w01-p4', 'w02-p3'],
    aliases: ['スケール上限', '最大インスタンス', '同時実行数'],
    summary: 'Cloud Run がアクセス急増時に自動スケールで増やせるコンテナ数の上限設定。',
    analogy: '混雑時に増やせるレジ台数の上限。',
    examPoint:
      '急激なトラフィック変動時には一時的に超過する場合もあるため絶対の硬い壁ではないが、バグやスパイクによる想定外の課金暴走や下流 DB の接続枯渇を抑える上限目安として機能する。',
    relatedIds: ['cloud-run', 'quotas', 'billing-budget'],
  },
  {
    id: 'pubsub',
    term: 'Pub/Sub',
    subtitle: '非同期メッセージングサービス',
    category: 'w01-p4',
    lessons: ['w01-p4', 'w03-p3'],
    aliases: ['パブサブ', '通知連携', 'メッセージング'],
    summary:
      'イベントや通知メッセージ（予算超過通知など）を、送信側と受信側を切り離して非同期に配信するメッセージングサービス。',
    analogy: 'お知らせを投函すると、登録しているシステムへ自動で配達してくれる郵便局。',
    examPoint:
      '予算アラートの通知先に Pub/Sub を指定すれば自動処理を起動できるが、集計〜通知〜実行のラグがあるため「100% ピッタリ停止」にはならない。',
    relatedIds: ['billing-budget', 'sync-vs-async'],
  },

  // 第2週：Cloud Run（サービス/ジョブ・リビジョン・スケール）＆ Artifact Registry
  {
    id: 'cloud-run-service-vs-job',
    term: 'Cloud Run サービス と ジョブ',
    subtitle: 'Cloud Run Service (HTTP 待ち受け) vs Cloud Run Job (バッチ完結)',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p1'],
    aliases: ['サービス', 'ジョブ', 'バッチ', 'Execution', 'Task', 'CLOUD_RUN_TASK_INDEX'],
    summary:
      '同じ Cloud Run でも実行契約が根本的に異なる 2 形態。「サービス」は HTTP ポート（`$PORT`）をリッスンし続け、リクエストを受けて応答を返す Web API / 受付向け。「ジョブ」はポートを持たず、起動されたら処理を実行し、全タスクが完了（終了コード `0`）またはリトライ上限超過で終了するバッチ向け。ジョブは 1 回の実行（Execution）で複数タスク（Task 0〜N-1）を並列起動し、`CLOUD_RUN_TASK_INDEX` で作業を分担できる。',
    analogy:
      'サービス＝窓口で常にお客さんの問い合わせを待ち受けて返事をする「案内カウンター」、ジョブ＝閉館後に 10 人チームで倉庫の棚卸しを分担し、終わったら電気を消して帰る「夜間作業班」。',
    examPoint:
      '「HTTP 応答を返す・リクエスト単位で完結する」ならサービス、「20 分〜数時間かかる定期集計・PDF 変換・DB マイグレーション・失敗タスクだけ再試行したい」ならジョブを選ぶ。HTTP サービスで応答後に裏スレッドへ重い処理を逃がすと、CPU 制限やスケールダウンで強制終了される点が頻出の落とし穴。',
    relatedIds: ['cloud-run', 'cloud-scheduler', 'revision', 'concurrency', 'cpu-allocation'],
  },
  {
    id: 'cloud-scheduler',
    term: 'Cloud Scheduler',
    subtitle: 'フルマネージド cron（定期実行トリガー）',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p1', 'w03-p0', 'w03-p4'],
    aliases: ['スケジューラ', 'cron', '定期実行', 'バッチ起動'],
    summary:
      '「毎晩 2:00」「毎週月曜 9:00」のように cron 形式で指定した時刻に、Cloud Run ジョブの実行 API・HTTP エンドポイント・Pub/Sub トピックを自動起動するマネージドサービス。認証には専用のサービスアカウント（OIDC / OAuth トークン）を設定できる。',
    analogy:
      '毎晩決まった時刻に作業班へ「本日の棚卸しを開始してください」と自動で開始ベルを鳴らすタイムスイッチ。',
    examPoint:
      'VM を 24 時間起動して OS の cron を回す構成の置き換え先として定番。Cloud Run ジョブを定期起動する場合は、スケジューラに紐づけた SA へ対象ジョブの起動権限（`roles/run.invoker`）を最小権限で付与する。',
    relatedIds: ['cloud-run-service-vs-job', 'run-invoker', 'pubsub'],
  },
  {
    id: 'revision',
    term: 'リビジョン（不変スナップショット）',
    subtitle: 'Cloud Run Revision (Immutable Snapshot)',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p2', 'w02-p3'],
    aliases: ['不変', 'イミュータブル', 'スナップショット', '版', '設定の3階層'],
    summary:
      'Cloud Run サービスをデプロイするたびに生成される、「コンテナイメージのダイジェスト・環境変数・CPU/メモリ・同時実行数・実行時 SA」などを丸ごと凍結した 1 時点の版（スナップショット）。一度作られたリビジョンの中身は後から上書きできず、同じ `@sha256:` イメージのままでも環境変数や同時実行数を変えてデプロイすると新しいリビジョンが 1 つ増える。',
    analogy:
      '印刷・製本が終わって奥付が付いた「第1版・第2版の本」。誤植を直すときは第1版の紙を消しゴムで書き直すのではなく、修正済みの第2版を新しく発行し、第1版も書棚に残しておく。',
    examPoint:
      '「イメージ（`@sha256:` の完成品箱）」「リビジョン（イメージ＋設定の固定版）」「インスタンス（稼働台数）」の 3 つを混同しないことが重要。トラフィック比率や入口認証（サービス設定）を変えても新リビジョンは作られないが、環境変数や同時実行数（リビジョン設定）を変えると必ず新リビジョンが作られる（なお `min/max-instances` はサービス単位・リビジョン単位の両方で設定できる）。',
    relatedIds: ['traffic-split', 'revision-tag', 'rollback', 'tag-vs-digest', 'concurrency'],
  },
  {
    id: 'traffic-split',
    term: 'トラフィック分割・カナリアリリース',
    subtitle: 'Traffic Splitting / Canary Release',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p2'],
    aliases: ['カナリア', '段階切替', '段階リリース', 'トラフィック配分', 'update-traffic'],
    summary:
      '同じ本番サービス URL に届くリクエストを、`v1: 90% / v2: 10%` のように複数リビジョンへ割合で振り分ける仕組み。本番へいきなり 100% 切り替えず、まず一部トラフィックだけでエラー率・応答時間・ログを観測してから 50% → 100% へ段階拡大できる。',
    analogy:
      '新メニューをいきなり全席に切り替えず、まず 10% のテーブルで味や提供速度を確かめ、問題なければ半分、最後に全席へ広げる進め方。',
    examPoint:
      '安全な段階リリースの手順は「① `--no-traffic --tag=ver2`（小文字英数字とハイフンで指定）で 0% 配備＆タグ URL 検証 → ② `update-traffic` で 10% カナリア観測 → ③ 50% → 100%」。なお割合配分は確率的な振り分けであり、個々の特定リクエストの行き先を固定保証するものではない。',
    relatedIds: ['revision', 'revision-tag', 'rollback', 'startup-probe'],
  },
  {
    id: 'revision-tag',
    term: 'リビジョンタグと専用検証 URL',
    subtitle: 'Revision Tag (--no-traffic --tag)',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p2'],
    aliases: ['タグURL', '0%デプロイ', '--no-traffic', '--tag'],
    summary:
      '特定のリビジョンに名前（例：`ver2` や `cand`、小文字英数字とハイフンで指定）を付けると、本番 URL とは別に専用検証 URL（例：`https://ver2---<サービスホスト>`。新形式の URL `*.asia-northeast1.run.app` では自動発行された出力値を確認して使う）が発行される仕組み。`--no-traffic` と組み合わせれば、本番トラフィックを 1% も流さずに新リビジョン単体をクラウド実環境で直接テストできる。',
    analogy:
      '一般客用の正面入口（本番 URL）は旧窓口へ 100% 案内したまま、担当者だけが新窓口へ直通できる「テスト専用ドア」を用意するイメージ。',
    examPoint:
      'よくある誤解：「タグ URL はテスト用だから認証なしで叩ける」は誤り。非公開サービス（`--no-allow-unauthenticated`）では、タグ URL にも本番と同じ入口 IAM（`roles/run.invoker` と ID トークン）が適用される。また本番配分を 0% に戻した後もタグを外さない限りタグ URL は直通し続ける。',
    relatedIds: ['traffic-split', 'revision', 'run-invoker', 'startup-probe'],
  },
  {
    id: 'rollback',
    term: 'ロールバック（切り戻し）',
    subtitle: 'Traffic Rollback',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p2'],
    aliases: ['切り戻し', 'ロールバック', '復旧', 'update-traffic'],
    summary:
      '新リビジョンで 500 エラー急増や性能劣化が起きた際、トラフィック配分を安定していた旧リビジョンへ 100% 戻す操作（`gcloud run services update-traffic --to-revisions=<旧版>=100`）。旧リビジョンが不変のまま残っているため、ソースコードの書き戻しやコンテナ再ビルドを待たずに素早く復旧できる。',
    analogy:
      '新レジが不調になったとき、レジを作り直すのではなく、隣に無傷で待機している旧レジへお客さんの列をすぐ誘導し直す切り替え。',
    examPoint:
      '「再ビルド不要でルーティングだけ戻せる」のが強み（ただし反映時間そのものは保証値ではなく、処理中リクエストの完了も待つ）。最大の落とし穴は「後方互換性のない DB スキーマ破壊やデータ書き換え」であり、アプリの版を戻しても壊れたデータ構造は元に戻らない。',
    relatedIds: ['revision', 'traffic-split', 'expand-and-contract'],
  },
  {
    id: 'expand-and-contract',
    term: '後方互換スキーマ変更（Expand and Contract）',
    subtitle: 'Zero-Downtime Schema Migration',
    category: 'w02',
    lessons: ['w02-p2'],
    aliases: ['後方互換', 'Expand and Contract', 'DBマイグレーション', 'スキーマ変更'],
    summary:
      'カナリア配信やロールバックを壊さないために、DB の列変更などを「① Expand（新列を追加し、旧版 v1・新版 v2 の両方が動く状態にする）→ ② アプリを v2 へ完全移行 → ③ Contract（v1 への切り戻しが不要になった後で旧列を削除）」の 3 段階に分ける設計手法。',
    analogy:
      '橋を架け替えるとき、古い橋を壊してから新しい橋を作るのではなく、隣に新しい橋を並べて開通させ、全員が渡り終えて安全を確認してから古い橋を撤去する手順。',
    examPoint:
      '「v1 と v2 が同時に動くカナリア期間」および「障害時に v1 へロールバックする瞬間」に v1 がクラッシュしないための必須条件。PCA 試験の無停止リリース・移行問題で頻出。',
    relatedIds: ['rollback', 'traffic-split', 'revision'],
  },
  {
    id: 'startup-probe',
    term: 'Startup Probe と Ready 状態',
    subtitle: 'Startup Probe / Liveness Probe / Ready',
    category: 'w02',
    lessons: ['w02-p2', 'w02-p3'],
    aliases: ['ヘルスチェック', 'Ready', '起動確認', 'プローブ', '4関門'],
    summary:
      'コンテナが起動して指定ポートを開き、リクエストを受け取れる状態（Ready）になったかを Cloud Run が確認する仕組み。Startup Probe を通過できない新リビジョンは Ready にならず、本番トラフィックは旧リビジョンに流れたまま保護される。',
    analogy:
      '開店準備（レジ起動・商品陳列・接続テスト）がすべて整って「営業中」の札が掛かるまで、自動ドアを開けてお客さんを通さない安全ゲート。',
    examPoint:
      '「Ready になった（起動できた）」ことと「業務ロジックが正しい（500 を返さない）」ことは別物。デプロイ障害は ①起動・Ready → ②入口認証（Invoker）→ ③トラフィック配分 → ④業務応答（実行時 SA・コード）の 4 関門で切り分ける。',
    relatedIds: ['revision', 'cold-start', 'run-invoker', 'traffic-split'],
  },
  {
    id: 'concurrency',
    term: '同時実行数（Concurrency）',
    subtitle: 'Max Concurrent Requests per Instance',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p3'],
    aliases: ['同時実行', 'インスタンス', '並列処理', '必要台数'],
    summary:
      '1 台の Cloud Run コンテナインスタンスが同時に処理できる HTTP リクエスト数の上限（デフォルト 80、最大 1000）。Web API のように外部 I/O 待ちが多い処理では高めに設定することで、少ない台数で大量の同時リクエストを効率よく捌ける。',
    analogy:
      'カフェ店員 1 人が「お湯を沸かす待ち時間」の間に別の注文も同時に取れる仕組み。1 人で同時に 80 件回せるなら、80 人来ても店員を 80 人呼ぶ必要がない。',
    examPoint:
      '必要台数の基本式は `同時リクエスト数 ÷ Concurrency` の切り上げ（実際の台数は CPU 使用率やスケール設定にも左右される）。CPU を 100% 使い切る重い計算処理やスレッド非安全なアプリでは、あえて `concurrency=1`〜少数へ下げる判断に反転する。',
    relatedIds: ['cold-start', 'max-instances', 'min-instances', 'scale-to-zero'],
  },
  {
    id: 'cold-start',
    term: 'コールドスタート',
    subtitle: 'Cold Start Latency',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p3'],
    aliases: ['初回遅延', 'ウォーム起動', '起動遅延'],
    summary:
      '稼働インスタンスが 0 台の状態（または急増による新規追加時）にリクエストが届いたとき、「インスタンス確保 → コンテナイメージ取得 → アプリ初期化 → Startup Probe 通過」のぶんだけ初回応答が遅くなる現象。2 件目以降は起動済み（ウォーム）のインスタンスに当たるため高速に応答する。',
    analogy:
      'シャッターを閉めて電気を消していた店舗へ朝一番のお客さんが来たとき、鍵を開けて照明・レジを立ち上げるまでの数秒の待ち時間。',
    examPoint:
      '対策はコストの低い順に ① イメージ軽量化と重い初期化の削減、② 起動時 CPU ブースト（Startup CPU Boost）、③ それでも初回遅延を許容できない本番 API だけ `min-instances >= 1` を設定。全環境に闇雲に `min-instances` を増やす選択肢はコスト過剰で NG になりやすい。',
    relatedIds: ['min-instances', 'cpu-allocation', 'scale-to-zero', 'startup-probe'],
  },
  {
    id: 'min-instances',
    term: '最小インスタンス数（min-instances）',
    subtitle: 'Minimum Instances (Warm Idle)',
    category: 'w02',
    lessons: ['w02-p3'],
    aliases: ['最小インスタンス', 'アイドル課金', 'ウォーム待機'],
    summary:
      'リクエストがゼロの時間帯でも、指定した台数のコンテナインスタンスを常時起動・ウォーム待機させておく設定（Cloud Run ではサービス単位・リビジョン単位の両方で設定可能）。既定は `0`（アクセスゼロ時は 0 台に縮小）。',
    analogy:
      'お客さんが来ない夜間や朝一番でも、レジの前に店員を 1 人常駐させておく運用。初回のお客さんを待たせない代わりに、待機時間分の人件費（アイドル料金）が掛かる。',
    examPoint:
      '「初回レイテンシ削減 vs アイドル課金」のトレードオフ。本番ユーザー向け API は `min-instances=1` 以上で 1 台目をウォーム待機させ、開発環境は `0` にして無駄な課金を防ぐ。なお `min-instances=1` でも同時急増で 2 台目以降が必要になったときは新規起動待ちが起き得る。',
    relatedIds: ['cold-start', 'scale-to-zero', 'max-instances', 'cpu-allocation'],
  },
  {
    id: 'cpu-allocation',
    term: 'CPU 割り当てと起動時 CPU ブースト',
    subtitle: 'Request-based vs Instance-based Billing & Startup CPU Boost',
    category: 'w02',
    lessons: ['w02-p1', 'w02-p3'],
    aliases: ['CPU ブースト', 'Startup CPU Boost', 'リクエストベース課金', '常時割り当て'],
    summary:
      'Cloud Run サービスの標準は「リクエスト処理中のみ CPU を割り当て（リクエストベース課金）」で、応答を返すと CPU が極端に絞られる。一方「インスタンスベース課金（常時割り当て）」はインスタンス稼働中ずっと CPU を使えるが常時課金になり、HTTP 応答後の裏処理は依然スケールインや再配備で保護されない。また「起動時 CPU ブースト」を有効にすると、コンテナの起動瞬間だけ一時的に CPU を増強し、常時コストを増やさずにコールドスタート時間を短縮できる。',
    analogy:
      '通常時はお客さんが来たときだけコンロに火を点け、朝一番の立ち上げの数秒間だけ強火（ブースト）にして素早く温める厨房運用。',
    examPoint:
      'リクエストベース課金では応答後のバックグラウンド処理が途中で止まり、インスタンスベース課金にしてもデプロイや終了時の保護・並列タスク単位の再試行は得られない（だから夜間バッチはジョブへ分ける）。またコールドスタート対策として `min-instances` を増やす前に、イメージ軽量化と起動時 CPU ブーストを併用するのがベストプラクティス。',
    relatedIds: ['cold-start', 'cloud-run-service-vs-job', 'min-instances'],
  },
  {
    id: 'scale-to-zero',
    term: 'スケール・トゥ・ゼロと待機期限切れ（429）',
    subtitle: 'Scale-to-Zero & Max-Instances Throttling (HTTP 429)',
    category: 'w02',
    lessons: ['w02-p3'],
    aliases: ['スケール・トゥ・ゼロ', 'ゼロスケール', '429', 'Too Many Requests'],
    summary:
      '`min-instances=0` ではトラフィックがないときに稼働台数が 0 台まで縮み課金ゼロ（スケール・トゥ・ゼロ）になる。逆にトラフィック急増で `max-instances × concurrency` の同時処理枠を超えると、溢れたリクエストは待機列に入り、待機期限内に枠が空けば処理され、期限までに空かなければ `429 Too Many Requests` が返される。',
    analogy:
      '暇なときは店を閉めて家賃ゼロにし、大混雑時は入店上限ロープ（`max-instances`）で厨房（下流 DB）のパンクや人件費暴走を防ぐ仕組み。前の客の滞在時間（処理時間）が長引くほど列が進まず、時間切れ（429）が増える。',
    examPoint:
      '`max-instances` は「暴走課金ガード」だけでなく「裏側の Cloud SQL 等の最大接続数を超えないための安全弁」としても重要。上限を低く絞りすぎると通常ピークでも 429 が発生するため、想定同時リクエスト数 ÷ Concurrency から適正値を見積もる。',
    relatedIds: ['max-instances', 'min-instances', 'concurrency', 'quotas'],
  },
  {
    id: 'artifact-registry',
    term: 'Artifact Registry',
    subtitle: 'マネージド コンテナ＆パッケージ保管庫',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p4'],
    aliases: ['AR', 'レジストリ', 'GCR', 'Container Registry', 'イメージ倉庫'],
    summary:
      'Docker コンテナイメージや各種言語パッケージ（Python / npm / Maven / Helm 等）をリージョン単位で保管し、リポジトリ単位の細かい IAM・脆弱性スキャン・クリーンアップポリシーを一元管理できる Google Cloud 標準の保管庫（旧 Container Registry / `gcr.io` の公式後継）。',
    analogy:
      'ビルド済みの完成品（コンテナ箱）に検査印と改ざん不能なシリアル番号を付けて保管する「地域別の品質管理倉庫」。',
    examPoint:
      'PCA 設計の 4 原則は ① ダイジェスト（`@sha256:...`）固定、② Cloud Run と同リージョン配置（起動高速化＆クロスリージョン転送費ゼロ）、③ リポジトリ単位の最小権限、④ Artifact Analysis とクリーンアップポリシーの併用。旧 `gcr.io` を選ぶ選択肢は原則誤り。',
    relatedIds: ['tag-vs-digest', 'cloud-run-service-agent', 'cleanup-policy', 'cloud-build'],
  },
  {
    id: 'tag-vs-digest',
    term: 'タグ（:latest）と ダイジェスト（@sha256:...）',
    subtitle: 'Mutable Tag vs Immutable Image Digest',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p4'],
    aliases: ['ダイジェスト', 'sha256', 'latest', '再現性', '不変タグ'],
    summary:
      'タグ（例：`:v2` `:latest`）は人間が読みやすいように付ける「貼り替え可能な付箋」。一方ダイジェスト（`@sha256:9f86d0...`）はイメージの中身全体から算出される暗号ハッシュ（固有指紋）で、中身が 1 バイトでも変われば必ず別の値になる。',
    analogy:
      'タグ＝棚に貼る「最新版」という付箋（別の本に貼り替えられる）、ダイジェスト＝本の中身そのものから作った DNA 指紋（付箋を動かしても中身はすり替わらない）。',
    examPoint:
      '`:latest` で再デプロイ・切り戻しをすると昨日と別のバイナリが動き再現性が壊れる。本番リリースや監査では必ず `@sha256:...` のダイジェスト指定（または不変タグ設定）を使う。Cloud Run も内部でダイジェストへ解決してリビジョンに固定する。',
    relatedIds: ['artifact-registry', 'revision', 'rollback'],
  },
  {
    id: 'cloud-build',
    term: 'Cloud Build と ビルド用 SA',
    subtitle: 'Serverless CI/CD Builder & Build Service Account',
    category: 'w02',
    lessons: ['w02-p0', 'w02-p4'],
    aliases: ['ビルド用SA', 'Cloud Build', 'gcloud run deploy --source'],
    summary:
      'ソースコードからコンテナイメージをビルドし、Artifact Registry へ push するマネージドビルドサービス。`gcloud run deploy --source .` を実行すると裏側で自動的に Cloud Build が起動し、開発者本人ではなく「ビルド用サービスアカウント」の権限でビルドと push を行う。',
    analogy:
      '設計図（ソースコード）を受け取って工場でコンテナ箱を組み立て、倉庫（Artifact Registry）へ納品する「製造ラインの担当者」。',
    examPoint:
      '第1週の実機観測でも踏んだ通り、`--source .` デプロイの裏側には開発者とは別のビルド用 SA がいる。本番ではデフォルトの強い SA を使わず、ビルドに必要な最小権限（AR 書き込み・ログ出力等）だけを付けた専用ビルド SA を指定する。',
    relatedIds: ['cloud-run-service-agent', 'artifact-registry', 'ci-cd', 'act-as'],
  },
  {
    id: 'cloud-run-service-agent',
    term: 'Cloud Run サービスエージェント',
    subtitle: 'Google-managed Service Agent (serverless-robot-prod)',
    category: 'w02',
    lessons: ['w02-p4'],
    aliases: ['サービスエージェント', '裏の登場人物', 'serverless-robot-prod', 'クロスプロジェクト pull'],
    summary:
      'Google Cloud がプロジェクトごとに自動生成する管理用 ID（`service-PROJECT_NUMBER@serverless-robot-prod.iam.gserviceaccount.com`）。Cloud Run がコンテナを起動する際、Artifact Registry からイメージを pull する役割を担う。',
    analogy:
      '店舗で接客する店員（実行時 SA）や工場の職人（ビルド用 SA）とは別に、倉庫（Artifact Registry）から店舗へコンテナ箱を運んでくる「Google 専属の配送員」。',
    examPoint:
      '別プロジェクトの共有 Artifact Registry からイメージを pull してデプロイするとき、`roles/artifactregistry.reader` を付ける pull 主体は「実行時 SA」ではなく「本番プロジェクトの Cloud Run サービスエージェント」。実行時 SA に付けても起動前の pull 権限不足（403）は解消しない（なお別プロジェクトのイメージを指定するデプロイ担当者／CI 側にも対象リポジトリの参照権限が必要）。',
    relatedIds: ['artifact-registry', 'cloud-build', 'runtime-sa', 'act-as'],
  },
  {
    id: 'cleanup-policy',
    term: 'クリーンアップポリシーと脆弱性スキャン',
    subtitle: 'Artifact Registry Cleanup Policy & Artifact Analysis',
    category: 'w02',
    lessons: ['w02-p4'],
    aliases: ['クリーンアップポリシー', '脆弱性スキャン', 'Artifact Analysis', 'Binary Authorization'],
    summary:
      'Artifact Registry に蓄積し続ける古いコンテナイメージを「直近 N 世代だけ残す」「タグなしの古い版を削除」といった条件で自動整理するのがクリーンアップポリシー。イメージ内の OS・言語パッケージの既知脆弱性（CVE）を自動検出するのが Artifact Analysis。',
    analogy:
      '倉庫の棚がいっぱいにならないよう古い在庫を定期処分するルール（クリーンアップ）と、入庫した箱に不良部品が混ざっていないか自動検査する検品機（脆弱性スキャン）。',
    examPoint:
      '本番リリース後の保管費膨張を防ぎつつ、切り戻しに必要な直近の安定世代だけは保護（Keep ポリシー）するのが実務の鉄則。さらに「検査・署名済みイメージだけ本番デプロイを許可」したい場合は Binary Authorization を組み合わせる。',
    relatedIds: ['artifact-registry', 'tag-vs-digest', 'rollback'],
  },

  // 全体像（Week 0・ロードマップ）
  {
    id: 'pca-paa',
    term: 'PCA / PAA（認定資格）',
    subtitle: 'Professional Cloud Architect / Agentic Architect',
    category: 'overview',
    lessons: ['w00-overview'],
    aliases: ['資格', '試験', 'ロードマップ'],
    summary:
      'PCA＝クラウド設計・運用全般の認定、PAA＝AI エージェント基盤の設計・運用の認定。',
    analogy: 'PCA＝建物全体のインフラ設計士、PAA＝その上で動く自律 AI チームの設計士。',
    examPoint:
      'この学習計画では前半 24 週で PCA の土台を固め、後半半年で PAA へ進む。',
    relatedIds: ['gke-gce', 'databases-overview', 'vpc'],
  },
  {
    id: 'gke-gce',
    term: 'GKE / Compute Engine（GCE）',
    subtitle: 'コンテナオーケストレーション / 仮想マシン',
    category: 'overview',
    lessons: ['w00-overview'],
    aliases: ['Kubernetes', 'VM', '仮想マシン', '実行基盤'],
    summary:
      'GKE（Google Kubernetes Engine）はコンテナ群を高度に管理する基盤、Compute Engine は仮想マシン（VM）を直接借りる基盤。',
    analogy: 'Cloud Run＝おまかせ店舗、GKE＝複数店舗を統括する商業ビル管理、Compute Engine＝土地から自分で建てる自由設計。',
    examPoint:
      '第 7 週で Cloud Run・GKE・Compute Engine の 3 択を「運用負荷・スケール・特殊要件」で比較する。',
    relatedIds: ['cloud-run', 'container'],
  },
  {
    id: 'databases-overview',
    term: 'Cloud SQL / Spanner / Firestore / BigQuery',
    subtitle: '用途別のデータ保存・分析サービス',
    category: 'overview',
    lessons: ['w00-overview'],
    aliases: ['データベース', 'DB', 'RDB', 'NoSQL', '分析', 'Bigtable'],
    summary:
      'Cloud SQL＝定番 RDB、Spanner＝世界規模 RDB、Firestore＝ドキュメント DB、BigQuery＝超大規模データ分析倉庫。',
    analogy: '日常の台帳（SQL）、世界同時更新の銀行元帳（Spanner）、柔軟なメモ帳（Firestore）、過去数年分を集計する分析室（BigQuery）。',
    examPoint:
      '第 8〜9 週で「トランザクション・一貫性・データ量・分析用途」から選び分ける。',
    relatedIds: ['cloud-storage'],
  },
  {
    id: 'vpc',
    term: 'VPC',
    subtitle: 'Virtual Private Cloud',
    category: 'overview',
    lessons: ['w00-overview', 'w05-p0', 'w05-p1'],
    aliases: ['ネットワーク', 'サブネット', 'ファイアウォール'],
    summary:
      'Google Cloud 上に作る自分専用の仮想ネットワーク空間。グローバルな論理ネットワークであり、その中にリージョナルなサブネットや、グローバルなルート・ファイアウォールを配置して通信経路と許可を制御する。',
    analogy:
      '他社からは見えない「自社専用の敷地と構内道路」。東京支社やアメリカ支社など世界中の拠点を、外の公道に出ずに専用通路でつなぐイメージ。',
    examPoint:
      'VPC 自体はグローバルリソース。同一 VPC 内の別リージョンサブネット同士は自動サブネットルートでプライベート IP のまま到達できる（宛先 FW の許可は別途必要）。本番では IP 衝突を避けるためカスタムモードが推奨される。',
    relatedIds: ['vpc-subnet-cidr', 'vpc-routes', 'vpc-firewall', 'gke-gce'],
  },
  {
    id: 'terraform',
    term: 'Terraform（IaC）',
    subtitle: 'Infrastructure as Code',
    category: 'overview',
    lessons: ['w00-overview'],
    aliases: ['IaC', 'インフラコード化', 'plan', 'state'],
    summary:
      'GCP のバケットや IAM 設定を手作業クリックではなくコード（設定ファイル）で書いて管理・自動反映するツール。',
    analogy: '建物を毎回手作業で建てる代わりに、設計図ファイルから同じ環境を何度でも正確に再現する仕組み。',
    examPoint:
      '第 11 週で `plan`（変更差分の事前確認）と `state`（現在の構成記録）の仕組みを実践する。',
    relatedIds: ['ci-cd'],
  },
  {
    id: 'object-versioning',
    term: 'オブジェクトバージョニングと世代（generation / metageneration）',
    subtitle: 'Cloud Storage Object Versioning',
    category: 'w03',
    lessons: ['w03-p0', 'w03-p1'],
    aliases: ['バージョニング', '版管理', 'generation', 'metageneration', '非現行バージョン', 'live', 'noncurrent'],
    summary:
      'Cloud Storage バケットで有効にしておくと、世代を指定せずに現行版を上書き・削除した際、それまでの現行版が「非現行バージョン（noncurrent）」として保存され続ける仕組み（既定は OFF）。中身が書き込まれるたびに 64 ビット整数の世代番号（generation、英語で「世代・生成」）が新しく振られ、`#<generation>` 指定で過去版をそのまま読み出せる。一方、メタデータだけを更新すると `metageneration`（1 始まり）が増え、`generation` は変わらない。',
    analogy:
      '同じ棚に新しい企画書を重ねて置いても、古い企画書を捨てずに通し番号のスタンプを押して奥の書庫へ自動でしまっておく仕組み。後から番号を言えば昔の原稿をそのまま取り出せる。',
    examPoint:
      '非現行バージョンも通常オブジェクトと同じ保管料金が課金され続けるため、必ずライフサイクル管理（残す世代数や保管日数の上限）とセットで設定する。',
    relatedIds: ['soft-delete-vs-versioning', 'object-lifecycle', 'snapshot-pointer-swap', 'cloud-storage'],
  },
  {
    id: 'soft-delete-vs-versioning',
    term: 'Soft Delete（論理削除）とオブジェクトバージョニングの違い',
    subtitle: 'Soft Delete vs Object Versioning',
    category: 'w03',
    lessons: ['w03-p1'],
    aliases: ['Soft Delete', '論理削除', 'ゴミ箱', '復元'],
    summary:
      'Soft Delete は誤削除や上書きで消えたオブジェクトを一定期間（既定 7 日、設定範囲 7〜90 日、0 で無効化可）だけ退避し、緊急時に復元できる安全網。新規バケットでは既定で有効だが、通常アプリから過去版を読み分ける履歴機能ではない。一方、オブジェクトバージョニングは過去世代を非現行版として保持し、`#<generation>` で直接読み取りや比較ができる履歴管理機能。',
    analogy:
      'Soft Delete は「うっかり捨てた紙を 7 日間だけ拾い直せるゴミ箱」、バージョニングは「過去の改訂原稿をすべて通し番号付きでファイルしておき、いつでも見比べられる資料棚」。',
    examPoint:
      '「Soft Delete が既定で有効だからバージョニングは不要」は典型的な誤解。誤操作からの緊急復旧は Soft Delete、複数世代の保持や過去版の直接参照は Object Versioning と役割を切り分ける。',
    relatedIds: ['object-versioning', 'object-lifecycle', 'cloud-storage'],
  },
  {
    id: 'object-lifecycle',
    term: 'オブジェクトライフサイクル管理（Lifecycle Management）',
    subtitle: 'Cloud Storage Object Lifecycle Management',
    category: 'w03',
    lessons: ['w03-p1'],
    aliases: ['ライフサイクル', 'numNewerVersions', 'daysSinceNoncurrentTime', '自動削除'],
    summary:
      '「新しい版が 3 世代できたら古い非現行版を削除する（`numNewerVersions`）」「非現行になってから 30 日後に削除または安価なストレージクラスへ移す（`daysSinceNoncurrentTime`）」といったルールをバケットに設定し、保管費の膨張を自動で抑える仕組み。',
    analogy:
      '最新の改訂版が 3 冊揃ったら、それより古い在庫は毎月自動で倉庫から処分する整理ルール。',
    examPoint:
      'オブジェクトバージョニングを有効化したままライフサイクルを設定しないと、上書きのたびに非現行版が無限に積み上がり請求が膨らむ。版管理とライフサイクルは必ず対で設計する。',
    relatedIds: ['object-versioning', 'soft-delete-vs-versioning', 'cleanup-policy'],
  },
  {
    id: 'snapshot-pointer-swap',
    term: '不変スナップショットとポインタ切替',
    subtitle: 'Immutable Snapshot & Pointer Swap',
    category: 'w03',
    lessons: ['w03-p0', 'w03-p1', 'w03-p2'],
    aliases: ['スナップショット', 'ポインタ切替', 'manifest', 'チェックサム', '不変'],
    summary:
      '検索索引やマニュアル配布データのように複数ファイルが連動するデータを更新するとき、本番が読んでいる既存ファイルを直接上書きせず、新しい保存先（例：`snapshots/2026-12-01-r3/`）へ全ファイルと目録（マニフェスト）を書き切り、整合性チェックに合格してから Firestore の「最新版ポインタ」だけを 1 回で差し替える公開パターン。',
    analogy:
      '展示室のパネルを営業中に 1 枚ずつ貼り替えるのではなく、別室で新展示を丸ごと組み上げて検品し、開館前に案内板の矢印（ポインタ）だけを一瞬で新室へ切り替える運用。',
    examPoint:
      '読み込み途中の中途半端なデータ混在を防ぎ、異常時はポインタを旧版へ戻せる（ただし旧版一式が残っており、読み手がその版を扱えることが前提）。受付時に版を固定した非同期依頼には、当時の世代をそのまま使う。',
    relatedIds: ['object-versioning', 'firestore-document-model', 'rollback'],
  },
  {
    id: 'firestore-document-model',
    term: 'Firestore のデータ構造と上限（1 MiB と書き込みの競合）',
    subtitle: 'Cloud Firestore (Native Mode) Data Model & Limits',
    category: 'w03',
    lessons: ['w03-p0', 'w03-p2'],
    aliases: ['Firestore', 'コレクション', 'ドキュメント', 'サブコレクション', 'Native mode', 'ホットスポット'],
    summary:
      'Google Cloud のフルマネージドなドキュメント型 NoSQL データベース。データベースの中で「コレクション ＞ ドキュメント ＞ サブコレクション ＞ ドキュメント」という順に交互に入れ子になる。1 ドキュメントの最大サイズは 1 MiB で、同じドキュメントへの更新が集中すると競合が起きて処理が遅くなることがある（実際の書き込み性能は競合の度合いや更新するインデックス数に左右される）。新規構築ではリアルタイム機能を備える Native mode を使い、Datastore mode は既存の Datastore API との互換性が必要な場合に選ぶ。',
    analogy:
      'ファイル棚（コレクション）の中に A4 用紙 1 枚分の上限（1 MiB）のカルテ（ドキュメント）を入れ、細かい明細は添付フォルダー（サブコレクション）へ分ける台帳。',
    examPoint:
      'PDF 本文や巨大な索引は 1 MiB 制限と転送費の観点から Cloud Storage に置き、Firestore には最新版ポインタ・処理状態・排他リースなど軽量な構造化データだけを置く。単一ドキュメントへ毎秒何十回も書き込む設計は競合（ホットスポット）の原因になる。',
    relatedIds: ['snapshot-pointer-swap', 'atomic-transaction', 'firestore-ttl', 'cloud-storage'],
  },
  {
    id: 'atomic-transaction',
    term: '原子的操作（Atomic）とトランザクション',
    subtitle: 'Atomic Operation & Transaction',
    category: 'basics',
    lessons: ['w03-p2', 'w03-p3'],
    aliases: ['原子的', 'アトミック', 'トランザクション', '楽観的ロック', '競合リトライ'],
    summary:
      '原子的（Atomic、英語で「それ以上分割できない最小単位」）とは、処理が「すべて成功する」か「まったく行われなかったことになる」かの二択しか起きず、途中状態が外から見えない性質。Firestore のトランザクションは「読んで確認してから書く」操作を原子的に行い、他の同時更新とぶつかった場合は自動で再試行する。',
    analogy:
      '口座 A から 1 万円を引いて口座 B に 1 万円を足す処理を 1 回のまとまりにし、「引いただけで足されていない中途半端な瞬間」を絶対に作らない仕組み。',
    examPoint:
      'トランザクションは競合時に自動リトライされるため、コールバックの中に外部メール送信や課金 API 呼び出しなどの副作用を書いてはいけない（リトライのたびに複数回送信されてしまう）。',
    relatedIds: ['firestore-document-model', 'idempotency', 'lease-intent-receipt'],
  },
  {
    id: 'firestore-ttl',
    term: 'Firestore TTL（Time-to-Live）と非同期削除ラグ',
    subtitle: 'Firestore TTL Policy',
    category: 'w03',
    lessons: ['w03-p2'],
    aliases: ['TTL', '有効期限', '自動削除', 'Time-to-Live'],
    summary:
      'ドキュメント内の日時フィールド（タイムスタンプ）を基準に、期限切れになった古い履歴や一時データをバックグラウンドで自動削除する機能。ただし削除は非同期で行われ、通常は期限到来から 24 時間以内を目安に処理されるため、期限を 1 秒過ぎた瞬間に消えるわけではない。',
    analogy:
      '消費期限が過ぎた書類を夜間の清掃スタッフが巡回回収してくれる仕組み。期限が切れた直後の数時間はまだ机の上に残っている可能性がある。',
    examPoint:
      'TTL は保管費と肥大化を抑える掃除機能であり、厳密な有効期限チェックの代わりにはならない。アプリやクエリ側でも必ず `expiresAt > now` のような時刻条件で期限切れデータを除外する。',
    relatedIds: ['firestore-document-model', 'sync-vs-async', 'lease-intent-receipt'],
  },
  {
    id: 'cloud-tasks',
    term: 'Cloud Tasks（マネージド非同期キューと流量制御）',
    subtitle: 'Cloud Tasks Managed Queue',
    category: 'w03',
    lessons: ['w03-p0', 'w03-p3', 'w03-p4'],
    aliases: ['Cloud Tasks', 'タスクキュー', 'キュー', '流量制御', 'dispatchDeadline'],
    summary:
      '同期 API から切り離した個別処理をキューに預かり、指定した送信レート（`maxDispatchesPerSecond`）と同時実行数（`maxConcurrentDispatches`）を守りながらワーカーの HTTP エンドポイントへ非同期配信するサービス。タスクサイズ上限は公式ドキュメントの参照箇所によって記載が異なる（クォータ表では 1 MiB、個別作成の REST リファレンスでは 100 KB）ため、実務では 100 KB を十分下回る軽量な参照情報だけを載せるのが安全。未来の実行予約は最大 30 日先まで、HTTP ディスパッチのタイムアウト（`dispatchDeadline`）は既定 10 分（15 秒〜30 分）。',
    analogy:
      '窓口（同期 API）が受け付けた依頼書をいったん整理箱（キュー）に入れ、奥の作業室（ワーカー）がパンクしないペースで 1 枚ずつ渡してくれる進行係。',
    examPoint:
      'HTTP 2xx（200〜299）だけを成功とみなしてタスクを完了する。4xx・5xx・タイムアウトはすべて再試行対象になるため、ワーカー側のエラー設計と冪等性が必須。',
    relatedIds: ['tasks-vs-pubsub', 'at-least-once', 'idempotency', 'backoff-retry'],
  },
  {
    id: 'tasks-vs-pubsub',
    term: 'Cloud Tasks と Pub/Sub の違い',
    subtitle: 'Explicit Invocation vs Event-Driven Fan-out',
    category: 'w03',
    lessons: ['w03-p3'],
    aliases: ['Pub/Sub との違い', 'ファンアウト', '疎結合', '1対1', '1対多'],
    summary:
      'Cloud Tasks は「呼び出し側が実行先（ワーカー URL）を明示的に知っており、1 対 1 で処理実行・流量制御・実行時刻予約・タスク名による投入重複抑止を行いたい」ときに使う。一方 Pub/Sub は「送信側は『注文が起きた』というイベントをトピックへ投げるだけで、誰が何社受け取るかを知らない（1 対多のファンアウト・疎結合）」ときに使う。',
    analogy:
      'Cloud Tasks は「宛名と配達ペースを指定して担当部署へ送る業務依頼書」、Pub/Sub は「館内放送で出来事をアナウンスし、関心のある部署がそれぞれ自由に反応する仕組み」。',
    examPoint:
      '下流 API のレート制限保護や最大 30 日先までの個別遅延実行、タスク名による二重投入抑止が目的なら Cloud Tasks。複数サービスへの同時イベント配信や大規模ストリーミングなら Pub/Sub を選ぶ。',
    relatedIds: ['cloud-tasks', 'pubsub', 'scheduler-vs-tasks'],
  },
  {
    id: 'at-least-once',
    term: '少なくとも 1 回配信（At-Least-Once）と成否不明のタイムアウト',
    subtitle: 'At-Least-Once Delivery & Ambiguous Timeout',
    category: 'basics',
    lessons: ['w03-p0', 'w03-p3', 'w03-p4'],
    aliases: ['At-Least-Once', '少なくとも1回', '重複配信', '曖昧なタイムアウト', '成否不明のタイムアウト', 'Exactly-Once'],
    summary:
      '分散システムで依頼を取りこぼさないよう、成功応答を確認できないときに再試行設定に従って同じメッセージやタスクを再送する配信方式。ワーカーは処理に成功したのにネットワーク瞬断やタイムアウトで `200 OK` がキューへ戻らない状態（成否不明のタイムアウト）が起きると、キューは未完了と判断して同じ依頼をもう一度送る。',
    analogy:
      '電話で注文を伝えた直後に通話が切れ、相手がメモできたか分からないため、取りこぼしを防ぐためにもう一度かけ直して同じ注文を伝える状況。',
    examPoint:
      'Cloud Tasks・Cloud Scheduler・Pub/Sub のいずれも「同じ依頼が 2 回届くことは普通に起き得る」前提で設計する。取りこぼし防止は基盤の仕事、二重処理防止は受け手アプリの責任。',
    relatedIds: ['idempotency', 'cloud-tasks', 'task-dedup-vs-idempotency', 'lease-intent-receipt'],
  },
  {
    id: 'idempotency',
    term: '冪等性（Idempotency）と冪等キー',
    subtitle: 'Idempotency & Idempotency Key',
    category: 'basics',
    lessons: ['w02-p1', 'w03-p0', 'w03-p3'],
    aliases: ['冪等性', 'べき等', 'Idempotency', '冪等キー', '二重処理防止'],
    summary:
      '英語の idempotent（同じ操作を何度繰り返しても結果が変わらない、という数学由来の語）が原義。同じ依頼 ID（冪等キー）を持つリクエストが 2 回・3 回届いても、DB への登録・課金・通知などの最終結果が「1 回だけ実行したとき」と完全に一致するように作る設計性質。',
    analogy:
      'エレベーターの「5 階」ボタンを 3 回押しても、エレベーターが 5 階に 3 回止まるわけではなく 1 回だけ止まる仕組み。',
    examPoint:
      'データベースへの保存だけなら依頼 ID をキーにした条件付き新規作成（`create`）で重複を防げる。外部通知や決済が絡む場合は、送信先での冪等キー重複排除や先方履歴との照合まで組み合わせる。',
    relatedIds: ['at-least-once', 'task-dedup-vs-idempotency', 'lease-intent-receipt', 'atomic-transaction'],
  },
  {
    id: 'task-dedup-vs-idempotency',
    term: 'タスク名の重複チェックとワーカー側冪等性の違い',
    subtitle: 'Task Name Deduplication vs Worker Idempotency',
    category: 'w03',
    lessons: ['w03-p3'],
    aliases: ['タスク名', '重複抑止', '重複チェック', 'ALREADY_EXISTS', 'トゥームストーン'],
    summary:
      'Cloud Tasks で依頼 ID から一意に決まる固定のタスク名（例：`deliver-req-0042`）を指定すると、同じ名前のタスクをキューへ二重登録しようとしたときに `409 ALREADY_EXISTS` で弾ける（削除後もしばらく同名再利用がブロックされる）。ただしこれは「キューへの二重登録」を防ぐだけであり、すでに登録された 1 件のタスクがタイムアウト等でワーカーへ再配信されたときの二重実行までは防げない。',
    analogy:
      '受付窓口で「同じ番号の依頼書を 2 枚受け取らない」チェック（タスク名の重複チェック）だけでは、配達員が応答確認できず同じ 1 枚を 2 回届けたときの重複作業は防げない。作業室側の台帳照合（ワーカー冪等性）が必須。',
    examPoint:
      'キューへの二重登録はタスク名で抑え、配信後の重複実行はワーカー側で業務上の依頼 ID を使って制御する二段構えが基本。外部 API へ送る場合は、その宛先でも同じ冪等 ID で重複排除・照合できるか確認する。',
    relatedIds: ['idempotency', 'at-least-once', 'cloud-tasks', 'lease-intent-receipt'],
  },
  {
    id: 'lease-intent-receipt',
    term: 'リース（Lease）・配信意図（Intent）・完了証跡（Receipt）',
    subtitle: 'Processing Lease, Delivery Intent & Receipt',
    category: 'w03',
    lessons: ['w03-p2', 'w03-p3'],
    aliases: ['リース', 'lease', '配信意図', 'intent', '証跡', 'receipt', '排他制御'],
    summary:
      '非同期ワーカーが二重処理を防ぐための 3 点状態管理パターン。① リース（Lease＝期限付き使用権）：Firestore 上で「今このワーカーが処理中」という所有権を原子的に確保し並行実行を防ぐ。② 配信意図（Intent）：メール送信など取り消せない外部処理を起こす直前に「これから送る」という記録を書き換えずに残す。③ 完了証跡（Receipt）：外部送信が成功した直後に結果 ID を記録する。',
    analogy:
      '振込作業の前に担当札を取り（リース）、送金台帳に「送金予定」と書いてから振込を実行し（配信意図）、完了後に受付番号を控える（完了証跡）手順。途中で回線が切れたら、台帳と銀行履歴を確認してから再開する。',
    examPoint:
      '外部システムへの送信は Firestore トランザクションで巻き戻せない。配信意図と完了証跡を分け、さらに前段の重い計算結果を保存しておけば、配信失敗からの復旧時に重い計算をやり直さず配信だけ再開できる。',
    relatedIds: ['idempotency', 'atomic-transaction', 'at-least-once', 'firestore-ttl'],
  },
  {
    id: 'backoff-retry',
    term: '指数バックオフ（Exponential Backoff）と 4xx / 5xx 再試行',
    subtitle: 'Exponential Backoff & Retry Semantics',
    category: 'basics',
    lessons: ['w03-p0', 'w03-p3'],
    aliases: ['指数バックオフ', 'バックオフ', 'backoff', 'ジッター', 'リトライ', '再試行'],
    summary:
      '英語の back off（一歩引く）が原義。エラー時に即座に連打せず、1 秒 → 2 秒 → 4 秒 → 8 秒と待ち時間を指数関数的に広げ（さらに微小な揺らぎ＝ジッターを足して同時殺到を避け）ながら再試行する制御。Cloud Tasks では `minBackoff`・`maxBackoff`・`maxDoublings`・`maxAttempts` で調整できる。',
    analogy:
      '話し中の電話を 1 秒おきに掛け直して回線をパンクさせるのではなく、1 分、2 分、4 分と間隔を広げながらかけ直す配慮。',
    examPoint:
      'Cloud Tasks は HTTP 2xx 以外のすべてを再試行する。入力不正などの恒久エラーで `400 Bad Request` を返しても自動でリトライし続けるため、再試行しても直らないエラーは原因を記録・隔離したうえで `2xx` で終了させる設計を検討する（キュー全体の `maxAttempts` を極端に絞ると、一時的な `503` 等の正常な再試行まで早期に打ち切られてしまう）。',
    relatedIds: ['cloud-tasks', 'http-status', 'at-least-once'],
  },
  {
    id: 'scheduler-vs-tasks',
    term: 'Cloud Scheduler と Cloud Tasks の違い',
    subtitle: 'Cron Schedule vs Individual Async Task',
    category: 'w03',
    lessons: ['w03-p0', 'w03-p4'],
    aliases: ['Scheduler と Tasks', 'cron', '定期実行', '遅延実行'],
    summary:
      'Cloud Scheduler は「毎晩午前 2 時」「毎週月曜 9 時」などカレンダー（cron 式）に沿って繰り返し起動するフルマネージド cron。一方 Cloud Tasks は、ユーザー操作やイベントのたびに発生する個別の仕事を「今すぐ」または「最大 30 日先までの指定時刻以降」に配信できるマネージドキュー（失敗や応答不達時は同じ依頼が再配信されることもある）。',
    analogy:
      'Cloud Scheduler は「毎朝 2 時に自動で鳴る目覚まし時計」、Cloud Tasks は「依頼が来るたびに依頼票を受け付け、担当者に渡す速さを調整する仕組み」。',
    examPoint:
      '定期バッチの起動は Cloud Scheduler、個別リクエストの非同期化・流量制御・遅延実行は Cloud Tasks。実務では「Scheduler で定時起動し、大量の個別処理があれば Tasks へ展開する」組み合わせも多い。',
    relatedIds: ['cloud-scheduler', 'cloud-tasks', 'scheduler-timezone-token'],
  },
  {
    id: 'scheduler-timezone-token',
    term: 'Cloud Scheduler のタイムゾーン（既定 UTC）と OIDC / OAuth 切替',
    subtitle: 'Scheduler Timezone, Attempt Deadline & Token Selection',
    category: 'w03',
    lessons: ['w03-p4'],
    aliases: ['UTC', 'Asia/Tokyo', 'attempt-deadline', 'OIDC', 'OAuth', '時差ズレ'],
    summary:
      'Cloud Scheduler のタイムゾーン既定値は `Etc/UTC`。たとえば日本時間の午前 2 時が要件なら、`0 2 * * *` と `--time-zone=Asia/Tokyo` を組み合わせる。同じ式を UTC で評価すると日本時間の午前 11 時になる。1 回の HTTP 試行タイムアウト（`attempt-deadline`）は既定 3 分（180 秒）、設定範囲は 15 秒〜30 分。また認証トークンは宛先によって使い分け、非公開の Cloud Run サービス（`*.run.app`）には OIDC トークン、Cloud Run ジョブ起動 API（`run.googleapis.com`）などの Google Cloud API には OAuth アクセストークンを使う。',
    analogy:
      '世界標準時の腕時計（UTC）を東京時間に合わせずに午前 2 時のアラームをセットすると、午前 11 時に鳴ってしまうのと同じ。また建物入口の社員証（OIDC）と Google 事務局窓口の通行証（OAuth）を宛先ごとに持ち替える。',
    examPoint:
      '夏時間のある地域では時刻のスキップや重複も起き得るため、日本の業務は Asia/Tokyo を明示する。また Cloud Run ジョブ起動 API は起動受付をすぐ返すため、20 分かかるジョブでも Scheduler の attempt-deadline を 25 分に延ばす必要はない。',
    relatedIds: ['cloud-scheduler', 'id-vs-oauth-token', 'scheduler-vs-tasks', 'cloud-run-service-vs-job'],
  },

  // 第4週の一段下の基礎語（OS・HTTP・統計・運用現場）
  {
    id: 'stdout-stderr',
    term: '標準出力（stdout）と 標準エラー出力（stderr）',
    subtitle: 'Standard Output & Standard Error (OS Output Streams)',
    category: 'basics',
    lessons: ['w04-p2', 'w04-p4'],
    aliases: ['stdout', 'stderr', '標準出力', '標準エラー出力', 'リダイレクト'],
    summary:
      'プログラムが外へ文字を書き出すために OS が最初から用意している 2 本の出口パイプ。ターミナルで `echo "Hello"` を実行すると画面に表示され、`echo "Hello" > hoge.txt` のように `>` を付けるとファイルへ向き先を付け替えられる（リダイレクト）。何も指定しないときの通常の出口が 1 番（`stdout`）、診断用の出口が 2 番（`stderr`）。Cloud Run のコンテナには画面（モニター）がない代わりに、この 2 本の出口パイプがそのまま Cloud Logging の回収口に直結している。',
    analogy:
      '作業台から伸びる 2 本のメモ送信用シュート（通常メモ用とエラー報告用）。パソコンでは目の前の画面に出るが、クラウドの工場ではどちらもそのまま中央の日報ボックスへ自動で吸い込まれる。',
    examPoint:
      'Cloud Run でアプリが `print()` などで 1 行 JSON を `stdout` へ書くだけで低レイテンシに構造化ログが残るのは、基盤がこの出口パイプを非同期に自動回収しているため。',
    relatedIds: ['request-vs-container-log', 'structured-logging', 'exit-code'],
  },
  {
    id: 'exit-code',
    term: '終了コード（Exit Code：0 と 0 以外）',
    subtitle: 'Process Exit Status (0 = Success, Non-zero = Failure)',
    category: 'basics',
    lessons: ['w02-p1', 'w04-p1'],
    aliases: ['終了コード', 'exit 0', 'exit 1', '非ゼロ終了', 'ステータスコード'],
    summary:
      'プログラムやコマンドが実行を終えるとき、呼び出し元の OS に必ず返す 0〜255 の小さな整数。Unix / Linux 共通の約束として「`0`＝正常に完了」「`1` など `0` 以外（非ゼロ）＝異常・失敗」を表す。ターミナルでは直前のコマンドの結果を `echo $?` で確認できる。',
    analogy:
      '作業が終わった担当者が、結果の長い報告書とは別に「完了（0）」か「異常あり（1）」の札を 1 枚だけ監督へ返す約束。',
    examPoint:
      '通常の直列ビルドではテストが非ゼロで終了すれば後続ステップは止まる。画面に表示された文字と終了コードは独立しているため、失敗時に必ず非ゼロを返す必要がある（並列実行や失敗許容設定を使う場合は挙動を別途確認する）。',
    relatedIds: ['cloud-build-yaml-sa', 'cloud-run-service-vs-job', 'stdout-stderr'],
  },
  {
    id: 'http-header-proxy',
    term: 'HTTP ヘッダー／ボディ と 入口プロキシ',
    subtitle: 'HTTP Request Envelope & Reverse Proxy Layer',
    category: 'basics',
    lessons: ['w01-p1', 'w04-p0', 'w04-p2', 'w04-p4'],
    aliases: ['HTTPヘッダー', 'プロキシ', '入口プロキシ', 'Authorization', 'X-Cloud-Trace-Context'],
    summary:
      'HTTP 通信は「封筒の表書き（ヘッダー：宛先・認証トークン `Authorization: Bearer ...`・受付番号 `X-Cloud-Trace-Context` 等）」と「中身（ボディ：検索文や JSON データ）」に分かれている。また Cloud Run では、クライアントからの通信は直接コンテナに届かず、手前に Google 管理の「受付サーバー（入口プロキシ）」が立って認証や同時実行枠を先にチェックする。',
    analogy:
      '会社宛ての封筒（HTTP）が社員の机（コンテナ）へ届く前に、1 階の受付窓口（プロキシ）が封筒の表の入館証（認証ヘッダー）を確認し、受付番号（トレース ID）のシールを貼ってから中へ通す流れ。',
    examPoint:
      '入口プロキシで拒否されたリクエストはコンテナへ届かないためアプリログに残らない。コンテナに到達して `X-Cloud-Trace-Context` からトレース ID を取得できた場合は、所定形式で構造化ログへ載せて入口ログと結び付ける。',
    relatedIds: ['request-vs-container-log', 'structured-logging', 'http-status', 'run-invoker'],
  },
  {
    id: 'percentile-cardinality',
    term: 'パーセンタイル（p95）と カーディナリティ（系列の本数）',
    subtitle: 'Tail Latency Percentiles & Metric Cardinality',
    category: 'basics',
    lessons: ['w04-p3'],
    aliases: ['パーセンタイル', 'p50', 'p95', 'p99', 'カーディナリティ', '時系列', 'テール遅延'],
    summary:
      'パーセンタイルは全リクエストを応答が速い順に並べ、「全体の何 % までがその時間以下に収まっているか」を見る指標（本教材では件数 × `0.95` を切り上げた順位を `p95` とし、100 件なら 95 番目。実運用では分布データから推定することもある）。カーディナリティはメトリクスラベルが取り得る値の種類の多さで、ラベルの組み合わせが増えるほど時系列（折れ線）の本数も増える。',
    analogy:
      'パーセンタイル＝「100 人の待ち時間を短い順に並べて 95 番目の人を見る」こと（平均では隠れる、すごく待たされた人を見逃さない）。カーディナリティ＝「集計ノートのページ数」（「男女別」なら 2 ページで済むが、「来店客 1 人ごとの伝票番号別」にするとページが無限に増えてパンクする）。',
    examPoint:
      '遅い 5 件が `p95` に表れないことがあるため、要件に応じて `p99` や「目標時間を超えた件数／割合」も確認する。また `request_id` のような高カーディナリティ値をメトリクスラベルへ入れると時系列数が急増するため、ラベルは低カーディナリティ項目に絞る。',
    relatedIds: ['cloud-monitoring', 'log-based-metrics'],
  },
  {
    id: 'worm-siem',
    term: 'WORM（改ざん不可保管）と SIEM（統合セキュリティ監視）',
    subtitle: 'Write-Once-Read-Many & Security Information and Event Management',
    category: 'basics',
    lessons: ['w04-p2'],
    aliases: ['WORM', 'SIEM', '保持ポリシーロック', 'Splunk', 'Datadog'],
    summary:
      'WORM（Write Once Read Many＝1 度書いたら何度でも読めるが書き換え・削除不可）は、金融・医療などの監査で「たとえ社内の強い管理者であっても、指定年数が経つまで記録を消せない状態」を保証する仕組み（GCS の保持ポリシーロックで実現）。SIEM（シーム）は、クラウド・社内 PC・ネットワーク機器など全社のログを 1 か所に集め、不審な操作を即座に検知する統合セキュリティ監視ツール（Splunk や Datadog 等）。',
    analogy:
      'WORM は「一度入れて鍵を壊したタイムロック金庫」、SIEM は「会社中の防犯カメラとドアセンサーの警報が 1 つの警備室モニターへ集まる仕組み」。',
    examPoint:
      'Cloud Storage へログを転送しただけでは管理者による削除を防げない。WORM 保護には保持ポリシーの設定とロックを組み合わせ、外部 SIEM 連携には Pub/Sub と購読側の仕組みを用意する。',
    relatedIds: ['log-router-sink', 'cloud-audit-logs', 'pubsub', 'cloud-storage'],
  },

  // 第4週：認証基盤整理・Cloud Build・Cloud Logging・Cloud Monitoring・リリース検証
  {
    id: 'service-agent-vs-user-sa',
    term: 'ユーザー管理 SA と Google 管理サービスエージェント',
    subtitle: 'User-Managed Service Account vs Google-Managed Service Agent',
    category: 'w04',
    lessons: ['w04-p0', 'w04-p1', 'w04-p2'],
    aliases: ['自作SA', 'ユーザー管理SA', 'サービスエージェント', 'gcp-sa-', 'writerIdentity'],
    summary:
      'ユーザー管理 SA（`NAME@PROJECT.iam.gserviceaccount.com`）は自分が作成し、アプリ実行・ビルド・呼び出しの名札として最小権限を割り当てるアカウント。Google 管理サービスエージェント（`service-NUMBER@gcp-sa-<service>.iam.gserviceaccount.com` や `@serverless-robot-prod`）は API 有効化時に Google が自動生成し、イメージ pull やキュー配信・ログシンク転送などの裏方操作を担う主体。',
    analogy:
      '自作 SA＝自社で雇って担当業務の鍵だけ渡すスタッフ、サービスエージェント＝ビル管理会社（Google）が設備保守や配送のために自動配置する専属係員。',
    examPoint:
      '同一プロジェクト内ではサービスエージェントの基本権限が自動付与されるため意識しにくいが、別プロジェクトの AR pull やログシンク宛先書き込みではサービスエージェント側へ権限を付ける必要がある。',
    relatedIds: ['service-account', 'cloud-run-service-agent', 'adc', 'id-vs-oauth-token', 'act-as'],
  },
  {
    id: 'cloud-build-yaml-sa',
    term: 'Cloud Build（cloudbuild.yaml・専用ビルド SA・options.logging）',
    subtitle: 'Cloud Build Pipeline, Custom Build SA & Logging Behavior',
    category: 'w04',
    lessons: ['w04-p0', 'w04-p1'],
    aliases: ['cloudbuild.yaml', '専用ビルドSA', 'CLOUD_LOGGING_ONLY', 'defaultLogsBucketBehavior', '/workspace'],
    summary:
      '`cloudbuild.yaml` に定義した各ステップを別々のコンテナで実行し、同一ビルド内では作業ディレクトリ `/workspace` を共有するマネージド CI。ユーザー管理の専用ビルド SA にはソース読み取りと Artifact Registry 書き込みに必要な最小権限を与え、ビルドログを Cloud Logging だけに送る場合は `options.logging: CLOUD_LOGGING_ONLY` と `roles/logging.logWriter` を指定する。',
    analogy:
      '設計図（`cloudbuild.yaml`）に沿って検品・梱包・入庫を自動実行する製造ライン。作業員（専用ビルド SA）には倉庫への入庫権と作業日報の記入権だけを渡し、店舗の金庫の鍵は持たせない。',
    examPoint:
      'テストステップを前に置いた直列実行で失敗時に確実に止め、成功後に保存したイメージの不変ダイジェスト（`@sha256:...`）を次工程へ渡す。',
    relatedIds: ['cloud-build', 'artifact-registry', 'tag-vs-digest', 'service-agent-vs-user-sa', 'act-as'],
  },
  {
    id: 'structured-logging',
    term: '構造化ログ（JSON ログ）とトレース相関',
    subtitle: 'Structured JSON Logging & Trace Correlation',
    category: 'w04',
    lessons: ['w04-p0', 'w04-p2', 'w04-p3', 'w04-p4'],
    aliases: ['構造化ログ', 'jsonPayload', 'severity', 'X-Cloud-Trace-Context', 'トレース相関'],
    summary:
      'アプリが標準出力（`stdout`）へ平文ではなく 1 行の JSON（`severity`・`event`・`message`・`logging.googleapis.com/trace` 等を含む）で書き出すロギング手法。Cloud Logging が自動解析して `jsonPayload` と重要度 `severity` に格納し、さらにトレース ID で入口リクエストログとアプリログを親子で束ねられる。',
    analogy:
      '自由記述のメモ帳へそのまま書き並べる代わりに、日時・重要度・伝票番号・事象の欄が揃った定型伝票で記録することで、あとから 1 秒で絞り込める状態にする工夫。',
    examPoint:
      'トークン・秘密値・生の個人情報（PII）はログへ書かず、JSON に `event` などの安定した項目を残す。1 行に収まっていても JSON 構文が壊れていると項目を指定した検索やメトリクス集計が機能しない。',
    relatedIds: ['request-vs-container-log', 'log-based-metrics', 'release-triage-verification'],
  },
  {
    id: 'request-vs-container-log',
    term: 'Cloud Run リクエストログ と コンテナログ',
    subtitle: 'run.googleapis.com/requests vs stdout/stderr Container Logs',
    category: 'w04',
    lessons: ['w04-p2', 'w04-p4'],
    aliases: ['リクエストログ', 'コンテナログ', 'stdout', 'stderr', 'requests'],
    summary:
      'Cloud Run が出力する 2 層のログ。`run.googleapis.com/requests` は入口プロキシが全 HTTP リクエストについて自動記録するログ（URL・ステータス・遅延など）で、`stdout` / `stderr` はコンテナ内のアプリが出力した内容が残るログ。',
    analogy:
      'ビルの受付ゲート通過記録（リクエストログ）と、各部署の室内作業メモ（コンテナログ）。受付ゲートで追い返された来客は室内メモには一切残らない。',
    examPoint:
      '入口で拒否されると `stdout` には残らないが、アプリログの検索結果が空である事実だけでは未到達と断定できない。検索条件・除外フィルタ・到着遅延・アプリの出力有無と `requests` ログを照合して切り分ける。',
    relatedIds: ['structured-logging', 'http-status', 'run-invoker', 'release-triage-verification'],
  },
  {
    id: 'cloud-audit-logs',
    term: 'Cloud Audit Logs（4 種別と保持期間）',
    subtitle: 'Admin Activity / System Event / Data Access / Policy Denied',
    category: 'w04',
    lessons: ['w04-p0', 'w04-p2'],
    aliases: ['監査ログ', 'Admin Activity', 'Data Access', 'System Event', 'Policy Denied', '_Required', '_Default'],
    summary:
      '「誰が・いつ・どこで・何をしたか」を記録する監査ログ 4 種。① Admin Activity（設定変更）と ② System Event（Google 側自動操作）は常に有効・無効化不可・無料で `_Required` バケットに 400 日保持。③ Policy Denied（セキュリティポリシー拒否）も既定で有効で `_Default` バケットへ入る。④ Data Access（データ読み書き）は BigQuery など一部を除き既定で無効のため必要なサービスのみ有効化し、`_Default` バケット（既定 30 日・1〜3650 日変更可）へ入る。',
    analogy:
      '金庫の鍵設定変更（Admin Activity）は常時 400 日無料で自動録画。書類の閲覧履歴（Data Access）は量が多いので必要な部屋だけスイッチを入れて録画する運用。',
    examPoint:
      '「Data Access は BigQuery など一部を除き既定で無効」「`_Required` は 400 日固定・除外不可」「400 日超の保管や改ざん防止は GCS シンク＋保持ポリシーロック」の 3 点が特に重要。',
    relatedIds: ['log-router-sink', 'structured-logging', 'least-privilege'],
  },
  {
    id: 'log-router-sink',
    term: 'Log Router・ログシンク・除外フィルタ',
    subtitle: 'Cloud Logging Log Router, Sinks (writerIdentity) & Exclusions',
    category: 'w04',
    lessons: ['w04-p2'],
    aliases: ['Log Router', 'ログシンク', 'シンク', '除外フィルタ', '集約シンク', 'writerIdentity'],
    summary:
      'プロジェクトや組織・フォルダを通過するすべてのログを条件に応じて振り分けるルーター。長期安価・WORM 保管は Cloud Storage シンク、SQL 横断分析は BigQuery シンク、外部 SIEM 連携は Pub/Sub シンクへ流す。不要なログの課金を抑える除外フィルタ（Exclusion）は対象バケット（`_Default` など）へ取り込まれる前に適用される（`_Required` は除外不可）。',
    analogy:
      '郵便仕分け機（Log Router）。大切な契約書は長期倉庫（GCS）へ、集計用伝票は分析室（BigQuery）へ、不要なチラシは保管棚へ入れる前に除外する。',
    examPoint:
      'シンクは作成後の新規ログから転送する（過去ログは遡らない）。宛先への書き込み権限はシンク作成者ではなくシンクの `writerIdentity` へ付与する。',
    relatedIds: ['cloud-audit-logs', 'cloud-storage', 'pubsub', 'service-agent-vs-user-sa'],
  },
  {
    id: 'cloud-monitoring',
    term: 'Cloud Monitoring と Golden Signals（p95・メトリクススコープ）',
    subtitle: 'Metrics, Percentiles & Metrics Scope',
    category: 'w04',
    lessons: ['w04-p0', 'w04-p3', 'w04-p4'],
    aliases: ['Cloud Monitoring', 'メトリクス', 'p95', 'p99', 'パーセンタイル', 'メトリクススコープ', 'Golden Signals'],
    summary:
      'リクエスト数（`2xx`/`4xx`/`5xx`）、レイテンシ分布（p50/p95/p99）、稼働インスタンス数、CPU/メモリなどの数値時系列を収集・可視化・アラート通知する監視基盤。複数プロジェクトを 1 つの監視プロジェクトのメトリクススコープへ束ねて横断監視できる。',
    analogy:
      '車のスピードメーターや水温計（Monitoring）で異常の兆候を即座に察知し、原因の詳細点検はドライブレコーダーの記録（Logging）で行う分業。',
    examPoint:
      '遅延監視は平均値ではなく p95/p99 を見る（一部の極端な遅延が平均で隠れるため）。「メトリクスで検知 → ログで個別原因特定」が鉄則。',
    relatedIds: ['log-based-metrics', 'alert-uptime-slo', 'structured-logging', 'release-triage-verification'],
  },
  {
    id: 'log-based-metrics',
    term: 'ログベースメトリクス（カウンター型・分布型・カーディナリティ）',
    subtitle: 'Log-based Metrics (Counter vs Distribution & Cardinality)',
    category: 'w04',
    lessons: ['w04-p3', 'w04-p4'],
    aliases: ['ログベースメトリクス', 'カウンター型', '分布型', 'カーディナリティ', '高カーディナリティ'],
    summary:
      'Cloud Logging を流れるログからフィルタ一致件数（カウンター型）やログ内数値の統計分布（分布型）を自動集計し、Cloud Monitoring のグラフやアラートに使える指標へ変換する機能。作成以降の新規ログから集計される。',
    analogy:
      '伝票の束（ログ）から「返品理由コード別の件数」だけを自動カウントする集計カウンター。伝票番号（`request_id`）ごとに別カウンターを作るとカウンター棚が溢れてしまう。',
    examPoint:
      'メトリクスラベルに `request_id` や `user_id` のような無数に増える値（高カーディナリティ）を入れると時系列数が急増して上限到達や課金増を招く。ラベルは数〜数十種類の値に絞る。',
    relatedIds: ['cloud-monitoring', 'structured-logging', 'alert-uptime-slo'],
  },
  {
    id: 'alert-uptime-slo',
    term: 'アラートポリシー・Uptime Check・SLO の入口',
    subtitle: 'Alerting Policy Duration, Uptime Checks & SLO/Error Budget',
    category: 'w04',
    lessons: ['w04-p3'],
    aliases: ['アラートポリシー', 'Uptime Check', '外形監視', 'SLO', 'エラーバジェット', '持続時間'],
    summary:
      'メトリクスがしきい値を一定時間（持続時間 Duration）連続して超えたときに通知チャネル（メール / Slack / Pub/Sub 等）へ通知する仕組みがアラートポリシー。複数リージョンから外部疎通を定期点検するのが Uptime Check。100% ではなく許容エラー枠（エラーバジェット）を定めて運用の優先度を決める目標が SLO（第13週で深掘り）。',
    analogy:
      '火災報知器（アラート）は湯気で一瞬反応しただけでは鳴らず、数分煙が続いたら確実に鳴るように調整する。定期的に外から電話して繋がるか確かめるのが Uptime Check。',
    examPoint:
      '深夜呼び出しなどの高優先度アラートは CPU 高騰などの原因ではなく、5xx 率急増・遅延悪化・疎通断といった「ユーザー影響の症状」に対して設定する。',
    relatedIds: ['cloud-monitoring', 'log-based-metrics', 'billing-budget'],
  },
  {
    id: 'release-triage-verification',
    term: '4 層エラー切り分け と 切り戻し後の復旧観測',
    subtitle: '4-Layer Error Triage & Post-Rollback Verification',
    category: 'w04',
    lessons: ['w04-p0', 'w04-p4'],
    aliases: ['リリース検証', '障害切り分け', '復旧観測', '止血', '切り戻し確認'],
    summary:
      '呼び出し側の結果・入口リクエストログ・アプリログ・下流の応答と処理能力を突き合わせて障害の層を特定する手順。新版固有の異常と確認でき、旧版のデータ互換性も安全なら再ビルドせず配分を旧版 100% へ戻し、反映後の新規リクエストと処理中・タグ経由の要求を区別して復旧を確定する。',
    analogy:
      '急病の患者に対し、まず止血（旧版へ切り戻し）してバイタルサイン（メトリクス・ログ・疎通）が安定したのを確認してから、落ち着いて精密検査（コード修正）へ進む救急手順。',
    examPoint:
      '`update-traffic` コマンドの成功だけでは復旧完了にならない。トラフィック 0% でも生きている `--tag` URL の扱いや、切り戻しても直らないデータ破損の切り分けまで含めて運用設計する。',
    relatedIds: ['request-vs-container-log', 'rollback', 'revision-tag', 'cloud-monitoring'],
  },
  // 第5週：VPC ネットワーク基礎・一段下の前提語
  {
    id: 'dns-tcp-http-layer',
    term: 'DNS・TCP 接続（送信元/宛先ポート）・HTTP の層',
    subtitle: 'DNS Resolution, TCP 4-Tuple (Src/Dst IP:Port) & HTTP',
    category: 'w05',
    lessons: ['w05-p0', 'w05-p2', 'w05-p3'],
    aliases: ['DNS', 'TCP', 'ポート番号', '送信元ポート', '待ち受け', 'タイムアウト', 'Connection refused'],
    summary:
      'アプリが `https://...` へアクセスするときは、① DNS で名前を IP アドレスへ変換し、② クライアント側の一時ポート（例：`51234`）からサーバー側の待ち受けポート（例：`443` や `8080`）へ TCP 接続を張り、③ その上で TLS と HTTP をやり取りする。途中で失敗すると層ごとに症状が変わる。',
    analogy:
      '① 電話帳で番号を調べる（DNS）→ ② 相手の指定内線へ電話を掛ける（TCP・ポート）→ ③ 用件を話す（HTTP）。呼び出し音が鳴りっぱなしで誰も出ないのがタイムアウト、内線が未使用で即「プープー」と切られるのが接続拒否、相手が出た上で「権限がありません」と断られるのが HTTP 403。',
    examPoint:
      'ファイアウォール破棄（タイムアウト）、サーバーのポート未待ち受け（Connection refused）、入口やアプリ到達後の拒否（HTTP 403/404）は観測症状が異なる。症状から止まった層を切り分ける。',
    relatedIds: ['http-status', 'vpc-firewall', 'cloud-nat'],
  },
  {
    id: 'cidr-ip-address',
    term: 'IP アドレス（プライベート／パブリック）と CIDR',
    subtitle: 'IPv4 Private/Public Addresses & CIDR Prefix Length',
    category: 'w05',
    lessons: ['w05-p0', 'w05-p1', 'w05-p2'],
    aliases: ['IPアドレス', 'CIDR', 'RFC 1918', 'プライベートIP', 'パブリックIP', '/24', '/26', '/32', '0.0.0.0/0'],
    summary:
      'IPv4 は 8 ビット（`0〜255`）× 4 区切り（4 オクテット）＝32 ビットのアドレス。インターネット全体で一意な「パブリック IP」と、社内や VPC 内部で自由に使える「プライベート IP（RFC 1918：`10.0.0.0/8` 等）」に分かれる。CIDR 表記の `/N` は上位 N ビットが固定で残り `32 - N` ビットが可変であることを表す（`/16`＝第 1・第 2 オクテット固定で 65,536 個、`/24`＝第 1〜第 3 オクテット固定で 256 個、`/26`＝64 個、`/32`＝1 個の IPv4 アドレス、`0.0.0.0/0`＝全 IPv4 アドレスとの一致）。',
    analogy:
      'パブリック IP は世界中から郵便が届く住所、プライベート IP は自社ビルの中だけで通じる内線番号。`/24` や `/26` は「どの番号からどの番号までを 1 つの区画として確保するか」の区画幅。',
    examPoint:
      '`0.0.0.0/0` は「すべての IPv4 アドレスに一致する範囲」を意味するだけで、インターネット到達を保証するものではない。また `/26`→`/25` のように拡張するときは CIDR の 2 進数境界に従う。',
    relatedIds: ['vpc-subnet-cidr', 'vpc-routes', 'cloud-nat'],
  },
  {
    id: 'vpc-subnet-cidr',
    term: 'サブネット・予約 4 IP・カスタムモード VPC',
    subtitle: 'Regional Subnet, 4 Reserved IPs & Custom Mode VPC',
    category: 'w05',
    lessons: ['w05-p1', 'w05-p4'],
    aliases: ['サブネット', '予約IP', 'カスタムモード', '自動モード', 'Auto mode', 'Custom mode'],
    summary:
      'グローバルな VPC の中にリージョン単位で作る IP アドレス区画（1 リージョンに複数作成可、同一リージョン内の全ゾーンにまたがる）。プライマリ IPv4 範囲では先頭 2 個（ネットワーク・デフォルトゲートウェイ）と末尾 2 個（Google 予約・ブロードキャスト）の計 4 個が予約される。無停止での拡張は可能だが縮小や範囲変更は不可。',
    analogy:
      '同じ会社（グローバル VPC）の東京支社（リージョン）に割り当てた内線番号ブロック。番号帯の最初 2 つと最後 2 つは交換機用に予約され、社員へは間の番号を配る。',
    examPoint:
      '本番環境では将来のオンプレミス接続や VPC ピアリングでの IP 重複を防ぐためカスタムモードが推奨される。また `10.10.1.0/24` を `/23` へ広げると手前側を含んだ `10.10.0.0/23` になるなど、CIDR 境界と隣接衝突に注意する。',
    relatedIds: ['vpc', 'cidr-ip-address', 'direct-vpc-egress'],
  },
  {
    id: 'vpc-routes',
    term: 'VPC ルートと最長プレフィックス一致',
    subtitle: 'Subnet Routes, Custom Static Routes & Longest Prefix Match',
    category: 'w05',
    lessons: ['w05-p1', 'w05-p2', 'w05-p3'],
    aliases: ['ルート', 'ルーティング', 'サブネットルート', '最長一致', 'default-internet-gateway'],
    summary:
      'パケットの宛先 IP を見て次の転送先（ネクストホップ）を決める経路表。サブネット作成時に自動生成される「サブネットルート」と、インターネット向けの既定ルート（`0.0.0.0/0 → default-internet-gateway`）、手動で作る「カスタム静的ルート」などがある。通常のサブネットルートはカスタムルートより優先され、既存サブネットの範囲と同じ、またはその内側に収まる静的ルートは作成できない。',
    analogy:
      '郵便局の仕分け表。「東京都全域は A 行き」「東京都港区は B 行き」の両方に当てはまる宛先なら、より詳しい住所（狭い範囲）の B 行きが優先される。',
    examPoint:
      '適用可能な同種のカスタム静的ルート同士は、優先度番号より先に「最長プレフィックス一致（より狭い範囲）」で選ばれ、同じプレフィックス長なら優先度番号が小さい方が優先される。また「ルートがあること」と「外部 IP なし VM が外へ出て戻れること」は別問題。',
    relatedIds: ['vpc-subnet-cidr', 'private-google-access', 'cloud-nat'],
  },
  {
    id: 'vpc-firewall',
    term: 'VPC ファイアウォール（暗黙ルール・優先度・ステートフル）',
    subtitle: 'Distributed Stateful VPC Firewall Rules',
    category: 'w05',
    lessons: ['w05-p0', 'w05-p2', 'w05-p4'],
    aliases: ['ファイアウォール', 'FW', '暗黙ルール', 'ステートフル', 'ネットワークタグ', 'ターゲットSA'],
    summary:
      'VPC レベルで定義し、各 VM のネットワークインターフェース（NIC）で分散評価されるステートフルなパケット制御。すべての VPC に優先度 `65535` の暗黙ルール（Ingress 全拒否・Egress 全許可、削除不可）があり、優先度番号が小さいルール（`0〜65534`）が先に適用される。同じ優先度では DENY が ALLOW より優先される。',
    analogy:
      'ビルの中央に 1 枚だけある壁ではなく、各部屋のドアごとに立つ入退室の門番。こちらから呼び入れた相手の返事や帰り道は顔パスで通すが、相手から新しく訪ねてくる場合は別件として門番がもう一度チェックする。',
    examPoint:
      '送信元タグ／ターゲットタグ／送信元 SA／ターゲット SA の 4 つを区別する（送信元タグ・送信元 SA は同一 VPC 内の Ingress のみ対応、タグと SA は同一ルール併用不可）。FW の SA 指定は VM に紐づく身元での識別であり、HTTP の Bearer トークン検証ではない。またカスタム VPC には `default-allow-internal` は自動作成されない。',
    relatedIds: ['dns-tcp-http-layer', 'iap-tcp-forwarding', 'direct-vpc-egress'],
  },
  {
    id: 'iap-tcp-forwarding',
    term: 'IAP TCP 転送（外部 IP なし VM への SSH）',
    subtitle: 'Identity-Aware Proxy TCP Forwarding (35.235.240.0/20)',
    category: 'w05',
    lessons: ['w05-p2'],
    aliases: ['IAP', '35.235.240.0/20', 'SSH', 'OS Login', 'iap.tunnelResourceAccessor'],
    summary:
      'VM に外部 IP や踏み台サーバーを付けずに、Google の Identity-Aware Proxy を経由して SSH（`tcp:22`）などの TCP 接続を安全にトンネルする仕組み。',
    analogy:
      '表通りの玄関（外部 IP）を完全に塞いだまま、Google の警備員が本人確認した人だけを通す専用の地下通路から管理室へ入る運用。',
    examPoint:
      '成功には ① 利用者が IAP トンネルを開く IAM（`roles/iap.tunnelResourceAccessor`）、② 送信元 `35.235.240.0/20` → `tcp:22` の Ingress FW、③ VM 側の `sshd` 待ち受け（`tcp:22`）、④ OS ログイン認証（OS Login 権限＋VM に SA が紐づく場合は操作者へ `actAs`、または SSH 鍵）、の 4 条件がすべて必要。',
    relatedIds: ['vpc-firewall', 'iam', 'dns-tcp-http-layer'],
  },
  {
    id: 'private-google-access',
    term: 'Private Google Access（PGA）',
    subtitle: 'Subnet-Level Private Access to Google APIs',
    category: 'w05',
    lessons: ['w05-p3', 'w05-p4'],
    aliases: ['PGA', 'Private Google Access', 'Google API'],
    summary:
      '外部 IP のない VM が、Google 内部ネットワークのまま Google API（Cloud Storage・BigQuery・Artifact Registry・`internal` 設定の Cloud Run 等）へ到達できるようにするサブネット単位の機能設定。独立したゲートウェイ装置ではない。',
    analogy:
      '外線（インターネット）に繋がらない内線だけの電話機からでも、Google の社内専用窓口（Storage や BigQuery 等）だけには直接つながるようにするフロア単位の切り替えスイッチ。',
    examPoint:
      '通常 `0.0.0.0/0 → default-internet-gateway` 等のルートを使うが、通信は Google 網内に留まる。さらにサブネット範囲に Public Cloud NAT を設定すると PGA は自動で有効化され、Google API 向け通信は NAT 変換されず PGA 経路を通る（もともと PGA OFF だったサブネットから NAT を削除する際は、事前にサブネットの PGA を明示的に ON にして確認する）。',
    relatedIds: ['cloud-nat', 'vpc-routes', 'cloud-run-ingress'],
  },
  {
    id: 'cloud-nat',
    term: 'Cloud NAT と Cloud Router',
    subtitle: 'Regional Outbound Public NAT & Control-Plane Cloud Router',
    category: 'w05',
    lessons: ['w05-p3', 'w05-p4'],
    aliases: ['Cloud NAT', 'Public NAT', 'NAT', 'Cloud Router', '静的外部IP', '送信専用'],
    summary:
      '外部 IP を持たない VM や `all-traffic` 設定の Cloud Run が、一般インターネット（外部 SaaS やパッケージ取得など）へ送信するためのリージョナルなマネージド NAT。送信元 IP とポートの変換表を持ち、応答パケットだけを元の VM へ戻す。Cloud Router は NAT 設定を管理するコントロールプレーンであり、パケット自体の中継装置ではない。',
    analogy:
      '複数社員の内線（プライベート IP）を会社の代表番号（パブリック IP）へ付け替えて社外へ発信する電話交換機。通話中の返答は元の内線へ戻るが、社外から代表番号へ新規にかけても特定の内線には直接繋がらない。',
    examPoint:
      '送信専用であり、外部からの新規接続（Webhook など）は受けられない。相手先が送信元 IP 許可リストを求める場合は静的外部 IP を手動割り当てする。適用サブネットでは実効上の PGA が自動有効になる（Google API 向けは NAT 非経由）ため、もともと PGA OFF の環境から NAT を削除する前はサブネットの PGA 設定を確認する。削除時は手動予約した静的外部 IP も別途解放しないと未使用課金が続く。',
    relatedIds: ['private-google-access', 'direct-vpc-egress', 'dns-tcp-http-layer'],
  },
  {
    id: 'cloud-run-ingress',
    term: 'Cloud Run の受信制御（Ingress）',
    subtitle: 'Cloud Run Ingress (all / internal / internal-and-cloud-load-balancing)',
    category: 'w05',
    lessons: ['w05-p0', 'w05-p4'],
    aliases: ['Ingress', 'ingress=internal', 'Google Frontend', '受信制御'],
    summary:
      'Cloud Run への HTTP リクエストをどの経路から受け入れるかを Google Frontend（入口プロキシ）で制限する設定。`all`（すべて許可）、`internal`（同一プロジェクトの VPC ネットワークや一部サービスからのみ許可）、`internal-and-cloud-load-balancing` の 3 段階がある。',
    analogy:
      'ビルの正面玄関で「一般来客も通す（all）」か「社内連絡通路からの来客だけ通す（internal）」かを決める受付ルール。通過した後に社員証（IAM）を確認する。',
    examPoint:
      'VPC ファイアウォールは Cloud Run の受信には適用されない。Ingress 拒否は条件によって 404 を返すことがあり、`internal` を通過しても認証が必要なサービスなら別途 IAM（`roles/run.invoker`）が必須。',
    relatedIds: ['direct-vpc-egress', 'run-invoker', 'private-google-access'],
  },
  {
    id: 'direct-vpc-egress',
    term: 'Cloud Run の Direct VPC Egress',
    subtitle: 'Direct VPC Egress (private-ranges-only vs all-traffic)',
    category: 'w05',
    lessons: ['w05-p0', 'w05-p1', 'w05-p4'],
    aliases: ['Direct VPC Egress', 'private-ranges-only', 'all-traffic', 'VPC Egress'],
    summary:
      'Cloud Run のコンテナから VPC 内のプライベートリソース（VM や内部 DB など）へ直接送信するための仕組み。VPC サブネット（最低 `/26`）から一時プライベート IP を借りて通信する。`private-ranges-only`（既定）ではプライベート宛先のみ VPC へ流し、`all-traffic` では一般公開 IP 宛ても含め全送信を VPC へ流す。',
    analogy:
      'お客さんを迎える正面受付とは別に、店の裏口から自社敷地（VPC）へ直接つながるスタッフ専用の通用口。社内の倉庫や検索部屋へ荷物を出しに行くときだけここから出て、敷地内用の仮の社員番号（一時 IP）を借りて歩く。',
    examPoint:
      '宛先 VM の Ingress FW で Cloud Run を許可するとき、送信元に指定できるのはサブネット CIDR のみ（Cloud Run のタグや SA は非対応）。また `all-traffic` で一般外部へ出るには、別途プロキシなどを置かない一般的な VPC 構成では Public Cloud NAT が必要。Egress 設定変更は同一イメージのまま新リビジョンを作り、削除後のサブネット削除は 1〜2 時間待つ場合がある。',
    relatedIds: ['cloud-run-ingress', 'cloud-nat', 'vpc-subnet-cidr', 'revision'],
  },
];

/**
 * Curated quick-lookup term IDs surfaced directly inside each lesson's Quiz & Deep-Dive tabs.
 */
export const LESSON_KEY_TERM_IDS: Record<LessonId, string[]> = {
  'w00-overview': ['iam', 'cloud-run', 'gke-gce', 'databases-overview', 'vpc', 'terraform', 'pca-paa'],
  'w01-p1': ['cloud-run', 'cloud-storage', 'object-viewer', 'principal', 'runtime-sa', 'run-invoker', 'act-as', 'basic-vs-predefined-roles', 'http-status'],
  'w01-p2': ['ci-cd', 'oidc-token', 'sa-json-key', 'adc', 'wif', 'metadata-server', 'id-vs-oauth-token', 'sts', 'impersonation'],
  'w01-p3': ['resource-hierarchy', 'allow-inheritance', 'secret-manager', 'iam-deny', 'least-privilege', 'runtime-sa'],
  'w01-p4': ['billing-budget', 'quotas', 'max-instances', 'sync-vs-async', 'pubsub'],
  'w02-p0': ['container', 'artifact-registry', 'tag-vs-digest', 'revision', 'concurrency', 'cold-start', 'traffic-split', 'cloud-run-service-vs-job'],
  'w02-p1': ['cloud-run-service-vs-job', 'cloud-scheduler', 'cpu-allocation', 'cloud-run', 'runtime-sa', 'sync-vs-async', 'exit-code', 'http-status', 'idempotency'],
  'w02-p2': ['revision', 'traffic-split', 'revision-tag', 'rollback', 'startup-probe', 'expand-and-contract', 'run-invoker', 'tag-vs-digest', 'http-status'],
  'w02-p3': ['concurrency', 'cold-start', 'min-instances', 'scale-to-zero', 'cpu-allocation', 'max-instances', 'quotas', 'startup-probe', 'http-status'],
  'w02-p4': ['artifact-registry', 'tag-vs-digest', 'cloud-build', 'cloud-run-service-agent', 'cleanup-policy', 'container', 'runtime-sa', 'ci-cd'],
  'w03-p0': ['object-versioning', 'firestore-document-model', 'snapshot-pointer-swap', 'cloud-tasks', 'idempotency', 'at-least-once', 'cloud-scheduler', 'backoff-retry'],
  'w03-p1': ['object-versioning', 'soft-delete-vs-versioning', 'object-lifecycle', 'snapshot-pointer-swap', 'cloud-storage', 'rollback'],
  'w03-p2': ['firestore-document-model', 'snapshot-pointer-swap', 'atomic-transaction', 'firestore-ttl', 'lease-intent-receipt', 'cloud-storage'],
  'w03-p3': ['cloud-tasks', 'tasks-vs-pubsub', 'at-least-once', 'idempotency', 'task-dedup-vs-idempotency', 'lease-intent-receipt', 'backoff-retry', 'http-status'],
  'w03-p4': ['cloud-scheduler', 'scheduler-vs-tasks', 'scheduler-timezone-token', 'id-vs-oauth-token', 'at-least-once', 'cloud-run-service-vs-job', 'act-as', 'run-invoker'],
  'w04-p0': ['service-agent-vs-user-sa', 'http-header-proxy', 'adc', 'id-vs-oauth-token', 'act-as', 'cloud-build-yaml-sa', 'structured-logging', 'cloud-monitoring'],
  'w04-p1': ['exit-code', 'cloud-build-yaml-sa', 'cloud-build', 'service-agent-vs-user-sa', 'tag-vs-digest', 'artifact-registry', 'act-as'],
  'w04-p2': ['stdout-stderr', 'http-header-proxy', 'structured-logging', 'request-vs-container-log', 'cloud-audit-logs', 'log-router-sink', 'worm-siem'],
  'w04-p3': ['percentile-cardinality', 'cloud-monitoring', 'log-based-metrics', 'alert-uptime-slo', 'structured-logging'],
  'w04-p4': ['release-triage-verification', 'stdout-stderr', 'http-header-proxy', 'request-vs-container-log', 'rollback', 'revision-tag', 'cloud-monitoring'],
  'w05-p0': ['dns-tcp-http-layer', 'cidr-ip-address', 'vpc', 'cloud-run-ingress', 'direct-vpc-egress', 'vpc-firewall', 'http-status'],
  'w05-p1': ['vpc', 'vpc-subnet-cidr', 'cidr-ip-address', 'vpc-routes', 'direct-vpc-egress'],
  'w05-p2': ['vpc-routes', 'vpc-firewall', 'iap-tcp-forwarding', 'dns-tcp-http-layer', 'cidr-ip-address'],
  'w05-p3': ['private-google-access', 'cloud-nat', 'vpc-routes', 'dns-tcp-http-layer', 'cloud-storage'],
  'w05-p4': ['cloud-run-ingress', 'direct-vpc-egress', 'cloud-nat', 'private-google-access', 'vpc-firewall', 'vpc-subnet-cidr', 'revision', 'tag-vs-digest'],
};

export function getGlossaryTermById(id: string): GlossaryTerm | undefined {
  return GLOSSARY_TERMS.find((t) => t.id === id);
}

export function getGlossaryTermsForLesson(lessonId: LessonId): GlossaryTerm[] {
  const keyIds = LESSON_KEY_TERM_IDS[lessonId] ?? [];
  const prioritized = keyIds
    .map((id) => getGlossaryTermById(id))
    .filter((t): t is GlossaryTerm => Boolean(t));
  const seen = new Set(prioritized.map((t) => t.id));
  const rest = GLOSSARY_TERMS.filter((t) => t.lessons.includes(lessonId) && !seen.has(t.id));
  return [...prioritized, ...rest];
}
