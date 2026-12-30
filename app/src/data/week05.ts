import type { FillInBlankItem, LabGuideData, LessonData } from '../types';

const WEEK05_LAB_FILL_ITEMS: FillInBlankItem[] = [
  {
    id: 'w5-lab-1',
    category: 'CIDR と予約 IP',
    prompt:
      'GCP の VPC サブネットにおけるプライマリ IPv4 範囲では、どのサイズ（`/24` や `/26` など）でも常に【　　】が予約され、VM などには割り当てられない。',
    choices: [
      '先頭 2 個（ネットワーク・デフォルトゲートウェイ）と末尾 2 個（Google 予約・ブロードキャスト）の計 4 個',
      '先頭 1 個（`.0`）と末尾 1 個（`.255`）の計 2 個',
      '先頭 4 個（`.0〜.3`）と末尾 1 個（`.255`）の計 5 個',
    ],
    answerIndex: 0,
    explanation:
      'GCP サブネットのプライマリ IPv4 範囲では、先頭 2 個と末尾 2 個の計 4 個が予約されます（例：`10.10.1.192/26` なら `.192` `.193` `.254` `.255` が予約され、利用可能は `.194〜.253` の 60 個）。なお、セカンダリ範囲にはこの 4 個の予約はありません。',
  },
  {
    id: 'w5-lab-2',
    category: 'ルート選択',
    prompt:
      '既存サブネットと重複しない社内ネットワーク宛てに、適用可能な同種のカスタム静的ルートが 2 本（`192.168.0.0/16` 優先度 100 と `192.168.10.0/24` 優先度 500）あるとき、`192.168.10.25` 宛てに選ばれるのは【　　】である。',
    choices: [
      '優先度番号が小さい `192.168.0.0/16`（優先度 100）',
      'より狭い範囲に一致する `192.168.10.0/24`（最長プレフィックス一致）',
      '両方に均等に負荷分散される（ECMP）',
    ],
    answerIndex: 1,
    explanation:
      '適用可能な同種ルート同士では、優先度番号より先に「最長プレフィックス一致（より狭い宛先範囲）」が優先されます。優先度番号で比較するのはプレフィックス長が同じときだけです。',
  },
  {
    id: 'w5-lab-3',
    category: 'ファイアウォール',
    prompt:
      '同じ通信に適用される VPC ファイアウォールルールで、優先度 `1000` の ALLOW と優先度 `1000` の DENY が同時に一致したときの結果は【　　】である。',
    choices: [
      'より具体的な条件（タグ指定など）の ALLOW が優先される',
      '同じ優先度では DENY が ALLOW より優先され、通信は遮断される',
      '後から作成したルールが優先される',
    ],
    answerIndex: 1,
    explanation:
      '同じ通信に適用される VPC ファイアウォールルール同士では、番号が小さい方が優先され、同じ優先度なら必ず DENY が ALLOW より優先されます。暗黙ルールと同じ `65535` で Ingress ALLOW を作っても、暗黙の DENY を上書きできません。',
  },
  {
    id: 'w5-lab-4',
    category: 'PGA と Cloud NAT',
    prompt:
      '外部 IP なし VM が置かれたサブネット範囲に Public Cloud NAT を適用すると、その範囲の Private Google Access（PGA）は【　　】。',
    choices: [
      '自動で有効になり、対象の Google API 向け通信は NAT 変換されず Google 内部網（PGA 経路）を通る',
      '自動で無効になり、GCS を含む全通信が Cloud NAT の外部 IP へ変換される',
      '自動で変化せず、GCS へ行くにも別途 NAT のポート設定が必須になる',
    ],
    answerIndex: 0,
    explanation:
      'Public Cloud NAT をサブネット範囲へ適用すると、その範囲の PGA は自動的に有効化（手動無効化不可）され、Google API 向けの通信は NAT によるアドレス変換を受けず、Google の内部ネットワークを通って到達します。',
  },
  {
    id: 'w5-lab-5',
    category: 'Direct VPC Egress × FW',
    prompt:
      'Cloud Run（Direct VPC Egress）から VPC 内の検索 VM（`tcp:8080`）への通信を、検索 VM 側の Ingress ファイアウォールで許可するとき、送信元フィルタとして指定できるのは【　　】である。',
    choices: [
      'Cloud Run に付けたネットワークタグ',
      'Cloud Run の実行時サービスアカウント（送信元 SA）',
      'Cloud Run が Direct VPC Egress で使用するサブネットの IP 範囲（CIDR）',
    ],
    answerIndex: 2,
    explanation:
      '現行仕様では、宛先 VM の Ingress ファイアウォールで Cloud Run のネットワークタグやサービス ID を送信元に指定できません。許可には Cloud Run 用サブネットの CIDR を使うため、意図しない通信まで許可しないよう専用サブネットを分ける設計が有効です。',
  },
  {
    id: 'w5-lab-6',
    category: 'リビジョン境界',
    prompt:
      'Direct VPC Egress を使う Cloud Run サービスに対して、① `vpc-egress` を `all-traffic` へ変更する、② VPC 側へ Cloud NAT を追加する、の 2 つの操作を行ったとき、Cloud Run の新リビジョンが作られるのは【　　】である。',
    choices: [
      '①・② の両方で新リビジョンが作られ、コンテナイメージの再ビルドも必要',
      '① のみ新リビジョンが作られ（コンテナイメージ `@sha256` は同一のまま）、② では新リビジョンは作られない',
      '①・② ともネットワーク設定なので新リビジョンは作られない',
    ],
    answerIndex: 1,
    explanation:
      'Cloud Run サービス自体の実行設定（`vpc-egress` や接続サブネットなど）を変更すると、同じ `@sha256` イメージのまま新リビジョンが作成されます。一方、VPC 側の FW・Cloud NAT・PGA の変更はネットワーク側の設定変更であるため、Cloud Run の新しいリビジョンは作られません。',
  },
];

const WEEK05_LAB_GUIDE: LabGuideData = {
  title: '第5週 統合実測ラボ：外部 IP なし VM と Direct VPC Egress の 8 段階検証',
  sandboxSummary:
    '※ 第 5 週 Part 0〜4 を一通り学んだあと、まとめて 1 回実施する統合ラボです（各 Part の途中では事前予測メモだけでも進められます）。\nWeek 1〜4 の `manual-api` を壊さないよう、専用のカスタム VPC（`w5-vpc`）・サブネット（`10.50.1.0/26`）・外部 IP なしの Debian VM（`w5-search-vm`）・最小構成の Python 製 Cloud Run サービス（`w5-probe-api`）を一時的に作成し、条件を 1 つずつ変えて挙動を実測します。既存の `week01-manual-api` は削除対象外です。\n※ 本番設計（図解）では検索 VM 用 `10.50.1.0/26` と Cloud Run 専用 `10.50.2.0/26` を分離しますが、このラボでは手順と後片付けを簡単にするため `10.50.1.0/26` を共用します（そのため、専用サブネットを分けたときの他サービス遮断は本ラボの実測対象外です）。',
  predictions: [
    {
      id: 'p0-diag',
      question:
        '【ステップ 0：既有知識チェック】今の理解で次の 3 点を 1 行ずつ書き出してください。\n① ブラウザや `curl` に `https://example.com/ok` を渡してから応答が返るまでに裏側で進む段階\n② 同じ IP の 22 番ポートには繋がるのに、8080 番ポートには繋がらない原因の候補\n③ HTTP 403 が返った時点で「少なくとも成功していると言える通信の段階」',
      placeholder: '今の理解で ①〜③ をそれぞれ 1 行ずつメモ（曖昧な箇所は「？」のままで可）',
    },
    {
      id: 'p1-pga',
      question:
        '【事前予測 1】外部 IP なし・PGA OFF・Cloud NAT なしの VM から、① Google API（GCS への HTTP アクセス）と ② 一般の外部 HTTPS サイトへ `curl` したとき、それぞれどうなるか。次に PGA だけを ON にすると何が変わるか。',
      placeholder: '①・② の初期結果と、PGA ON 後の変化を予想してメモ（理由も一言）',
    },
    {
      id: 'p2-all-traffic',
      question:
        '【事前予測 2】Direct VPC Egress を付けた Cloud Run（`vpc-egress=all-traffic`）で Cloud NAT をまだ作っていないとき、① VPC 内検索 VM（`10.50.1.x:8080`）と ② 一般の外部 HTTPS サイトへの通信はそれぞれ成功するか失敗するか。',
      placeholder: '①・② それぞれの成否と、そう予測した理由を一言でメモ',
    },
    {
      id: 'p3-nat-rev',
      question:
        '【事前予測 3】その状態から VPC 側に静的外部 IP 付き Public Cloud NAT を追加したとき、① Cloud Run のリビジョン番号は増えるか、② 既存の VM から GCS への通信は NAT の静的外部 IP に変換されるか。',
      placeholder: '① リビジョンの変化有無と ② GCS 通信の経路を予測してメモ',
    },
  ],
  handDrawTheme:
    '【1 枚 1 テーマ手書き】「外部 IP なし VM ＋ Direct VPC Egress 付き Cloud Run の 3 本の通信」を紙に 1 枚で描いてください（要素数の上限は設けず、抜けると通信が成立しない部品を省略せずに描きます）。',
  handDrawChecklist: [
    '利用者 → Google Frontend（Ingress・IAM）→ Cloud Run を「接続①」、Cloud Run → 検索 VM を「接続②」、Cloud Run → 外部 SaaS を「接続③」として別の接続で描いたか',
    'Cloud Run を VPC 枠の外に置き、Direct VPC Egress を通じてサブネット（`/26`）へ接続する非対称な構造になっているか',
    '宛先 VM の NIC（ネットワークの入口）に Ingress FW（送信元はサブネット CIDR）を描き、Cloud Run の受信側に VPC FW を描いていないか',
    'Cloud Router を「パケットの中継装置」ではなく点線の設定管理（コントロールプレーン）として描き、NAT の IP:ポート変換と PGA（サブネット設定）を区別したか',
  ],
  fillInBlanksTitle: '穴埋めチェック（実機前に 6 つの境界を確認）',
  fillInBlanks: WEEK05_LAB_FILL_ITEMS,
  commandScopeLegend:
    '【実行前提と安全ガード】\n① プロジェクト明示と衝突防止：全コマンドに `--project="$PROJECT_ID"` を付け、既存 `w5-*` リソースが 0 件であることを確認してから作成します（東京リージョンの `e2-micro` は無料枠の対象外として見積もります）。簡略化のため VM と Cloud Run を 1 つの `/26` サブネットへ同居させます（本番では専用サブネットの分離を推奨します）。\n② 必要な前提権限：操作者に Cloud Run の配備・呼び出し（`roles/run.invoker` 相当）、対象 SA への `iam.serviceAccountUser`（`actAs`）、Compute・VPC の管理、IAP トンネル（`roles/iap.tunnelResourceAccessor`）、OS Login または SSH の権限があり、ビルド SA にも `roles/run.builder` などがあること。\n③ パッケージの追加導入なし：外部 IP・NAT なしの VM では `apt install` が通らないため、Debian 12 同梱の `curl` と `python3` のみを使います。\n④ 貼り付け時の事故防止：SSH へ `</dev/null`、`deploy` へ `--quiet` を付け、`curl` は終了コード（`rc`）と HTTP ステータス（`http_code`）を分けて記録します。',
  minimalCommands: [
    {
      title: 'Step 1：VPC・サブネット・IAP FW・外部 IP なし VM を作成（PGA OFF）',
      scopeNote: '【ローカル端末】先に API を有効化して衝突確認を行い、既存 w5-* がゼロであることを確認してから作成する',
      purpose:
        'カスタム VPC `w5-vpc` と `/26` サブネット（PGA OFF）、IAP からの管理 SSH（`tcp:22`）許可ルール、外部 IP なしの標準 Debian 12 VM（`w5-search-vm`）を作成する。作成直後に IAP SSH でログインし、PGA OFF・NAT なしの初期状態（GCS・一般外部 `example.com` とも失敗）を観測する。',
      command: `export PROJECT_ID=$(gcloud config get-value project)
export REGION=asia-northeast1
export ZONE=asia-northeast1-a
export VPC=w5-vpc
export SUBNET=w5-subnet-tokyo

echo "Target project: $PROJECT_ID"
if [ -z "$PROJECT_ID" ]; then
  echo "ABORT: PROJECT_ID is empty (run: gcloud config set project <YOUR_PROJECT_ID>)"
else
  gcloud services enable --project="$PROJECT_ID" \\
    compute.googleapis.com iap.googleapis.com run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com

  # 【衝突ガード】同名 w5-* リソースが 1 件でもあれば作成せず停止する（誤削除防止）
  EXISTING=$(
    gcloud compute networks list --project="$PROJECT_ID" --filter="name='$VPC'" --format='value(name)'
    gcloud compute networks subnets list --project="$PROJECT_ID" --filter="name~'^w5-'" --format='value(name)'
    gcloud compute instances list --project="$PROJECT_ID" --filter="name~'^w5-'" --format='value(name)'
    gcloud compute disks list --project="$PROJECT_ID" --filter="name~'^w5-'" --format='value(name)'
    gcloud compute firewall-rules list --project="$PROJECT_ID" --filter="name~'^w5-'" --format='value(name)'
    gcloud compute routers list --project="$PROJECT_ID" --filter="name~'^w5-'" --format='value(name)'
    gcloud compute addresses list --project="$PROJECT_ID" --filter="name~'^w5-'" --format='value(name)'
    gcloud run services list --project="$PROJECT_ID" --region="$REGION" --filter="metadata.name~'^w5-'" --format='value(metadata.name)'
  )
  if [ -n "$EXISTING" ]; then
    echo "ABORT: existing w5-* resources found:"
    echo "$EXISTING"
  else
    gcloud compute networks create "$VPC" --project="$PROJECT_ID" --subnet-mode=custom
    gcloud compute networks subnets create "$SUBNET" --project="$PROJECT_ID" \\
      --network="$VPC" --region="$REGION" \\
      --range=10.50.1.0/26 --no-enable-private-ip-google-access

    # 管理用 SSH（22 番）は IAP 範囲のみ許可。検証で 22 番は絶対に DENY しない
    gcloud compute firewall-rules create w5-allow-iap-ssh --project="$PROJECT_ID" \\
      --network="$VPC" --direction=INGRESS --action=ALLOW --priority=1000 \\
      --source-ranges=35.235.240.0/20 --rules=tcp:22 --target-tags=w5-vm

    # 外部 IP なし VM（Debian 12 標準イメージに curl / python3 同梱）
    # ※ 本ラボは最小構成のため既定の Compute SA を利用（本番では最小権限の専用 SA を --service-account で指定。既定 SA 無効環境でも同様に指定）
    gcloud compute instances create w5-search-vm --project="$PROJECT_ID" \\
      --zone="$ZONE" --machine-type=e2-micro --subnet="$SUBNET" \\
      --image-family=debian-12 --image-project=debian-cloud \\
      --no-address --tags=w5-vm,w5-search \\
      --scopes=https://www.googleapis.com/auth/cloud-platform

    # VM 起動と sshd 待ち受けを少し待ってから IAP SSH（初回鍵生成がある場合はここで単独実行）
    sleep 15
    gcloud compute ssh w5-search-vm --project="$PROJECT_ID" --zone="$ZONE" --tunnel-through-iap --command='
      command -v curl python3
      code=$(curl -sS --connect-timeout 5 -m 8 -o /dev/null -w "%{http_code}" https://storage.googleapis.com); rc=$?
      echo "PGA=OFF GCS: rc=$rc http=$code"
      code=$(curl -sS --connect-timeout 5 -m 8 -o /dev/null -w "%{http_code}" https://example.com); rc=$?
      echo "PGA=OFF PUBLIC: rc=$rc http=$code"
    ' </dev/null
  fi
fi`,
      observe:
        '確認ポイント：外部 IP がなく PGA OFF・NAT なしの VM では、デフォルトルート `0.0.0.0/0` があっても GCS・一般外部（`example.com`）とも `rc=28`（接続タイムアウト）で届かないことを実測する（VM 起動直後で SSH が一度失敗した場合は 10 秒待って SSH 部分のみ再実行。初めて `gcloud compute ssh` を使う端末で初回鍵生成プロンプトが出る場合は、末尾の `</dev/null` を外して SSH 行だけ単独実行する）。',
    },
    {
      title: 'Step 2：サブネットの PGA だけを ON にして GCS と外部の差を実測',
      scopeNote: '【ローカル端末】変更するのはサブネットの PGA フラグのみ（NAT なしのまま）',
      purpose:
        'Public Cloud NAT を追加せず、サブネットの Private Google Access（PGA）だけを ON にしたときに「Google API（GCS）だけが到達可能になり、一般外部はタイムアウトのまま」であることを確かめる。',
      command: `gcloud compute networks subnets update "$SUBNET" --project="$PROJECT_ID" \\
  --region="$REGION" --enable-private-ip-google-access
sleep 5

gcloud compute ssh w5-search-vm --project="$PROJECT_ID" --zone="$ZONE" --tunnel-through-iap --command='
  code=$(curl -sS --connect-timeout 5 -m 8 -o /dev/null -w "%{http_code}" https://storage.googleapis.com); rc=$?
  echo "PGA=ON GCS: rc=$rc http=$code"
  code=$(curl -sS --connect-timeout 5 -m 8 -o /dev/null -w "%{http_code}" https://example.com); rc=$?
  echo "PGA=ON PUBLIC: rc=$rc http=$code"
' </dev/null`,
      observe:
        '確認ポイント：GCS 側は TCP・TLS の接続に成功して HTTP 応答（バケット名を指定しないルート URL へのアクセスのため 400 などが返るが、Part 0 の原則どおり HTTP 応答が返った時点で DNS・TCP・TLS までは成功済み）が返り `rc=0` になる一方、一般外部（`example.com`）は `rc=28` のまま。NAT なしで Google API に届くことを実測で確認する。',
    },
    {
      title: 'Step 3：VM で 8080 番の待ち受けを起動し、検証用 Cloud Run を配備（ingress=all）',
      scopeNote: '【ローカル端末＋VM】認証必須で、決められた検証先だけを呼ぶ専用アプリを配備し、基準となる疎通を確認',
      purpose:
        '検索 VM 上で専用ディレクトリ（`/tmp/w5-www`）を配信する `0.0.0.0:8080` の HTTP サーバーを起動し、`stdout` に明示ログを出す最小構成の Python 製 Cloud Run サービス（`/ok`, `/probe-vm`, `/probe-public`, `/probe-ip`）を作成する。`ingress=all` の状態でローカル端末と VM の両方から `/ok` が `200` になることを確認し、あわせて FW 未設定の `/probe-vm`（失敗）と既定経路の `/probe-public`（成功）を実測する。',
      command: `# 1) 検索 VM で専用ディレクトリを用意し 0.0.0.0:8080 でバックグラウンド待ち受け（ホーム公開を避ける）
export VM_IP=$(gcloud compute instances describe w5-search-vm --project="$PROJECT_ID" --zone="$ZONE" --format='value(networkInterfaces[0].networkIP)')
gcloud compute ssh w5-search-vm --project="$PROJECT_ID" --zone="$ZONE" --tunnel-through-iap --command='
  mkdir -p /tmp/w5-www && printf "search-vm-ok\\n" > /tmp/w5-www/index.html
  nohup python3 -m http.server 8080 --bind 0.0.0.0 --directory /tmp/w5-www >/tmp/http8080.log 2>&1 </dev/null &
  sleep 1 && ss -tlnp | grep 8080 || true
' </dev/null

# 2) 一時作業ディレクトリ（mktemp -d）に決められた検証先だけを呼ぶ最小構成の Python 製 Cloud Run アプリを用意
export WORKDIR=$(mktemp -d)
cd "$WORKDIR"
cat <<'EOF' > main.py
import os, urllib.request
from urllib.parse import urlsplit
from http.server import BaseHTTPRequestHandler, HTTPServer

VM_URL = f"http://{os.environ.get('VM_IP', '127.0.0.1')}:8080/"
TARGETS = {
    "/probe-vm": VM_URL,
    "/probe-public": "https://example.com/",
    "/probe-ip": "https://ifconfig.me/ip",
}

class H(BaseHTTPRequestHandler):
    def do_GET(self):
        # BaseHTTPRequestHandler の既定ログは stderr のため、stdout 検証用にクエリ付きで明示出力する
        print(f"app-stdout path={self.path}", flush=True)
        path = urlsplit(self.path).path
        if path == "/ok":
            self.send_response(200); self.end_headers(); self.wfile.write(b"ok\\n"); return
        url = TARGETS.get(path)
        if not url:
            self.send_response(404); self.end_headers(); return
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "curl/8.0"})
            with urllib.request.urlopen(req, timeout=6) as r:
                body = r.read(120)
                self.send_response(200); self.end_headers()
                self.wfile.write(f"ok status={r.status} body={body.decode('utf-8','ignore').strip()}\\n".encode())
        except Exception as e:
            print(f"app-stdout err={type(e).__name__}: {e}", flush=True)
            self.send_response(502); self.end_headers()
            self.wfile.write(f"fail err={type(e).__name__}: {e}\\n".encode())

HTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8080"))), H).serve_forever()
EOF
cat <<'EOF' > Dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY main.py .
CMD ["python3", "main.py"]
EOF

# 3) Direct VPC Egress（private-ranges-only）+ ingress=all で配備（--quiet で対話プロンプト回避）
# ※ 既定 Compute SA が無効な環境では --service-account=<専用SA> を明示する
gcloud run deploy w5-probe-api --project="$PROJECT_ID" --quiet \\
  --source=. --region="$REGION" --no-allow-unauthenticated \\
  --ingress=all --network="$VPC" --subnet="$SUBNET" \\
  --vpc-egress=private-ranges-only --set-env-vars="VM_IP=$VM_IP"

export RUN_URL=$(gcloud run services describe w5-probe-api --project="$PROJECT_ID" --region="$REGION" --format='value(status.url)')
export VM_SA=$(gcloud compute instances describe w5-search-vm --project="$PROJECT_ID" --zone="$ZONE" --format='value(serviceAccounts[0].email)')
gcloud run services add-iam-policy-binding w5-probe-api --project="$PROJECT_ID" --region="$REGION" \\
  --member="serviceAccount:$VM_SA" --role="roles/run.invoker"
sleep 5

# 4) ingress=all の基準確認：ローカル端末と VM の両方から /ok が 200 になることを確認
export ID_TOKEN=$(gcloud auth print-identity-token)
curl -sS -w " local_ok_http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/ok"
gcloud compute ssh w5-search-vm --project="$PROJECT_ID" --zone="$ZONE" --tunnel-through-iap --command="
  TOKEN=\\$(curl -sS -H 'Metadata-Flavor: Google' 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=$RUN_URL')
  curl -sS -w ' vm_ok_http=%{http_code}\\n' -H \\\"Authorization: Bearer \\$TOKEN\\\" '$RUN_URL/ok'
" </dev/null

# 5) FW 未設定時の /probe-vm（失敗）と private-ranges-only の /probe-public（成功）を観測
curl -sS -w " probe_vm_http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/probe-vm"
curl -sS -w " probe_public_http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/probe-public"`,
      observe:
        '確認ポイント：`ingress=all` ではローカル・VM とも `/ok` が `200` になる。`/probe-vm` は検索 VM の `tcp:8080` Ingress FW がまだないためタイムアウト（`502`）、`/probe-public` は Google の既定経路で `200` になる。なお Direct VPC Egress の初回起動直後は接続確立に **1 分以上かかる場合がある** ため、1 回の失敗だけで断定せず 15〜20 秒おきに 2〜3 回再試行して結果が落ち着くのを確認する。',
    },
    {
      title: 'Step 4：ingress=internal へ切り替え、入口での拒否と stdout ログの差を確認',
      scopeNote: '【ローカル端末＋VM】両方とも有効な ID トークンを持つ状態で Ingress の差と stdout ログ差を確認',
      purpose:
        'Cloud Run の受信制御を `ingress=internal` へ切り替え、① 外部のローカル端末からは正しいトークンを付けても入口（Google Frontend）で拒否され、コンテナの `stdout`（`app-stdout`）に記録されないこと、② 同一プロジェクトの VPC 内 VM（PGA ON）からは ID トークン付きで `200 ok` と `app-stdout path=/ok?from=vm-internal` が記録されることを比べる。',
      command: `# 1) ingress=internal に変更し、反映を少し待つ
gcloud run services update w5-probe-api --project="$PROJECT_ID" --region="$REGION" --ingress=internal
sleep 5

# 2) 外部（ローカル端末）からトークン付きで呼ぶ → 入口で拒否（404 等）
curl -sS -o /dev/null -w "LOCAL(internal) http=%{http_code}\\n" \\
  -H "Authorization: Bearer $(gcloud auth print-identity-token)" "$RUN_URL/ok?from=local-internal"

# 3) 同一 VPC 内 VM（PGA ON）からメタデータサーバーの ID トークンで呼ぶ → 200 ok
gcloud compute ssh w5-search-vm --project="$PROJECT_ID" --zone="$ZONE" --tunnel-through-iap --command="
  TOKEN=\\$(curl -sS -H 'Metadata-Flavor: Google' 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=$RUN_URL')
  curl -sS -w ' vm_internal_http=%{http_code}\\n' -H \\\"Authorization: Bearer \\$TOKEN\\\" '$RUN_URL/ok?from=vm-internal'
" </dev/null

# 4) Cloud Logging でコンテナ stdout（app-stdout）の有無を確認（requests も参考観測）
sleep 10
gcloud logging read --project="$PROJECT_ID" --limit=10 \\
  'resource.type="cloud_run_revision" AND resource.labels.service_name="w5-probe-api" AND (logName:"run.googleapis.com%2Fstdout" OR logName:"run.googleapis.com%2Frequests")' \\
  --format='table(timestamp,logName.basename(),httpRequest.status,httpRequest.requestUrl,textPayload)'

# 5) 【必須】Step 5〜7 をローカル端末から検証するため ingress=all に戻す
gcloud run services update w5-probe-api --project="$PROJECT_ID" --region="$REGION" --ingress=all
sleep 5`,
      observe:
        '確認ポイント：ローカル端末からの `?from=local-internal` は入口（Google Frontend）で拒否されるため `stdout`（`app-stdout`）に現れず、VM からの `?from=vm-internal` だけが `200` と `stdout` の両方に記録される（Ingress の切り替え直後は反映に数秒かかることがあるため、200 が返った場合は 5 秒待って再実行する）。最後の `--ingress=all` 復帰は Step 5〜7 の前提のため必ず実行する。',
    },
    {
      title: 'Step 5：VM の Ingress FW（CIDR 許可 → 同順位で DENY 優先 → 1200）とリビジョン不変を実測',
      scopeNote: '【ローカル端末】22 番ポートは触らず 8080 番だけで FW の優先度と同順位時の挙動を検証',
      purpose:
        'Direct VPC Egress からの通信を検索 VM の Ingress FW（送信元はサブネット CIDR `10.50.1.0/26`）で許可し、同じ優先度 `1000` の DENY 追加や優先度 `1200` への変更で結果がどう変わるかと、一連の VPC 側変更で Cloud Run のリビジョンが変わらないことを実測する。',
      command: `export ID_TOKEN=$(gcloud auth print-identity-token)
export REV_BEFORE_FW=$(gcloud run services describe w5-probe-api --project="$PROJECT_ID" --region="$REGION" --format='value(status.latestReadyRevisionName)')
echo "Revision before FW changes: $REV_BEFORE_FW"

# 1) サブネット CIDR を送信元にした 8080 ALLOW（優先度 1000）を作成 → /probe-vm 成功
gcloud compute firewall-rules create w5-allow-8080-from-subnet --project="$PROJECT_ID" \\
  --network="$VPC" --direction=INGRESS --action=ALLOW --priority=1000 \\
  --source-ranges=10.50.1.0/26 --rules=tcp:8080 --target-tags=w5-search
sleep 5
curl -sS -w " http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/probe-vm"

# 2) 同じ優先度 1000 の DENY を追加 → DENY が優先され /probe-vm がタイムアウト失敗
gcloud compute firewall-rules create w5-deny-8080 --project="$PROJECT_ID" \\
  --network="$VPC" --direction=INGRESS --action=DENY --priority=1000 \\
  --source-ranges=10.50.1.0/26 --rules=tcp:8080 --target-tags=w5-search
sleep 5
curl -sS -w " http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/probe-vm"

# 3) DENY の優先度を 1200 へ下げる → 1000 の ALLOW が再び優先され成功
gcloud compute firewall-rules update w5-deny-8080 --project="$PROJECT_ID" --priority=1200
sleep 5
curl -sS -w " http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/probe-vm"

export REV_AFTER_FW=$(gcloud run services describe w5-probe-api --project="$PROJECT_ID" --region="$REGION" --format='value(status.latestReadyRevisionName)')
echo "Revision after FW changes:  $REV_AFTER_FW"`,
      observe:
        '確認ポイント：`$REV_BEFORE_FW` と `$REV_AFTER_FW` が完全一致すること、同じ優先度 `1000` では DENY が優先されること、優先度 `1200` に下げると回復することを確認する（FW 反映直後は数秒の伝播遅延や Direct VPC 接続確立待ちがあるため、必要に応じ数秒おいて再試行する）。※ 本ラボは簡略化のため VM と Cloud Run を同一サブネットへ同居させているため、同サブネット内の他 VM からの 8080 番も通り得る。本番で Cloud Run 専用サブネットを分離する理由と結び付けて押さえる。',
    },
    {
      title: 'Step 6：vpc-egress=all-traffic（NAT なし）で新リビジョンと外部遮断を実測',
      scopeNote: '【ローカル端末】NAT を作る前に必ずこの状態を観測する',
      purpose:
        'Cloud Run の `vpc-egress` を `all-traffic` に切り替えると、① コンテナイメージの `@sha256` ダイジェストは同一のまま新リビジョンが作られること、② 検索 VM 向け `/probe-vm` は維持されつつ、一般外部向け `/probe-public` が NAT 不在のため失敗することを実測する。',
      command: `export REV_BEFORE=$(gcloud run services describe w5-probe-api --project="$PROJECT_ID" --region="$REGION" --format='value(status.latestReadyRevisionName)')
export DIGEST_BEFORE=$(gcloud run revisions describe "$REV_BEFORE" --project="$PROJECT_ID" --region="$REGION" --format='value(status.imageDigest)')

gcloud run services update w5-probe-api --project="$PROJECT_ID" --region="$REGION" --vpc-egress=all-traffic

export REV_AFTER=$(gcloud run services describe w5-probe-api --project="$PROJECT_ID" --region="$REGION" --format='value(status.latestReadyRevisionName)')
export DIGEST_AFTER=$(gcloud run revisions describe "$REV_AFTER" --project="$PROJECT_ID" --region="$REGION" --format='value(status.imageDigest)')
echo "Before: $REV_BEFORE ($DIGEST_BEFORE)"
echo "After:  $REV_AFTER ($DIGEST_AFTER)"

# 初回確立に 1 分以上かかる場合があるため、/probe-vm が通ることを確認してから /probe-public を観測
export ID_TOKEN=$(gcloud auth print-identity-token)
curl -sS -w " http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/probe-vm"
curl -sS -w " http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/probe-public"`,
      observe:
        '確認ポイント：`$DIGEST_BEFORE` と `$DIGEST_AFTER`（`@sha256:...`）が同一のままリビジョン名だけが増え、`/probe-vm` は成功のまま `/probe-public` だけがタイムアウトで失敗する（新リビジョン起動直後の接続確立には 1 分以上かかることがあるため、`/probe-vm` が一度失敗しても 15〜20 秒おいて再試行する）。',
    },
    {
      title: 'Step 7：静的外部 IP 付き Public NAT を追加し、疎通回復・GCS 非変換・リビジョン不変を確認',
      scopeNote: '【ローカル端末＋VM】Cloud Router・手動予約の静的外部 IP・ログ有効の Public NAT を作成して実測',
      purpose:
        'VPC 側に静的外部 IP 付き Public Cloud NAT（ログ有効）を追加し、① `/probe-public` が回復して `/probe-ip` が静的外部 IP に一致すること、② VM からの一般外部送信は NAT ログに出るが GCS 向け通信は NAT 変換されず NAT ログに出ないこと、③ Cloud Run のリビジョン番号が変わらないこと、を確認する。',
      command: `gcloud compute addresses create w5-nat-ip --project="$PROJECT_ID" --region="$REGION"
export NAT_IP=$(gcloud compute addresses describe w5-nat-ip --project="$PROJECT_ID" --region="$REGION" --format='value(address)')
echo "Reserved static IP: $NAT_IP"

gcloud compute routers create w5-router --project="$PROJECT_ID" --network="$VPC" --region="$REGION"
gcloud compute routers nats create w5-nat --project="$PROJECT_ID" \\
  --router=w5-router --region="$REGION" \\
  --nat-external-ip-pool=w5-nat-ip \\
  --nat-custom-subnet-ip-ranges="$SUBNET" \\
  --min-ports-per-vm=64 --enable-logging --log-filter=ALL

# 1) NAT 反映を待って Cloud Run の外部疎通回復と送信元固定 IP を確認（初回は 1 分以上かかる場合あり）
sleep 15
export ID_TOKEN=$(gcloud auth print-identity-token)
curl -sS -w " http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/probe-public"
curl -sS -w " http=%{http_code}\\n" -H "Authorization: Bearer $ID_TOKEN" "$RUN_URL/probe-ip"

# 2) VM から外部 IP 確認先と GCS へアクセスし、NAT ログで「GCS が NAT 変換されていない」ことを観測
gcloud compute ssh w5-search-vm --project="$PROJECT_ID" --zone="$ZONE" --tunnel-through-iap --command='
  echo "VM external IP: $(curl -sS -m 8 https://ifconfig.me/ip)"
  curl -sS -m 8 -o /dev/null -w "GCS remote_ip=%{remote_ip} http=%{http_code}\\n" https://storage.googleapis.com
' </dev/null
sleep 10
gcloud logging read 'resource.type="nat_gateway"' --project="$PROJECT_ID" --freshness=15m --limit=15 \\
  --format='table(timestamp,jsonPayload.endpoint.vm_name,jsonPayload.connection.src_ip,jsonPayload.connection.dest_ip,jsonPayload.connection.nat_ip)'

# 3) Cloud Run のリビジョン番号が Step 6 の $REV_AFTER から変わっていないことを確認
gcloud run services describe w5-probe-api --project="$PROJECT_ID" --region="$REGION" --format='value(status.latestReadyRevisionName)'`,
      observe:
        '確認ポイント：NAT 追加で外部通信が回復して送信元が `$NAT_IP` に揃い、Cloud Run のリビジョン番号は増えない（外部の `ifconfig.me` が一時不調な場合でも、NAT ログの `jsonPayload.connection.nat_ip` と `$NAT_IP` の一致で固定 IP を検証できる）。また NAT ログには一般外部向け接続は記録されるが（Cloud Run 発の行は `vm_name` が空で `src_ip` にサブネットの一時 IP が出る）、GCS の `remote_ip` 向け通信は記録されない（NAT 非経由の PGA 経路。NAT ログは Cloud Logging への反映に 30〜60 秒かかる場合があるため、0 件なら少し待って `gcloud logging read` だけ再実行する）。※ Step 2 で PGA を手動で ON にしてあるため、本ラボで観測するのは「GCS が NAT 変換されないこと」であり、PGA が OFF の状態から NAT を追加したときに自動で有効になる動きそのものは別途確認が必要です。',
    },
    {
      title: 'Step 8：完全後片付け（静的 IP 解放・イメージ確認・サブネット削除）',
      scopeNote: '【ローカル端末】今回作成したリソースだけを削除。共有リポジトリ・共有バケット・week01-manual-api は削除しない',
      purpose:
        '未使用の静的外部 IP・Cloud NAT・VM・今回作成した一時イメージやソースによる課金残りをなくす。Direct VPC Egress を使った Cloud Run を削除した直後は、サブネット削除に 1〜2 時間待つ場合がある（20 分の IP 保持とは別の解放待ち）ため、課金対象を即時削除したうえで、後半の独立ブロックでサブネット・VPC を削除する。',
      command: `# 1) まず課金される今回作成リソースと Cloud Run を削除（別端末でも動くよう変数を再設定）
export PROJECT_ID=$(gcloud config get-value project)
export REGION=asia-northeast1
export ZONE=asia-northeast1-a
export VPC=w5-vpc
export SUBNET=w5-subnet-tokyo

gcloud run services delete w5-probe-api --project="$PROJECT_ID" --region="$REGION" --quiet
gcloud compute instances delete w5-search-vm --project="$PROJECT_ID" --zone="$ZONE" --quiet
gcloud compute routers nats delete w5-nat --project="$PROJECT_ID" --router=w5-router --region="$REGION" --quiet
# 【重要】NAT を消しても手動予約した静的外部 IP は残って課金されるため必ず解放
gcloud compute addresses delete w5-nat-ip --project="$PROJECT_ID" --region="$REGION" --quiet
gcloud compute routers delete w5-router --project="$PROJECT_ID" --region="$REGION" --quiet
gcloud compute firewall-rules delete w5-allow-iap-ssh w5-allow-8080-from-subnet w5-deny-8080 --project="$PROJECT_ID" --quiet
[ -n "\${WORKDIR:-}" ] && cd "$HOME" && rm -rf "$WORKDIR"

# 2) 今回のソースデプロイで生成された w5-probe-api のパッケージ（全タグ・ダイジェスト）と GCS ソースだけを確認・削除
# ※ 共有リポジトリ（cloud-run-source-deploy）や共有バケット自体は他サービスも使うため削除しない
export IMG_PATH="$REGION-docker.pkg.dev/$PROJECT_ID/cloud-run-source-deploy/w5-probe-api"
gcloud artifacts packages delete w5-probe-api --repository=cloud-run-source-deploy \\
  --location="$REGION" --project="$PROJECT_ID" --quiet
gcloud artifacts docker images list "$IMG_PATH" --project="$PROJECT_ID"
gcloud storage ls "gs://run-sources-$PROJECT_ID-$REGION/services/w5-probe-api*" --project="$PROJECT_ID" 2>/dev/null && \\
  gcloud storage rm -r "gs://run-sources-$PROJECT_ID-$REGION/services/w5-probe-api*" --project="$PROJECT_ID" || true

# 3) 課金対象および不要リソース（VM・永続ディスク・静的 IP・Router・Cloud Run）の残存ゼロを確認
gcloud compute instances list --project="$PROJECT_ID" --filter="name~'^w5-'"
gcloud compute disks list --project="$PROJECT_ID" --filter="name~'^w5-'"
gcloud compute addresses list --project="$PROJECT_ID" --filter="name~'^w5-'"
gcloud compute routers list --project="$PROJECT_ID" --filter="name~'^w5-'"
gcloud run services list --project="$PROJECT_ID" --region="$REGION" --filter="metadata.name~'^w5-'"

# 4) サブネットと VPC（無料）の削除（別端末で 1〜2 時間後に再実行できるよう変数定義込み）
PROJECT_ID=$(gcloud config get-value project) REGION=asia-northeast1 SUBNET=w5-subnet-tokyo VPC=w5-vpc bash -c '
  gcloud compute networks subnets delete "$SUBNET" --project="$PROJECT_ID" --region="$REGION" --quiet &&
  gcloud compute networks delete "$VPC" --project="$PROJECT_ID" --quiet
'`,
      observe:
        '確認ポイント：VM・永続ディスク・`w5-nat-ip`・`w5-router`・`w5-probe-api` のサービスとイメージが残っていないことを確認する。最後のサブネット削除ブロックが依存関係エラー（in use）になったら、1〜2 時間後にその 4) のブロックだけをそのまま再実行して完全削除する（新しい端末でも変数込みで動く）。',
    },
  ],
  voiceExplainPrompts: [
    '【学習直後】実測 Step 1〜7 で、自分の予測と違った挙動はどこか。特に「何を変え、何を変えなかったから、その結果になったか」を 3 点挙げて説明してください。',
    '【翌日（メモなし再現）】白紙に向かって「外部 IP なし VM から GCS へ届く経路と外部 SaaS へ届く経路の違い」と「Cloud Run の入口（Ingress）と出口（Direct VPC Egress）の非対称構造」を描いて説明してください。',
    '【1〜2 週間後（遅延再生）】「昨日まで動いていた Cloud Run サービス（接続サブネットの PGA は ON）で、ある設定を 1 つ変更したら GCS と検索 VM には届くのに外部 SaaS にだけ届かなくなった。何が変わった可能性があり、どの画面・コマンドで切り分けるか。またその変更は新リビジョンを作ったか」をメモなしで説明してください。',
  ],
  hiddenActorsTitle: '実機で見落としやすい裏方の仕組みと設定',
  hiddenActors: [
    {
      label: 'ソースデプロイの裏方経路（GCS ステージング → Cloud Build → Artifact Registry → Cloud Run）',
      detail:
        'Step 3 の `gcloud run deploy --source=.` はローカルのコードを直接 Cloud Run へ送っているわけではなく、一度 Cloud Storage へステージングし、Cloud Build（ビルド SA）がコンテナをビルドして Artifact Registry へ登録したうえで、Cloud Run（実行時 SA・配備者には `actAs` 権限が必要）を起動します。だから後片付けでもイメージと GCS ソースを確認します。',
    },
    {
      label: 'Cloud Router はパケットの中継装置ではない',
      detail:
        'Public Cloud NAT を作る際に Cloud Router が必須ですが、Cloud Router は NAT 設定を配布するコントロールプレーンであり、パケット自体が Cloud Router に集まって転送されるわけではありません。',
    },
    {
      label: 'Public Cloud NAT による PGA 自動有効化',
      detail:
        'サブネット範囲へ Public Cloud NAT を適用すると、その範囲の Private Google Access が自動で有効になります。そのため「NAT を入れたら GCS にも届いた」としても、GCS 向け通信は NAT の外部 IP へ変換されていません。',
    },
    {
      label: 'GCS 向け OAuth スコープ vs Cloud Run 向け ID トークンの違い',
      detail:
        'VM から GCS などの Google API を呼ぶときは、実行 SA の IAM ロールに加えて、VM 作成時に指定する OAuth アクセススコープ（`--scopes`）の許可も必要です。一方、認証付き Cloud Run を呼ぶときはメタデータサーバーから `audience` にサービス URL を指定した ID トークンを取得し、実行 SA へ `roles/run.invoker` を付与します。',
    },
    {
      label: 'Direct VPC Egress 起動時の接続確立遅延と削除後の 1〜2 時間待ち',
      detail:
        'Direct VPC Egress + Cloud NAT の初回起動時は接続確立に数十秒〜1 分以上かかることがあり、1 回のタイムアウトだけで FW の設定ミスと早合点しないよう注意します。またサービス削除後のサブネット削除は 1〜2 時間待つ場合があります。',
    },
  ],
  hierarchyLevelsTitle: '課金・後片付けと設定スコープの 4 階層',
  hierarchyLevels: [
    {
      label: 'グローバル（VPC・ルート・VPC ファイアウォール）',
      detail:
        'VPC ネットワーク自体、ルート表、VPC ファイアウォールルールはグローバルリソースとして定義されます（ただし FW の評価自体は各 VM の NIC で分散実行されます）。',
    },
    {
      label: 'リージョナル（サブネット・Cloud Router・Cloud NAT・静的外部 IP・Cloud Run）',
      detail:
        'サブネットや Cloud NAT、手動予約した静的外部 IP はリージョン単位です。NAT を消しても静的外部 IP は自動解放されず未使用課金が続くため、必ず明示削除します。',
    },
    {
      label: 'ゾーナル（Compute Engine VM・永続ディスク）',
      detail:
        'VM インスタンスはゾーンに属します。停止（stop）だけでは永続ディスク課金が残るため、ラボ終了時は削除（delete）まで完了させます。',
    },
    {
      label: 'サービス設定・リビジョンテンプレート・VPC 設定の境界',
      detail:
        'Cloud Run のリビジョンテンプレート変更（`vpc-egress`・接続サブネット・環境変数等）は同一イメージのまま新リビジョンを作成します。一方、Cloud Run のサービス単位設定（Ingress・IAM・トラフィック配分）や VPC 側設定（FW・NAT・PGA）は新リビジョンを作成しません。',
    },
  ],
  milestoneNote: {
    title: '復習カードの作り方',
    body: 'Week 5 の Anki カードはあらかじめ大量には用意しません。上の実測ラボ・手書き作図・翌日および 1〜2 週間後の遅延再生で実際にズレや抜けが出たポイントだけを、振り返り後に少数精鋭でカード化します。',
  },
};

export const WEEK05_LESSONS: LessonData[] = [
  // =========================================================================
  // Part 0: 全体像とネットワーク基礎
  // =========================================================================
  {
    id: 'w05-p0',
    week: 5,
    part: 0,
    domain: 'ネットワーク基礎・全体図',
    shortTitle: 'ネットワーク基礎と 2 つの接続',
    title: '通信の 4 段階（DNS・TCP・TLS・HTTP）と、2 つの独立した接続',
    tagline:
      'URL にアクセスしてから応答が返るまでの 4 段階と、タイムアウト・接続拒否・HTTP 403/404 の見分け方から Week 5 の全体図を掴む',
    story: {
      episodeLabel: '第5週・導入',
      hookTitle: '権限は完璧なのに、社内検索サーバーへ繋いだ瞬間タイムアウトした',
      request:
        '第 4 週までに作った `manual-api`（Cloud Run）の検索処理を、インターネットに公開しない社内専用の仮想マシン（`search-vm`）へ切り出したい。あわせて外部パートナー API にも安全に接続したい。',
      goal:
        'Cloud Run から社内専用の検索 VM へ問い合わせて応答を返す流れを、通信の仕組み・経路・許可・入口まで含めて説明できるようになる。',
      challenge:
        '実行時 SA に十分な IAM 権限を付けても接続はタイムアウトした。権限だけでは解決しない「ネットワークの層」を、これまで学んだ往復の図から一段ずつ整理する必要がある。',
      nextBridge: {
        nextLessonId: 'w05-p1',
        nextLabel: 'Part 1：VPC とサブネット設計（CIDR と予約 4 IP）へ',
        teaser:
          '2 つの接続の全体像を押さえたら、次は VPC のネットワーク構成そのもの（グローバル VPC とリージョナルサブネット、CIDR 計算）を設計します。',
      },
    },
    visualTypeLabel: '2 接続アーキテクチャ・失敗症状の切り分け図',
    estimatedMinutes: 14,
    examQuiz: {
      title: '同じ「つながらない」でも、どこで止まったか見分けられるか？',
      scenario:
        '利用者がブラウザから Cloud Run の `manual-api` を呼び出したところ、利用者の画面に HTTP `502`（Bad Gateway：アプリが接続先サーバーとの通信失敗を受けて返したエラー）が返った。Cloud Logging を確認すると、`manual-api` の `stdout` に「`10.50.1.10:8080` への接続が `Connection refused` で即座に失敗した」と記録されている。この観測結果から最も可能性が高い原因はどれか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: 'Google Frontend の IAM 認証（`roles/run.invoker`）で利用者が拒否されており、Cloud Run のコンテナまで届いていない。',
          correct: false,
          rationale:
            '誤り。入口（接続①）の IAM で拒否されたなら `stdout` にアプリログは残らず、利用者へも 403 が返ります。`stdout` に記録がある時点で、利用者 → Cloud Run の接続①は通過しています。',
        },
        {
          id: 'B',
          label: 'B',
          text: 'VPC ファイアウォールが `tcp:8080` のパケットを静かに破棄しており、検索 VM の OS まで一度も届いていない。',
          correct: false,
          rationale:
            '誤り。VPC ファイアウォールでパケットが破棄された場合、送信元には応答が返らず「接続タイムアウト」になります。即座に `Connection refused` が返るのは、パケットが宛先 VM の OS まで届いたサインです。',
        },
        {
          id: 'C',
          label: 'C',
          text: '利用者 → Cloud Run の接続①と、Cloud Run → 検索 VM のネットワーク経路・VPC FW は通過して VM の OS まで到達したが、VM 上で `8080` 番ポートを待ち受けるプロセスが動いていない（または `127.0.0.1` のみで待ち受けているか、OS 側のファイアウォールが明示的に拒否している）。',
          correct: true,
          rationale:
            '正解。接続①が通ってアプリが動き、さらに接続②のパケットも検索 VM の OS まで到達して TCP RST（`Connection refused`）が返っています。VPC FW による静かな破棄（接続タイムアウト）と、OS 到達後の即時拒否を切り分けるのが第一歩です。',
        },
        {
          id: 'D',
          label: 'D',
          text: '`manual-api` の実行時サービスアカウントに Compute Engine の閲覧ロールが足りないため、VM への TCP 接続が拒否された。',
          correct: false,
          rationale:
            '誤り。VM 上の `tcp:8080` への通常 TCP 接続は、IAM ロールではなく VPC ルート・VPC ファイアウォール・OS 側のポート待ち受けで決まります。',
        },
      ],
      summary:
        'ネットワーク障害の第一歩は、① どの接続か（利用者→入口 vs アプリ→VPC 内 VM）を分け、② 症状（接続タイムアウト＝経路不足や FW での破棄が最有力、Connection refused＝OS 到達後の待ち受け不在や OS 側での拒否が最有力、HTTP 403/404＝到達後の入口やアプリ側での拒否）から止まった層を絞り込むことです。',
    },
    foundationIntro: {
      heading: 'URL にアクセスしてから応答が返るまでの 4 段階と CIDR・ポート',
      body: '手元の PC で `curl https://example.com/ok` を実行すると、裏側では次の 4 段階が順に動きます。\n1. **DNS（名前解決）**：ホスト名（`example.com`）を通信先の IP アドレス（IPv4 アドレス、例：`203.0.113.10`）へ変換します。ここで失敗すると通信自体が始まりません。\n2. **TCP 接続（送信元 IP:ポート → 宛先 IP:ポート）**：クライアント側にも一時的な送信元ポート（例：`10.0.0.5:51234`）が割り当てられ、サーバーの宛先ポート（HTTPS は `443`、HTTP アプリは `8080`、SSH は `22`）へ回線を張ります。応答パケットは送信元と宛先の IP・ポートを反転して戻ります。\n3. **TLS（暗号化）** → 4. **HTTP リクエスト／応答**：回線が繋がってから初めて、Week 4 で見たヘッダー（`Authorization: Bearer ...`）やステータスコード（`200 / 403 / 404 / 500`）がやり取りされます。\n\nアドレスの記法も 2 つだけ押さえます。\n・**IPv4 とパブリック／プライベート IP**：8 ビット（`0〜255`）× 4 区切り（4 オクテット）＝計 32 ビットのアドレスです。インターネット全体で一意なパブリック IP と、社内や VPC 内部で使うプライベート IP（`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`）があります。\n・**CIDR 表記（`/N`）**：「上位 N ビットが固定、残り `32 - N` ビットが可変」を意味します（例：`/16`＝第 1・第 2 オクテット固定で 65,536 個、`/24`＝第 1〜第 3 オクテット固定で `2⁸ = 256` 個、`/26`＝残り 6 ビットで `2⁶ = 64` 個、`/32`＝1 個の IPv4 アドレス、`0.0.0.0/0`＝すべての IPv4 アドレスに一致する範囲）。',
      callout:
        '「`0.0.0.0/0` ＝ インターネットに繋がる」ではありません。ルートや FW における `0.0.0.0/0` は「すべての IPv4 アドレスに一致する範囲」です。またサーバーの待ち受け設定で出てくる `0.0.0.0:8080` は「この VM のすべてのネットワークインターフェース（NIC）で 8080 番を受け付ける」という意味で、`127.0.0.1:8080`（VM 自身からのローカル接続だけ受付）と区別します。',
    },
    deepDiveParagraphs: [
      {
        heading: 'すべての通信を 1 本の順番で考えない：2 つの独立した接続に分ける',
        body: '第 1〜4 週で学んだ「利用者 → Google Frontend（入口プロキシ） → Cloud Run」の流れを、そのまま奥へ広げて考えます。利用者が `manual-api` を呼び、裏側の検索 VM から結果を取得するとき、実際には 1 本の直通パイプではなく **2 つの独立した TCP 接続** が動いています。\n・**接続①（利用者 → Google Frontend → Cloud Run）**：利用者の TCP 接続は Google Frontend で終端されます。ここで通信の可否を決めるのは Cloud Run の **Ingress 設定** と **IAM（`roles/run.invoker`）** であり、VPC ファイアウォールは適用されません。\n・**接続②（Cloud Run → VPC → 検索 VM）**：接続①を通過して動いたコンテナが、今度はクライアントとして検索 VM（`10.50.1.10:8080`）へ **新しい TCP 接続** を開きます。ここで通信の可否を決めるのは **VPC ルート・VPC ファイアウォール・検索 VM のポート待ち受け** であり、IAM ロールをいくら追加しても通信は通りません。\nなお、管理者が外部 IP のない VM へ入る IAP SSH（Part 2）のように、ネットワーク接続より先に IAM の認可が行われる仕組みもあります。そのため「いま見ているのはどの接続か」を最初に分けるのが基本です。',
      },
      {
        heading: '失敗の症状 3 パターンと、W4 の 2 層ログとのつながり',
        body: '通信が失敗したとき、闇雲に設定をいじる前に症状で層を絞ります。\n1. **接続タイムアウト（TCP 接続自体が成立せず待ち続ける）**：経路（ルート）がない、外部 IP なし VM に NAT/PGA がない、または VPC ファイアウォールがパケットを静かに破棄したことが最も可能性が高い原因です。なお、TCP 接続は成立した後にアプリ応答が遅れて切れる「応答（読み取り）タイムアウト」とは分けて見ます。\n2. **接続拒否（`Connection refused`、即座に失敗）**：VPC ルートと VPC FW は通って宛先 VM の OS まで届いた上で、指定ポートでアプリが待ち受けていない（プロセス停止や `127.0.0.1` のみバインド）、または OS 側のファイアウォールが拒否の制御パケット（TCP RST）を即座に返していることが最も可能性が高い原因です。\n3. **HTTP `403` / `404` / `500` / `502`**：DNS も TCP 接続も成立したあとの応答。たとえば `ingress=internal` に設定した Cloud Run へ外部からアクセスすると、条件によって `404` が返り、IAM 不足なら入口で `403` が返ります（どちらも `stdout` には残らない）。一方、接続②が失敗してアプリがエラーを返せば、`requests` と `stdout` の両方に記録が残ります。',
        callout:
          'HTTP ステータスが 1 つでも返ってきた時点で、その接続の DNS 解決と TCP 接続までは成功しています。',
      },
    ],
    decisionCasesTitle: '観測した症状から「止まった層」を切り分ける対応表',
    decisionCases: [
      {
        situation: '403 / 404 が返り、Cloud Run の `stdout` は 0 件',
        choice: '接続①の入口（Google Frontend：Ingress 設定と IAM `roles/run.invoker`）を調査',
        whyAndTradeoff:
          'コンテナまで到達する前に入口プロキシで止まっている。VPC ファイアウォールや検索 VM を調べても原因は見つからない。',
      },
      {
        situation: '`stdout` に `10.50.1.10:8080` へのタイムアウト記録（利用者へ 502/504）',
        choice: '接続②のネットワーク層（Direct VPC Egress 設定・VPC ルート・検索 VM の Ingress FW）を調査',
        whyAndTradeoff:
          '接続①の IAM は通過済み。パケットが途中で破棄または未到達のため、検索 VM の NIC 境界 FW や送信元 CIDR 許可を確認する。',
      },
      {
        situation: '`stdout` に `10.50.1.10:8080` への `Connection refused` が即座に記録',
        choice: '検索 VM のアプリプロセス起動状態・待ち受けアドレス（`0.0.0.0:8080` か `127.0.0.1:8080` か）・OS 側 FW 設定を調査',
        whyAndTradeoff:
          'VPC ルートと VPC FW は通過して OS まで届いている可能性が高い。VPC FW をすべて許可しても、OS の 8080 番ポートでプロセスが待ち受けていなければ解消しない。',
      },
    ],
    miniQuiz: {
      prompt: 'ある HTTPS API を呼んだとき `403 Forbidden` が返ってきました。この結果だけから「少なくとも成功している」と言えるネットワークの段階は何ですか？',
      answer:
        'DNS 名前解決・TCP 接続（経路とファイアウォール通過＋宛先ポートの待ち受け）・TLS ハンドシェイク・HTTP リクエストの到達までは成功しています。拒否しているのは到達した先（Google Frontend の IAM やアプリ層）です。',
    },
    docLinks: [
      { label: 'VPC ネットワークの概要（公式）', url: 'https://cloud.google.com/vpc/docs/vpc' },
      { label: 'Cloud Run トラブルシューティング（公式）', url: 'https://cloud.google.com/run/docs/troubleshooting' },
    ],
    ankiCardIds: [],
    labPredictionPrompt:
      'ブラウザや `curl` で URL にアクセスしてから応答が返るまでに裏側で起きる段階と、タイムアウト・接続拒否・403 の違いを自分の言葉でメモしてみてください。',
    labGuide: WEEK05_LAB_GUIDE,
  },

  // =========================================================================
  // Part 1: VPC とサブネット設計
  // =========================================================================
  {
    id: 'w05-p1',
    week: 5,
    part: 1,
    domain: 'VPC・サブネット',
    shortTitle: 'VPC・サブネット・CIDR',
    title: 'グローバル VPC とリージョナルサブネット、予約 4 IP と CIDR 境界の設計',
    tagline:
      '別リージョン間が VPN なしで通信できる理由、本番でカスタムモードを選ぶ理由、先頭 2 個・末尾 2 個の予約 IP と拡張方向の制約を整理する',
    story: {
      episodeLabel: '第5週・Part 1',
      hookTitle: '東京と米国に VM を置きたいのに、自動作成された IP 範囲が社内網と重複しそうになった',
      request:
        '東京と米国の 2 拠点に社内専用の仮想マシンを置き、来年は自社のオンプレミス社内網（`10.128.0.0/16`）とも接続する前提で VPC の IP 範囲を設計したい。',
      goal:
        'IP アドレスの範囲指定（CIDR）の読み方を掴み、将来の接続や拡張に耐える VPC とサブネットを自分で計算して設計できるようになる。',
      challenge:
        '「自動モードの方が手軽では？」「IP が足りなくなったら後ろへ拡張できるのでは？」という思い込みが、IP 重複や拡張不能を招く。',
      nextBridge: {
        nextLessonId: 'w05-p2',
        nextLabel: 'Part 2：ルート選択とファイアウォール・IAP へ',
        teaser:
          'VPC とサブネットの IP 範囲が決まったら、次は「パケットがどの経路を通り、どのファイアウォールで許可・拒否されるか」へ進みます。',
      },
    },
    visualTypeLabel: 'グローバル VPC 構成図 ＋ CIDR 予約 4 IP・境界拡張図',
    estimatedMinutes: 14,
    examQuiz: {
      title: '既存サブネットの IP 枯渇と CIDR 拡張の落とし穴',
      scenario:
        'カスタム VPC に、東京リージョンのサブネット A（`10.10.1.128/26`、使用中）と、同じリージョンのサブネット B（`10.10.1.192/26`、Cloud Run の Direct VPC Egress 用）を作成した。サブネット B の IP が足りなくなったため、管理者は「サブネット B を `/25` へ無停止拡張しよう」と提案した。正しい判断はどれか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: 'サブネット B の後ろ（`10.10.2.0/26`）が空いているので、`10.10.1.192/25` へそのまま無停止拡張できる。',
          correct: false,
          rationale:
            '誤り。CIDR の 2 進数境界では `/25` は 128 個単位（`2⁷ = 128`）のため先頭アドレスは 128 の倍数（`.0` または `.128`）しか取れません。`10.10.1.192/25` というネットワーク表記自体が境界違反で存在せず、`10.10.1.192/26` を含む `/25` は手前側の `10.10.1.128/25` です。',
        },
        {
          id: 'B',
          label: 'B',
          text: '`10.10.1.192/26` を含む `/25` は `10.10.1.128/25` であり、使用中のサブネット A（`10.10.1.128/26`）と重複するため、サブネット B をそのまま `/25` へ拡張することはできない。空き領域に新しい `/25` や `/24` のサブネットを作って移行する。',
          correct: true,
          rationale:
            '正解。GCP のサブネット拡張は、既存の範囲を含みつつプレフィックス長を短くして広げる操作であり、CIDR 境界に従います。手前の `10.10.1.128/26` が既に使われている以上、重複のため拡張できません。',
        },
        {
          id: 'C',
          label: 'C',
          text: 'サブネット A を `/27` に縮小して空きを作れば、サブネット B を拡張できる。',
          correct: false,
          rationale:
            '誤り。GCP のサブネットは拡張はできても、一度作成したプライマリ IP 範囲の「縮小」や「別 CIDR への書き換え」はできません。',
        },
        {
          id: 'D',
          label: 'D',
          text: '1 つのリージョンにはサブネットを 1 つしか置けないため、そもそもサブネット A と B を同居させたこと自体が不可能である。',
          correct: false,
          rationale:
            '誤り。1 つのリージョン内に複数のサブネットを作成できます（役割やアクセス制御の粒度ごとにサブネットを分けるのは実務の定番です）。',
        },
      ],
      summary:
        'サブネット拡張は「後ろのアドレス帯が空いていればそのまま広がる」のではなく CIDR 境界（`/25` なら `.0` か `.128`、`/23` なら第 3 オクテットが偶数）に従います。縮小もできないため、最初に隣接する空き領域を残した CIDR 計画が要ります。',
    },
    foundationIntro: {
      heading: '複数拠点で内線番号が被ると何が起きるか（自動モード vs カスタムモード）',
      body: '東京支社と大阪支社を社内の専用線でつなぐとき、両方の支社が勝手に「内線 1000〜1999」を配っていたら、交換機は「1005 番が東京なのか大阪なのか」判別できなくなります。クラウドの IP アドレス設計もまったく同じです。\nGoogle Cloud の **自動モード（Auto mode）VPC** は、作成するだけで世界中の全リージョンに `10.128.0.0/9` の範囲から `/20` サブネットを自動生成します。個人のお試しには便利ですが、あとからオンプレミス社内網や別プロジェクトの VPC と接続しようとするとアドレス帯が重複しやすく、将来 Google が新しいリージョンを追加するとサブネットの割り当ても自動で増えます。\nなお、**自動モードは本番で技術的に禁止されているわけではありません**が、「将来のオンプレミス接続・別 VPC ピアリング・計画的なサブネット分割」という要件がある本番環境では **カスタムモード（Custom mode）VPC が推奨** されます。',
    },
    deepDiveParagraphs: [
      {
        heading: '3 つのスコープ階層：VPC（グローバル）× サブネット（リージョナル）× VM（ゾーナル）',
        body: 'GCP の VPC が他クラウドのネットワークと大きく違う点は、**VPC ネットワーク自体がグローバルリソース** であることです。\n・**VPC（グローバル）**：世界中のリージョンを 1 つの論理ネットワークとして束ねる単位。\n・**サブネット（リージョナル）**：東京（`asia-northeast1`）や米国（`us-central1`）といったリージョン単位の IP 区画。1 つのリージョンの中に用途別で複数サブネットを作れ、各サブネットはそのリージョン内の全ゾーン（`-a / -b / -c`）にまたがります。\n・**VM インスタンス（ゾーナル）**：特定のゾーンに置かれ、所属サブネットからプライマリ内部 IP を 1 つ受け取ります。\n\nこのため、**同じ VPC 内の東京サブネットと米国サブネットの VM 同士は、VPN や外部 IP や Cloud NAT を使わなくても、自動生成されるサブネットルートによってプライベート IP のまま直接通信できます**（Google のグローバルバックボーンを通ります）。ただし、ルートがあるだけでは通信できず、宛先 VM の VPC ファイアウォール（カスタム VPC には既定の `default-allow-internal` が自動作成されない点に注意）で明示的に許可する必要があります。',
      },
      {
        heading: 'プライマリ範囲の予約 4 IP（一般則）と、拡張できて縮小できない制約',
        body: 'GCP のサブネットでは、プライマリ IPv4 範囲のどのサイズであっても **先頭 2 個と末尾 2 個の計 4 個** が常に予約されます（セカンダリ IPv4 範囲にはこの 4 個の予約はありません）。「`.0 / .1 / .254 / .255`」という暗記は `/26` などでは当てはまりません。\n・例 1：`10.10.0.0/24`（256 個）→ 予約は `.0`（ネットワーク）、`.1`（デフォルトゲートウェイ）、`.254`（Google 将来予約）、`.255`（ブロードキャスト）。利用可能は `.2〜.253` の **252 個**。\n・例 2：`10.10.1.192/26`（64 個）→ 予約は `.192`、`.193`、`.254`、`.255`。利用可能は `.194〜.253` の **60 個**。\nなお、ブロードキャストアドレスが予約されていることと、VPC がブロードキャスト通信をサポートすることは別です（GCP VPC はブロードキャスト・マルチキャスト通信を通しません）。\n\nまた、サブネットは稼働中の VM を止めずに CIDR 範囲を **拡張（プレフィックス長を短くする）** できますが、縮小や別範囲への変更はできません。\n拡張は「先頭アドレスは必ずブロック幅の倍数になる」という 2 進数の CIDR 境界（`/25` は 128 個幅なので先頭アドレスが `.0` か `.128`、`/23` は 512 個幅なので第 3 オクテットが偶数）に従います。たとえば `10.10.0.0/24` を `/23` にすれば後続の `10.10.1.0/24` を取り込んで `10.10.0.0/23` になりますが、`10.10.1.0/24` を `/23` にすると手前の `10.10.0.0/24` を取り込んで `10.10.0.0/23` になる点に注意します。',
        callout:
          'Cloud Run の Direct VPC Egress 用サブネットは最低 `/26`（利用可能 60 個）が必要で、定常時でも 1 台あたり 2 個の IP を消費し、さらにスケールダウン後最大 20 分の保持と 16 個（`/28`）単位の予約があるため、リビジョン切り替え時に同時に稼働するインスタンス数（旧＋新）の 2 倍を見込んで設計します（Part 4 で詳しく扱います）。',
      },
    ],
    decisionCasesTitle: 'VPC・サブネット設計の場面別判断',
    decisionCases: [
      {
        situation: '将来のオンプレ接続や別 VPC ピアリングを見込む本番基盤',
        choice: 'カスタムモード VPC で、重複しないプライベート CIDR（例：`10.50.0.0/16` 配下）を計画割り当て',
        whyAndTradeoff:
          '自動モードの `10.128.0.0/9` は社内網や別 Auto VPC と衝突しやすく、後からサブネットを縮小・付け替えできない。',
      },
      {
        situation: '同一 VPC 内の東京サブネット VM と米国サブネット VM の通信',
        choice: '自動生成のサブネットルートを使い、宛先 VM 側の Ingress FW で該当送信元・ポートを許可',
        whyAndTradeoff:
          'VPN や Cloud Router の追加は不要で低遅延。ただしカスタム VPC には既定の内部全許可ルールがないため FW 許可は必須。',
      },
      {
        situation: 'IP 不足だが、CIDR 境界上の隣接ブロックが使用中',
        choice: '空き CIDR 領域に十分なサイズ（`/25` や `/24` 等）の新規サブネットを作成してワークロードを移行',
        whyAndTradeoff:
          '既存範囲と重複する拡張はエラーになり、使用中サブネットの縮小も不可。最初から拡張余白や用途別サブネットを空けておくと安全。',
      },
    ],
    miniQuiz: {
      prompt: 'サブネット `10.50.1.0/26` と `10.50.1.192/26` について、それぞれ予約される 4 つの具体的な IP アドレスと利用可能な IP 数を答えてください。',
      answer:
        '`10.50.1.0/26` は先頭 2 個（`.0`, `.1`）と末尾 2 個（`.62`, `.63`）が予約で利用可能 60 個（`.2〜.61`）。`10.50.1.192/26` は先頭 2 個（`.192`, `.193`）と末尾 2 個（`.254`, `.255`）が予約で利用可能 60 個（`.194〜.253`）。どちらも「先頭 2 個と末尾 2 個」の一般則で求められます。',
    },
    docLinks: [
      { label: 'VPC ネットワーク（Auto vs Custom モード）', url: 'https://cloud.google.com/vpc/docs/vpc' },
      { label: 'サブネットと予約 IP・拡張ルール（公式）', url: 'https://cloud.google.com/vpc/docs/subnets' },
    ],
    ankiCardIds: [],
    labPredictionPrompt:
      '同じ VPC 内の東京サブネットと米国サブネットの間で VPN は必要か、また `10.10.1.0/24` を `/23` に拡張するとどの範囲になるかをメモしてみてください。',
    labGuide: WEEK05_LAB_GUIDE,
  },

  // =========================================================================
  // Part 2: ルートとファイアウォール・IAP
  // =========================================================================
  {
    id: 'w05-p2',
    week: 5,
    part: 2,
    domain: 'ルート・FW',
    shortTitle: 'ルート・FW・IAP',
    title: 'ルート最長一致、NIC 分散ステートフル FW、IAP による SSH',
    tagline:
      '範囲が重なるときのルート決定、暗黙ルール・同順位で DENY が優先される規則・ステートフル応答、IAP の 4 条件を整理する',
    story: {
      episodeLabel: '第5週・Part 2',
      hookTitle: '許可ルールを作ったのに 8080 番が通らず、22 番の入り方にも迷った',
      request:
        'カスタム VPC の検索 VM（外部 IP なし）で、① 特定の送信元からだけ `tcp:8080` を許可、② パブリック IP なしで安全に SSH、③ 将来の社内網ルートも設計したい。',
      goal:
        'ルート選択・VPC ファイアウォール判定（NIC 分散・暗黙ルール・同順位・ステートフル・対象の 4 つの指定方法）・IAP SSH の 4 条件を説明できるようになる。',
      challenge:
        '「同じ優先度なら条件が具体的な ALLOW が優先される？」「戻り通信のルールも必要？」「FW に SA を指定すれば HTTP トークンも検査される？」という誤解を解く必要がある。',
      nextBridge: {
        nextLessonId: 'w05-p3',
        nextLabel: 'Part 3：外部 IP なし VM の外向き通信（PGA vs Cloud NAT）へ',
        teaser:
          'ルートとファイアウォールで VPC 内の経路と通信許可を押さえたら、次は「デフォルトルートがあるのに、なぜ外部 IP なし VM は外へ出られないのか？」を PGA と Cloud NAT で解きます。',
      },
    },
    visualTypeLabel: '入れ子最長一致マップ ＋ NIC 境界ステートフル FW 図',
    estimatedMinutes: 16,
    examQuiz: {
      title: 'FW の同順位・ターゲット SA・IAP の組み合わせを正しく判定できるか？',
      scenario:
        'カスタム VPC 上の外部 IP なし VM（実行 SA：`sa-search`）へ、運用者が手元の PC から `gcloud compute ssh --tunnel-through-iap` でログインしたい。運用者には `roles/iap.tunnelResourceAccessor` と OS Login に必要な権限が付与され、VM 上で sshd も `22` 番で待ち受けている。VPC ファイアウォールには、ターゲット SA `sa-search` に対する次の 2 本の Ingress ルールがある：\n① 送信元 `35.235.240.0/20`、`tcp:22`、ALLOW、優先度 `1000`\n② 送信元 `0.0.0.0/0`、`tcp:22`、DENY、優先度 `1000`\nこの状態で IAP SSH は成功するか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '成功する。ルール①の方が `35.235.240.0/20` で送信元範囲が狭く具体的（最長一致）なため、ルール②より優先される。',
          correct: false,
          rationale:
            '誤り。最長プレフィックス一致は「ルーティング」の規則であり、VPC ファイアウォールの規則ではありません。FW では送信元範囲の狭さに関係なく優先度番号で決まり、同じ優先度では DENY が優先されます。',
        },
        {
          id: 'B',
          label: 'B',
          text: '失敗する（タイムアウトまたは IAP のバックエンド接続エラー `4003`）。同じ通信に適用される優先度 `1000` のルール同士では DENY が ALLOW より優先され、IAP からの `tcp:22` が VM の NIC で遮断される。ルール①の優先度を `900` など ② より小さい番号にすれば通る。',
          correct: true,
          rationale:
            '正解。IAP トンネルを開く IAM（条件①）は通っても、IAP から VM への `tcp:22`（条件②）が同じ優先度 `1000` の DENY で遮断されます。ALLOW 側の優先度番号を DENY より小さくする（例：`900`）ことで通過します。',
        },
        {
          id: 'C',
          label: 'C',
          text: '成功する。IAP の IAM ロール（`roles/iap.tunnelResourceAccessor`）を持っていれば、VPC ファイアウォールを迂回して VM へ接続できる。',
          correct: false,
          rationale:
            '誤り。IAM 権限は IAP トンネルを開くための認可であり、IAP から VM の NIC へ届くには `35.235.240.0/20` からの `tcp:22` Ingress FW 許可が別途必須です。',
        },
        {
          id: 'D',
          label: 'D',
          text: '失敗する。ターゲット SA を指定したファイアウォールルールでは SSH（`tcp:22`）を制御できず、ネットワークタグが必須である。',
          correct: false,
          rationale:
            '誤り。ターゲット SA は VM に適用する通常の VPC FW ルールで `tcp:22` を含め利用できます（むしろ VM 編集権限で書き換えられにくく安全です）。',
        },
      ],
      summary:
        '「ルーティングは最長一致が先、ファイアウォールは優先度番号が先（同順位では DENY が優先）」という 2 つのルールの違いを混ぜないことが重要です。',
    },
    foundationIntro: {
      heading: 'ルートの選択（最長一致）と VM ごとの通信制御（NIC 分散・ステートフル）',
      body: 'ルーティングとファイアウォールは、似ているようで判定ルールがまったく異なります。\n・**ルーティング（経路選択）**は郵便物の仕分けと同じ考え方です。「東京都全域（広い範囲）→ A 便」と「東京都港区（狭い範囲）→ B 便」の 2 つの経路があるとき、宛先が東京都港区なら **より狭い範囲に一致する B 便** が選ばれます（**最長プレフィックス一致**）。\n・**VPC ファイアウォール（通信の許可・拒否）**は、ネットワークの中央に 1 台だけ置かれる装置ではなく、**各 VM のネットワークインターフェース（NIC）ごとに分散して動作**します。そのため同じサブネット内の隣同士の VM 間通信でも、送信側 VM の Egress と受信側 VM の Ingress がそれぞれ評価されます。\nさらに VPC ファイアウォールは **ステートフル（接続状態を記憶する方式）** です。一度許可した接続に対する応答パケット（送信元と宛先の IP・ポートが反転した戻り通信）は、逆方向ルールがなくても自動で通過します。一方、たとえ同じポート番号宛てであっても、既存接続の応答ではない **相手からの新規接続** は新しい Ingress として改めて評価されます。',
    },
    deepDiveParagraphs: [
      {
        heading: 'VPC ルート選択の正確なルールと「ルートがある＝外へ出られる」ではない理由',
        body: 'GCP のルート表には、サブネット作成時に自動生成される **サブネットルート**、既定のインターネット向けルート（`0.0.0.0/0 → default-internet-gateway`）、手動で作る **カスタム静的ルート** などがあります。すべてのルートを 1 つの表で番号比較するわけではなく、次の順序と制約を押さえます。\n1. **通常のサブネットルートはカスタムルートより優先**されます。そもそも既存サブネットと完全一致する静的ルートや、既存サブネットの範囲内に収まる静的ルートは作成できません（ポリシーベースルートなど特殊な例外は除く）。\n2. 既存サブネットと重複しない宛先（例：社内網 `192.168.0.0/16` と `192.168.10.0/24`）について、適用可能な同種のカスタム静的ルートが複数一致したときは、**① 最長プレフィックス一致（より狭い範囲：`/24` ＞ `/16`）** が最優先で、**② プレフィックス長が同じときだけ優先度番号が小さい方** が選ばれます。\n3. 重要な区別として、**「ルートが存在する」ことは「次の転送先が決まる」ことにすぎません**。外部 IP のない VM には最初から `0.0.0.0/0 → default-internet-gateway` ルートがありますが、一般インターネットへ出るには利用可能な外部送信元アドレス（Public Cloud NAT など）という別条件も必要になるため、ルート単独では外へ出られません（Part 3）。',
      },
      {
        heading: 'VPC ファイアウォールの 4 つの鉄則（暗黙ルール・優先度・4 種類の指定方法・SA の誤解防止）',
        body: '通常の VPC ファイアウォールルールには、次の 4 つの鉄則があります。\n1. **暗黙の 2 ルール（優先度 `65535`、削除・変更不可）**：Ingress 全拒否（Implied Deny Ingress）と Egress 全許可（Implied Allow Egress）。カスタムルールは `0〜65534` で上書きします（`65535` を明示指定することもできますが、Ingress ALLOW を `65535` で作っても暗黙の DENY を上書きできません）。またカスタム VPC には `default` ネットワークのような `default-allow-internal` は自動作成されません。\n2. **優先度と判定**：同じ通信に適用される VPC FW ルール同士では番号が小さい方が優先され、**同じ優先度なら DENY が ALLOW より優先されます**（階層型 FW ポリシーは別の評価枠になります）。\n3. **対象の指定方法 4 種類（送信元／ターゲット × タグ／SA）**：\n　・① 送信元タグ／② ターゲットタグ：VM の編集権限があれば稼働中に付け替えられるため手軽だが統制は弱い。\n　・③ 送信元 SA／④ ターゲット SA：変更に VM の停止と `actAs` 権限が関わるため、本番環境で厳格に統制したいときに安全。\n　※ 送信元タグ／送信元 SA は同一 VPC 内の Ingress ルールに限り利用できます（Egress の宛先や VPC ピアリング越しは非対応）。なお、1 つのルール内でタグと SA は併用できません。\n4. **FW の SA 指定と HTTP 認証（Bearer トークン）は別物**：FW で SA を指定しても、HTTP リクエストの `Authorization: Bearer` トークンを検査しているわけではありません。あくまで「その SA が紐づいた VM の NIC からのパケットか」というネットワーク層の識別です。',
      },
      {
        heading: '外部 IP なし VM への安全な管理接続：IAP TCP 転送の 4 条件',
        body: '検証用や本番用の VM に SSH ログインするためだけにパブリック IP を付けると、全世界から攻撃対象になります。代わりに **IAP（Identity-Aware Proxy）TCP 転送** を使えば、外部 IP のない VM へ安全に入れます。運用者 → IAP（`35.235.240.0/20`）→ VM の順に、次の 4 条件がすべて必要です。\n1. **利用者の IAM**：`roles/iap.tunnelResourceAccessor`（IAP トンネルを開く許可。ここではネットワーク接続より先に IAM による認可が行われます）。\n2. **VPC Ingress FW**：送信元 `35.235.240.0/20` → 宛先 `tcp:22` を対象 VM に許可。\n3. **VM 側の待ち受け**：VM 内で `sshd` が `22` 番ポートで待ち受けていること（未起動だと FW を通過しても VM 側で接続拒否され、IAP からは FW 遮断時と同じバックエンド接続エラー `4003` として返るため、認証の段階へ進めません）。\n4. **OS ログイン認証**：OS Login 利用時のロール（プロジェクトまたは VM のメタデータ `enable-oslogin=TRUE` が前提、`roles/compute.osLogin` など。VM に SA が紐づく場合は操作者へその SA に対する `roles/iam.serviceAccountUser`＝`actAs` も必要）または SSH 鍵メタデータによる認証。',
        callout:
          'ラボ等で `tcp:22` に向けて DENY ルールを足すと、自分の IAP SSH 管理経路まで遮断して締め出されます。FW 実験は必ず `8080` など別の検証用ポートで行います。',
      },
    ],
    decisionCasesTitle: 'ルート・FW・管理接続の場面別判断',
    decisionCases: [
      {
        situation: '社内網の特定部署（`/24`）だけ別経路、他の `/16` は既定経路',
        choice: 'より狭い `/24` のカスタム静的ルートを追加する（優先度番号が `/16` より大きくても最長一致で優先される）',
        whyAndTradeoff:
          'プレフィックス長が長い方が優先される。ただし既存サブネットと完全一致・包含される範囲の静的ルートは作成できない。',
      },
      {
        situation: '本番 VM 群でタグ付け替えによる FW 許可漏れを防ぎたい',
        choice: 'ネットワークタグではなくターゲット SA／送信元 SA（または IAM ベースの Firewall Policy）で制御する',
        whyAndTradeoff:
          'ネットワークタグは VM 編集権限で稼働中に変更できる。SA 指定なら `actAs` 権限と VM 停止が関わり統制が強い（タグとの同一ルール併用は不可）。',
      },
      {
        situation: '外部 IP のない VM へ、踏み台サーバーなしで運用者が SSH 接続したい',
        choice: 'IAP TCP 転送（IAM `iap.tunnelResourceAccessor` ＋ FW `35.235.240.0/20 → tcp:22` ＋ OS Login）',
        whyAndTradeoff:
          'パブリック IP も踏み台 VM の維持費も不要。4 条件のどれか 1 つ欠けてもログインできないため層ごとに切り分ける。',
      },
    ],
    miniQuiz: {
      prompt: 'VM-A から VM-B の `tcp:8080` への接続を VM-B 側の Ingress FW で許可しました。この通信の応答（VM-B → VM-A）を通すため、VM-A 側に Ingress 許可ルールを追加する必要はありますか？',
      answer:
        '不要です。VPC ファイアウォールはステートフルであり、許可された接続に対応する応答パケット（IP とポートが反転した戻り）は自動的に許可されます。一方、同じポート宛てであっても VM-B から VM-A へ新しく開始する接続は別コネクションのため、VM-A 側の Ingress 許可が必要です。',
    },
    docLinks: [
      { label: 'VPC ルートの種類と選択順序（公式）', url: 'https://cloud.google.com/vpc/docs/routes' },
      { label: 'VPC ファイアウォールルール（公式）', url: 'https://cloud.google.com/firewall/docs/firewalls' },
      { label: 'IAP TCP 転送による SSH 接続（公式）', url: 'https://cloud.google.com/iap/docs/using-tcp-forwarding' },
    ],
    ankiCardIds: [],
    labPredictionPrompt:
      '同じ優先度 1000 の ALLOW と DENY のどちらが優先されるか、およびステートフル応答と逆方向の新規接続の違いをメモしてみてください。',
    labGuide: WEEK05_LAB_GUIDE,
  },

  // =========================================================================
  // Part 3: 外部 IP なし VM からの外向き通信（PGA vs Cloud NAT）
  // =========================================================================
  {
    id: 'w05-p3',
    week: 5,
    part: 3,
    domain: 'PGA・Cloud NAT',
    shortTitle: 'PGA と Cloud NAT',
    title: '外部 IP なし VM の外向き通信：Private Google Access と Cloud NAT の境界',
    tagline:
      'なぜ 2 台の VM が 1 つの外部 IP を共有して応答を戻せるのか、なぜ外部からの新規接続は受けられないのか、PGA が自動で有効になる仕組みと注意点を整理する',
    story: {
      episodeLabel: '第5週・Part 3',
      hookTitle: '外部 IP を外した途端、GCS にも外部パートナー API にも繋がらなくなった',
      request:
        '外部 IP を外した VM から ① GCS へ読み書き、② 外部 SaaS へ固定送信元 IP で送信したい。さらに「外部から VM へ Webhook の新規リクエストを送れないか？」と相談された。',
      goal:
        '宛先（Google API か一般外部か）・固定 IP 要件・外部新規受信の有無に応じ、PGA と Public Cloud NAT を使い分けられるようになる。',
      challenge:
        '「GCS にも Cloud NAT が要る？」「NAT 宛てに Webhook を送れば届く？」「Cloud Router がパケットを中継する？」という 3 つの誤解を解く必要がある。',
      nextBridge: {
        nextLessonId: 'w05-p4',
        nextLabel: 'Part 4：Cloud Run の入口（Ingress）と VPC 出口（Direct VPC Egress）へ',
        teaser:
          'VM 起点の VPC 基礎（サブネット・ルート・FW・PGA・NAT）がすべて揃いました。最後にこれらを Week 1〜4 の Cloud Run と接続し、非対称構造と実測ラボへ進みます。',
      },
    },
    visualTypeLabel: '2 台 VM の NAT ポート変換表 ＋ PGA サブネット設定・コントロールプレーン図',
    estimatedMinutes: 15,
    examQuiz: {
      title: '外部 IP なし VM の 2 つの通信要件をどう満たすか？',
      scenario:
        '東京リージョンのカスタム VPC サブネットに外部 IP なしの VM が 2 台あり、VM の実行 SA には Cloud Storage への書き込み IAM ロールと十分な OAuth アクセススコープが付与済みで、デフォルトルート（`0.0.0.0/0 → default-internet-gateway`）も有効のまま残っている。次の 2 つの要件を満たしたい：\n① VM から Cloud Storage のバケットへバックアップを保存したい（一般インターネットの外部サイトへは一切アクセスさせない方針）。\n② 外部の取引先サーバーから、この 2 台の VM が動かす HTTPS API（`tcp:443`）へ新規リクエストを受け付けたい。\n適切な組み合わせはどれか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '①・② とも Public Cloud NAT（静的外部 IP を手動割り当て）だけで満たせる。',
          correct: false,
          rationale:
            '誤り。① のみなら Cloud NAT は過剰（一般インターネットへ出る経路も開いてしまう）で PGA だけで十分です。さらに ② について、Cloud NAT は送信専用であり外部からの新規接続は受けられません。',
        },
        {
          id: 'B',
          label: 'B',
          text: '① はサブネットで Private Google Access（PGA）を有効にして満たし（Cloud NAT は置かない）、② の外部からの新規受信は Cloud Load Balancing 等の受信入口を別途前段に配置する。',
          correct: true,
          rationale:
            '正解。Google API（GCS）だけならサブネットの PGA 有効化で Google 内部網のまま到達でき、不要な一般インターネット出口を作らずに済みます。また外部からの新規受信は送信専用の NAT ではなくロードバランサー等の責務です（第 6 週で詳述）。',
        },
        {
          id: 'C',
          label: 'C',
          text: '① を満たすにはデフォルトルート `0.0.0.0/0 → default-internet-gateway` を削除したうえで PGA を有効にし、② は VM に静的外部 IP を付ける必要がある。',
          correct: false,
          rationale:
            '誤り。PGA で標準の Google API エンドポイントへ到達するには、通常 `default-internet-gateway` をネクストホップとする有効なルート（`0.0.0.0/0` や `private.googleapis.com` 向け範囲等）が必要です。ルートを削除すると PGA でも届かなくなります。',
        },
        {
          id: 'D',
          label: 'D',
          text: '① は Cloud Router だけを作成すれば VM のパケットが Cloud Router を中継して GCS へ届く。',
          correct: false,
          rationale:
            '誤り。Cloud Router は NAT やハイブリッド経路の制御情報を管理するコントロールプレーンであり、VM のデータパケットを中継して GCS へ運ぶ装置ではありません。',
        },
      ],
      summary:
        '「Google API だけならサブネットの PGA、一般インターネットへの送信（＋固定送信元 IP）なら Public Cloud NAT、外部からの新規受信ならロードバランサー等の受信入口」の 3 分割が基本軸です。',
    },
    foundationIntro: {
      heading: '2 台の VM が 1 つの外部 IP を共有できる仕組み（NAT の変換表）',
      body: 'プライベート IP（`10.20.1.5` と `10.20.1.6`）は VPC 内部専用のアドレスのため、そのままインターネットへ送信しても外部のサーバーは応答を返せません。そこで **NAT** が外へ出る瞬間に送信元を共有の外部 IP（`34.84.x.x`）へ書き換えます（会社の代表番号から発信する電話交換機と同じ仕組みです）。\nここで重要なのが Part 0 で見た **送信元ポート番号** です。VM-A と VM-B がたまたま同じ送信元ポート `51234` を使って外へ送信しても、NAT は次のように **別の外部ポート番号** へ割り振り、変換表に記録します。\n・`10.20.1.5:51234` ↔ `34.84.x.x:40001`\n・`10.20.1.6:51234` ↔ `34.84.x.x:40002`\nだからこそ、外部 SaaS から `34.84.x.x:40002` 宛てに応答が戻ったとき、NAT は変換表を逆引きして迷わず VM-B へ返せます。逆に、外部のサーバーが **まだ接続していない状態から `34.84.x.x:443` へ新規リクエストを送ってきても、変換表に該当する行がないため宛先の VM を特定できず遮断されます**。これが Cloud NAT が「応答は戻せるのに、外部からの新規接続は受けられない（送信専用）」理由です。',
    },
    deepDiveParagraphs: [
      {
        heading: 'Private Google Access（PGA）：独立した装置ではなく「サブネットの機能設定」',
        body: '**Private Google Access（PGA）** は、外部 IP を持たない VM から Cloud Storage・BigQuery・Artifact Registry・`internal` 設定の Cloud Run などの Google API へ、Google の内部ネットワークのまま到達できるようにする **サブネット単位の設定** です。独立した中継サーバー（ゲートウェイ装置）をパケットが経由するわけではありません。\nここで一見矛盾して見える重要な仕様があります。PGA を使うときも、VPC には通常 **`0.0.0.0/0 → default-internet-gateway` というルートが必要** です（または Cloud DNS で `*.googleapis.com` を `private.googleapis.com` へ解決する設定と合わせて、`199.36.153.8/30` などへ向けるルート）。名前に `internet` と入っていても、Google 側で宛先が Google API と判定され、通信は Google のネットワーク内に留まります。ルート名だけを見て「公開インターネットに出ている」と誤解しないようにします。なお Compute Engine VM から GCS などの Google API を呼ぶときは、実行 SA の IAM ロールに加えて VM 作成時の **OAuth アクセススコープ（`--scopes`）** も許可されている必要があります。',
      },
      {
        heading: 'Public Cloud NAT と Cloud Router の役割分担、PGA が自動で有効になる注意点',
        body: '外部 IP なしの VM から一般インターネット（外部 SaaS API、OS パッケージ更新など）へ出ていくには、リージョナルな **Public Cloud NAT** を構成します。相手先の IP 許可リストへ固定 IP を登録するなら、自動割り当てではなく **手動割り当ての静的外部 IP** を紐づけます。\nここで混同しやすい仕組みと注意点が 3 つあります。\n1. **Cloud Router は設定を管理するコントロールプレーン**：Public Cloud NAT の作成時に Cloud Router が必要ですが、通信データそのものが Cloud Router に集まって転送されるわけではありません（設定情報を配布する役割です）。\n2. **NAT 稼働中の PGA 自動有効化（GCS は NAT 変換されない）**：サブネット範囲に Public Cloud NAT を適用すると、その範囲の Private Google Access は自動で有効（手動無効化不可）となり、対象となる Google API 向け通信は NAT 変換されず Google 内部網のまま届きます。「NAT を入れたら GCS も通った」としても、GCS 通信が NAT の固定外部 IP へ変換されているわけではありません。\n3. **NAT 削除時の罠（実効 PGA vs サブネット設定値）**：NAT 稼働中に有効になるのは実効上の PGA であり、サブネット自体の設定値（`privateIpGoogleAccess`）が自動で ON に書き換わるわけではありません。もともと PGA が OFF だったサブネットから Public Cloud NAT を削除するときは、先にサブネットの PGA を明示的に ON へ設定・確認してから NAT を削除します。',
        callout:
          '課金の罠：手動で予約した静的外部 IP は、Cloud NAT 自体を削除しても自動解放されず「未使用の静的 IP」として課金が続きます。後片付けでは必ず静的外部 IP も明示的に解放します。',
      },
    ],
    decisionCasesTitle: '外部 IP なし VM の外向き／受信要件別の選定',
    decisionCases: [
      {
        situation: '外部 IP なし VM から GCS・BigQuery のみ利用（外部出口不要）',
        choice: 'サブネットの Private Google Access（PGA）を有効化（Cloud NAT は作らない）',
        whyAndTradeoff:
          'NAT の時間課金・データ処理課金も不要で、不要な外部インターネット送信経路を開かずに済む。',
      },
      {
        situation: '外部 IP なし VM → 外部 SaaS へ固定送信元 IP で送信',
        choice: 'リージョンに Cloud Router ＋ Public Cloud NAT（手動割り当ての静的外部 IP）を構成',
        whyAndTradeoff:
          '自動割り当て IP は将来増減・変化し得るため許可リスト用途には手動の静的 IP が必要。NAT 作成で対象サブネットの PGA も自動有効になる。',
      },
      {
        situation: '外部パートナーから VM の HTTPS API へ Webhook を新規受信',
        choice: 'Cloud Load Balancing などの外部受信入口を前段に配置（Cloud NAT は使えない）',
        whyAndTradeoff:
          'Cloud NAT は内→外の新規接続とその応答だけを扱う送信専用。変換表にない外からの新規接続は破棄される。',
      },
    ],
    miniQuiz: {
      prompt: '外部 IP なし VM から Cloud Storage へアクセスしたいだけのとき、Cloud NAT は必要ですか？また、Public Cloud NAT を構成すると Google API 宛て通信は NAT の外部 IP へ変換されますか？',
      answer:
        'Cloud Storage だけなら Cloud NAT は不要で、サブネットの Private Google Access（PGA）を有効にすれば足ります。また Public Cloud NAT をサブネットへ適用すると PGA が自動で有効化され、対象となる Google API 向け通信は NAT 変換されず Google 内部網（PGA 経路）を通ります。',
    },
    docLinks: [
      { label: 'Private Google Access の構成（公式）', url: 'https://cloud.google.com/vpc/docs/configure-private-google-access' },
      { label: 'Public Cloud NAT の概要（公式）', url: 'https://cloud.google.com/nat/docs/public-nat' },
      { label: 'Cloud NAT と他製品（PGA 等）の相互作用（公式）', url: 'https://cloud.google.com/nat/docs/nat-product-interactions' },
    ],
    ankiCardIds: [],
    labPredictionPrompt:
      '外部 IP なし・PGA OFF・NAT なしの VM で GCS と一般外部へアクセスしたときの結果と、PGA だけを ON にしたときの変化を予測してみてください。',
    labGuide: WEEK05_LAB_GUIDE,
  },

  // =========================================================================
  // Part 4: Cloud Run の非対称構造（Ingress × Direct VPC Egress）とラボ
  // =========================================================================
  {
    id: 'w05-p4',
    week: 5,
    part: 4,
    domain: 'Cloud Run 接続',
    shortTitle: 'Cloud Run 入口と VPC 出口',
    title: 'Cloud Run の非対称構造：Google Frontend（Ingress）と Direct VPC Egress',
    tagline:
      'Cloud Run の受信と送信を分けて捉え、送信元の識別方法、外部送信に NAT が要る条件、新しいリビジョンが作られる境界を確認する',
    story: {
      episodeLabel: '第5週・Part 4',
      hookTitle: 'Cloud Run も VPC の中にあると思い込み、FW 設定も外部通信も想定どおりに動かなかった',
      request:
        'Cloud Run（`manual-api`）を VPC 内の検索 VM（`10.50.1.10:8080`）と外部 SaaS へ繋ぎ、社内専用 API にするときは外部からの直接アクセスも遮断したい。',
      goal:
        '受信（Ingress × IAM）と送信（Direct VPC Egress）の非対称構造、宛先 VM FW の CIDR 制約、IP 容量、リビジョン境界を判断できるようになる。',
      challenge:
        '「VPC FW で受信を絞れる？」「検索 VM へタグや SA を書ける？」「`all-traffic` なら全部通る？」「NAT を追加すると新しいリビジョンが増える？」の 4 点を整理する。',
      nextBridge: {
        nextLabel: '第5週の実測ラボへ進む（ラボタブで 8 段階を検証）',
        teaser:
          'ここまでで第 5 週の 5 単元が揃いました。ラボタブの 8 段階実測で、予測・手書き作図・実機観測・後片付けまで通しで検証しましょう。',
      },
    },
    visualTypeLabel: 'Cloud Run 非対称 3 接続図（Ingress 固定 × Egress・NAT 切替とリビジョン追跡）',
    estimatedMinutes: 16,
    examQuiz: {
      title: 'Cloud Run の Direct VPC Egress と FW・NAT・リビジョン境界を見抜けるか？',
      scenario:
        '東京リージョンの Cloud Run サービス `manual-api`（リビジョン `rev-001`、イメージ `@sha256:a1b2`）が、Direct VPC Egress（専用サブネット `10.50.2.0/26`、`vpc-egress=private-ranges-only`）で検索 VM（`10.50.1.10:8080`）と一般外部の HTTPS API（固定 IP 不要）の両方へ通信している。検索 VM 側の Ingress FW の送信元フィルタとして成立する設定と、このあと `vpc-egress=all-traffic`（Cloud NAT なし）へ変更したときの結果の組み合わせで正しいものはどれか？',
      choices: [
        {
          id: 'A',
          label: 'A',
          text: '検索 VM の Ingress FW は Cloud Run の実行時 SA で許可し、`all-traffic` に変えると検索 VM も外部 API もそのまま通りリビジョンは `rev-001` のまま。',
          correct: false,
          rationale:
            '誤り。3 点すべて誤っています。Direct VPC Egress では宛先 VM の Ingress FW に Cloud Run の SA を指定できず、`all-traffic`＋NAT なしでは一般外部 API が失敗し、`vpc-egress` 変更では新リビジョンが作られます。',
        },
        {
          id: 'B',
          label: 'B',
          text: '検索 VM の Ingress FW は Cloud Run に付けたネットワークタグで許可し、`all-traffic` に変えてもマネージド環境のため NAT なしで外部 API へ出られる。',
          correct: false,
          rationale:
            '誤り。宛先 VM の Ingress FW では Cloud Run のネットワークタグも送信元に指定できません（ネットワークタグを指定できるのは Cloud Run 側の Egress FW のみで、サービスアカウントによる VPC FW 指定は Direct VPC Egress では非対応です）。また `all-traffic` で一般外部へ出るには、別途プロキシなどを置かない一般的な VPC 構成では Public Cloud NAT が必要です。',
        },
        {
          id: 'C',
          label: 'C',
          text: '検索 VM の Ingress FW は Cloud Run 用サブネットの CIDR（`10.50.2.0/26`）で許可する。`vpc-egress=all-traffic` へ変更すると同じ `@sha256:a1b2` イメージのまま新リビジョン（`rev-002`）が作られ、検索 VM 向けは維持される一方、NAT がないため一般外部 API 向けが失敗する。',
          correct: true,
          rationale:
            '正解。宛先 VM の Ingress FW で Cloud Run を許可するにはサブネット CIDR を指定します（だからこそ専用サブネットを分ける設計が重要になります）。また `all-traffic` への変更は Cloud Run 実行設定の変更なので新リビジョンを作り、NAT がないため一般公開 IP 宛ての通信が VPC の出口で止まります。',
        },
        {
          id: 'D',
          label: 'D',
          text: '検索 VM の Ingress FW は Cloud Run 用サブネットの CIDR で許可する。`all-traffic` に変えると外部からの利用者リクエスト（接続①）も VPC ファイアウォールを通るようになり遮断される。',
          correct: false,
          rationale:
            '誤り。`vpc-egress` はあくまで Cloud Run からの「送信（接続②・③）」の設定です。利用者からの「受信（接続①）」は引き続き Google Frontend の Ingress と IAM で処理され、VPC FW は適用されません。',
        },
      ],
      summary:
        'Cloud Run は「受信は VPC の外（Google Frontend の Ingress → IAM）、送信だけ Direct VPC Egress を通じてサブネットへ接続する」非対称な構造です。宛先 VM の Ingress FW にはサブネット CIDR しか使えない点と、新リビジョンを作る変更の境界が核心です。',
    },
    foundationIntro: {
      heading: '受信（Google Frontend）と送信（Direct VPC Egress）が別々の経路を通る構造',
      body: 'Compute Engine の VM は VPC の内部に配置されるため、外部からの受信（Ingress）も外部への送信（Egress）も、同じ VM のネットワークインターフェース（NIC）にある VPC ファイアウォールを通過します。\n一方、Cloud Run は **VPC の外側（Google のマネージド基盤）** で動きます。利用者からのリクエストを受ける **受信側（Google Frontend）** には VPC ファイアウォールが存在せず、Cloud Run 側の **Ingress 設定** と **IAM** で可否を判断します。逆に、Cloud Run のコンテナから社内ネットワークの検索 VM へアクセスするときだけ、**Direct VPC Egress** を通じて VPC サブネットから一時的なプライベート IP を借り、VPC 内へ送信します。\nこの「受信は VPC の外、送信だけ VPC へ接続する非対称な構造」を分けて押さえておくと、Ingress・Egress・NAT・ファイアウォールの役割を混同せずに切り分けられます。',
    },
    deepDiveParagraphs: [
      {
        heading: '受信側（接続①）：Ingress の 3 段階と IAM の 2 段階チェック（VPC FW は対象外）',
        body: '利用者や他サービスから Cloud Run の `*.run.app` へ届く HTTP リクエストは、常に Google Frontend（入口プロキシ）が受けます。**VPC ファイアウォールは Cloud Run の受信には適用されません**。\n代わりに入口で通信経路を制限するのが **Ingress 設定** です。\n・`all`：インターネットを含むすべての経路から受信を許可（既定）。\n・`internal`：**同一プロジェクトの VPC ネットワーク** や一部 Google サービス（Pub/Sub・Eventarc など）からの内部経路のみ許可。別プロジェクトの任意 VPC からのアクセスは内部扱いにならず、外部からアクセスすると条件によって `404` などで拒否されます。\n・`internal-and-cloud-load-balancing`：`internal` に加え、外部アプリケーションロードバランサー（第 6 週）経由も許可。\n\n重要なのは、**`ingress=internal` を通過したあとも、認証が必要なサービスなら IAM（`roles/run.invoker`）のチェックが別途必要になる** 点です。また、外部 IP のない同一プロジェクト VPC 内の VM から `internal` の Cloud Run を呼ぶにはサブネットの PGA が必要です。別の Cloud Run サービスから通常の `*.run.app` URL へ呼ぶ場合（DNS カスタマイズなしの通常構成）も、呼び出し元自体が VPC の外にあるためそのままでは外部経路扱いになります。これを内部経路にするには、呼び出し元で Direct VPC Egress（`all-traffic`）を設定して同一プロジェクトの VPC 経由にし、サブネットの PGA を通す構成（または内部ロードバランサーのプライベート IP 経由）が必要です（呼び出し元が一般の外部サイトへも通信するなら、あわせて Public Cloud NAT も必要になります）。',
      },
      {
        heading: '送信側（接続②：検索 VM 向け・接続③：外部サービス向け）：Direct VPC Egress の 2 モード・FW 制約・IP 容量計算',
        body: 'Cloud Run から VPC 内のプライベート VM などへ通信する現在の推奨方式が **Direct VPC Egress** です（専用の常駐コネクタ VM を管理する旧来の VPC Access Connector と違い、サブネットから直接一時プライベート IP を借りて通信します）。\n・**`private-ranges-only`（既定）**：`10.x` などのプライベート IP 宛て（および DNS 設定時の Google API 用プライベート範囲 `private.googleapis.com` の `199.36.153.8/30` など）だけを VPC へ流し、一般公開 IP の外部 SaaS などは VPC を通らず Google の既定経路で直接外へ出ます。\n・**`all-traffic`**：一般公開 IP 宛ても含め全送信を VPC へ流します。相手先へ固定送信元パブリック IP を提示したいときに使いますが、別途プロキシなどを置かない一般的な VPC 構成では **Public Cloud NAT がないと一般外部サイトへの通信がすべて失敗** します。また `all-traffic` では GCS や Firestore といった Google API 宛ても VPC を通るため、NAT を置かない構成では接続サブネットの PGA を ON にしておかないと Google API 向けも届かなくなります。\n\n実務・試験とも最重要な制約が 2 つあります。\n1. **宛先 VM の Ingress FW では、送信元に Cloud Run のタグや SA を指定できない**：許可できるのは Cloud Run が使う **サブネットの IP 範囲（CIDR）** のみです（ネットワークタグを指定できるのは Cloud Run 側の Egress FW のみ。サービスアカウントによる VPC FW 指定は Direct VPC Egress では非対応）。他部署のサービスや VM と同居させると意図しない通信まで許可されてしまうため、アクセス制御の粒度を保つ目的でも専用サブネットの分離が重要です。\n2. **IP 容量計画（`/26` 枯渇リスク）**：サブネットは最低 `/26`（先頭 2・末尾 2 予約で利用可能 60 個）が必要で、Direct VPC Egress は定常時でもインスタンス数の **2 倍** の IP を消費します。さらに 16 個（`/28`）単位で予約され、スケールダウン後も最大 20 分間保持されるため、設計時は最大同時インスタンス数の 2 倍を見込みます。旧リビジョン 12 台＋新リビジョン 18 台の切り替えでは `(12 + 18) × 2 = 60` 個に達し、16 個単位予約の余裕まで含めると `/26` では枯渇リスクが高くなります。専用サブネットに分ける設計（どのサービスを同居させるか）と、IP 容量の設計（`/25` や `/24` を確保するか）は分けて確認します。',
      },
      {
        heading: 'ネットワーク設定を変えると、新しいリビジョンは作られるか',
        body: 'コンテナイメージ（`@sha256`）と Cloud Run リビジョンの違いを、ネットワーク設定変更の場面でも確認します。\n・**Cloud Run の新リビジョンが作られる変更**（コンテナイメージ `@sha256` は同一のまま、再ビルド不要）：`--vpc-egress` の切り替え（`private-ranges-only` ↔ `all-traffic`）、接続先サブネットの変更、環境変数の変更といったリビジョンテンプレート変更。\n・**Cloud Run の新リビジョンが作られない変更**：VPC 側のファイアウォールルール変更、Public Cloud NAT や静的外部 IP の追加・削除、サブネットの PGA 有効化（なお、Cloud Run 側でも Ingress・IAM・トラフィック配分はサービス単位の設定のため新リビジョンを作りません）。\n障害調査で「昨日から外部 API だけ落ちた」と言われたとき、Cloud Run のリビジョン一覧に新しいリビジョンが増えているか、それとも VPC 側の変更（Cloud Audit Logs の Admin Activity）が起きたかを照合すれば、原因の候補を絞れます。',
        callout:
          '後片付けの注意：Direct VPC Egress を使った Cloud Run を削除した直後は、IP 保持（20 分）とは別に、サブネットの依存関係が解消して削除可能になるまで **1〜2 時間待つ** 場合があります。',
      },
    ],
    decisionCasesTitle: 'Cloud Run × VPC 接続の場面別設計',
    decisionCases: [
      {
        situation: 'VPC 内検索 VM へ接続＋外部 SaaS は固定 IP 不要',
        choice: 'Direct VPC Egress（`vpc-egress=private-ranges-only`）＋用途分離した専用サブネット（必要容量に応じた `/26`〜`/24`）＋検索 VM の Ingress FW にそのサブネット CIDR を許可',
        whyAndTradeoff:
          'Cloud NAT の課金も運用も不要。専用サブネットに分けることで他サービスからの意図しない許可を防ぎ、さらに最大インスタンス数と切り替え時の重複に応じた CIDR サイズを選ぶことで IP 枯渇も防げる。',
      },
      {
        situation: '外部決済 SaaS へ固定送信元 IP の許可リストで接続',
        choice: '`vpc-egress=all-traffic` ＋リージョンに静的外部 IP 手動割り当ての Public Cloud NAT を追加',
        whyAndTradeoff:
          '`private-ranges-only` のままでは外部通信が VPC を通らず NAT IP にならない。`all-traffic` 変更で新リビジョンは 1 つ増える（再ビルド不要）。',
      },
      {
        situation: '社内専用 Cloud Run を同一プロジェクトの特定 VM のみから呼ぶ',
        choice: 'Cloud Run を `ingress=internal` ＋認証必須にし、その VM 専用の SA（他ワークロードが利用できない SA）にだけ `roles/run.invoker` を付与、VM 側サブネットの PGA を ON',
        whyAndTradeoff:
          'VPC FW では Cloud Run 受信を制御できない。`ingress=internal` で同一プロジェクト VPC 等の内部経路に絞り、さらに専用 SA への Invoker 限定で「同一プロジェクトの他リソースからの呼び出し」も防ぐ二段構えにする。',
      },
    ],
    miniQuiz: {
      prompt: 'Direct VPC Egress を使う Cloud Run から社内検索 VM（`tcp:8080`）への通信を、検索 VM 側の Ingress FW で許可するとき、なぜ「Cloud Run 専用サブネットを分ける」設計がセキュリティ面でも重要なのですか？',
      answer:
        '現行仕様では宛先 VM の Ingress FW の送信元に Cloud Run のネットワークタグやサービス ID を指定できず、Cloud Run が使うサブネットの IP 範囲（CIDR）で許可するためです。他部署のサービスや VM とサブネットを共有すると、意図しないワークロードからの通信まで一緒に許可されてしまいます。',
    },
    docLinks: [
      { label: 'Cloud Run Direct VPC Egress（公式）', url: 'https://cloud.google.com/run/docs/configuring/vpc-direct-vpc' },
      { label: 'Cloud Run の Ingress 設定（公式）', url: 'https://cloud.google.com/run/docs/securing/ingress' },
      { label: 'Cloud Run の固定送信元 IP（Cloud NAT 構成）', url: 'https://cloud.google.com/run/docs/configuring/static-outbound-ip' },
    ],
    ankiCardIds: [],
    labPredictionPrompt:
      '`vpc-egress=all-traffic` にした直後（NAT なし）と、その後に Cloud NAT を追加したときの「通信結果」と「リビジョン番号の変化」を予測してみてください。',
    labGuide: WEEK05_LAB_GUIDE,
  },
];
