import { useId, useState, type ReactNode } from 'react';
import { GuidedText } from '../ui/Help';
import { Arrow, Box, Plot, Switch } from './StudyPlot';

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

type TextTone = 'ink' | 'green' | 'bad' | 'muted' | 'blue';

function SubLabel({
  x,
  y,
  children,
  tone = 'muted',
  align = 'middle',
  size = 11,
  bold = false,
  mono = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  tone?: TextTone;
  align?: 'middle' | 'start' | 'end';
  size?: number;
  bold?: boolean;
  mono?: boolean;
}) {
  const fill = tone === 'blue' ? '#1f5f7a' : `var(--${tone})`;
  return (
    <text
      x={x}
      y={y}
      textAnchor={align}
      fill={fill}
      fontSize={size}
      fontWeight={bold ? 680 : 500}
      fontFamily={mono ? MONO : undefined}
    >
      {children}
    </text>
  );
}

function BiArrow({
  d,
  tone = 'green',
  dashed = false,
}: {
  d: string;
  tone?: 'ink' | 'green' | 'bad' | 'muted';
  dashed?: boolean;
}) {
  const startId = useId();
  const endId = useId();
  const color = `var(--${tone})`;
  return (
    <g>
      <defs>
        <marker id={startId} markerWidth="6" markerHeight="6" refX="0.5" refY="3" orient="auto">
          <path d="M6 0L0 3L6 6Z" fill={color} />
        </marker>
        <marker id={endId} markerWidth="6" markerHeight="6" refX="5.5" refY="3" orient="auto">
          <path d="M0 0L6 3L0 6Z" fill={color} />
        </marker>
      </defs>
      <path
        d={d}
        stroke={color}
        strokeWidth="1.8"
        strokeDasharray={dashed ? '5 3' : undefined}
        fill="none"
        markerStart={`url(#${startId})`}
        markerEnd={`url(#${endId})`}
      />
    </g>
  );
}

function UnreachedLine({ d }: { d: string }) {
  return <path d={d} stroke="#8f9e96" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />;
}

function Intro({ children }: { children: string }) {
  return (
    <div className="plot-intro">
      {children
        .split('\n')
        .filter((line) => line.trim().length > 0)
        .map((line, i) => (
          <p key={i}>
            <GuidedText text={line} />
          </p>
        ))}
    </div>
  );
}

/* ============================================================================
 * Part 0: Week 4 往復図からの 2 接続拡張（図 0-1）＋ 4 段階プロトコルと症状（図 0-2）
 * ============================================================================ */
export function Week5ConnectionMapViz() {
  const connMode = useState(0);
  const stageMode = useState(0);

  const cm = connMode[0];
  const cmOk = cm === 0;
  const cmEntryDeny = cm === 1;

  const st = stageMode[0];
  const stOk = st === 0;
  const stTimeout = st === 1;
  const stRefused = st === 2;
  const stHttpDeny = st === 3;

  return (
    <div className="study-plots">
      <Intro>
        {`第 1〜4 週の Cloud Storage や Firestore は Google の管理窓口へ HTTPS と IAM だけで届いたが、社内専用の仮想マシン（**検索 VM**：\`search-vm\`）を自作して置いた瞬間から「住所・経路・門番」というネットワークの仕組みが必要になる。この第 5 週は **Part 1（住所：VPC・CIDR）→ Part 2（経路と門番：ルート・ファイアウォール・IAP）→ Part 3（外向き出口：PGA・NAT）→ Part 4（Cloud Run との接続）** の順で組み立てていく。\nまず第 4 週の「利用者 ⇄ Google Frontend ⇄ Cloud Run」の往復図を出発点にする。利用者から検索 VM まで 1 本のパイプが貫通するのではなく、**2 つの独立した往復通信**が動く。入口側（接続①）の Google Frontend では **Ingress（Cloud Run の入口で許可する接続元経路の制限。Part 2 の VM 向けファイアウォールの Ingress とは別物）** と IAM を審査し、接続②が失敗すると利用者へは **\`502\` / \`504\`（中継先からの応答失敗・タイムアウト）** が返る。`}
      </Intro>

      <Plot
        question="2 つの往復のどこで止まると、ログと応答はどう変わる？"
        height={292}
        controls={
          <Switch
            label="検証する条件"
            state={connMode}
            choices={['両方とも正常', '入口で拒否', '検索 VM へ届かず']}
          />
        }
        description={
          cmOk
            ? '接続①（利用者⇄Google Frontend⇄Cloud Run）と接続②（Cloud Run⇄検索VM）の2つの独立した往復が成立し、利用者に200 OKが返る。'
            : cmEntryDeny
              ? '接続①のGoogle Frontend（入口）でIAM拒否（403）またはIngress拒否（404）となり、Cloud Runのstdoutは0件、接続②も始まらない。'
              : '接続①は通過してCloud Runが動きstdoutに記録が残るが、接続②（検索VMへの往復）が未到達となり、利用者へは入口経由で502/504が返る。'
        }
        caption={
          <GuidedText
            text={
              cmOk
                ? '縦の往復（接続①：入口プロキシ）と横の往復（接続②：社内ネットワーク）は別物です。Cloud Run が検索結果を受け取ってから、入口経由で利用者へ 200 を返します。'
                : cmEntryDeny
                  ? '接続①の入口で止まると（IAM 権限不足なら 403、Ingress 制限なら 404）コンテナは動かず stdout は 0 件です。社内ネットワークや検索 VM を調べても原因は見つかりません。'
                  : 'stdout に記録がある時点で接続①（入口の Ingress・IAM）は通過済みです。失敗しているのは横方向の接続②なので、IAM を増やしても直りません。'
            }
          />
        }
      >
        {/* Column labels */}
        <SubLabel x={88} y={16} tone="ink" size={10.5} bold>
          接続①（入口の往復）
        </SubLabel>
        <SubLabel x={228} y={178} tone={cmEntryDeny ? 'muted' : 'ink'} size={10.5} bold>
          接続②（社内の往復）
        </SubLabel>

        {/* User */}
        <Box
          x={14}
          y={24}
          w={148}
          h={46}
          label="利用者"
          detail={cmOk ? '✓ 受信：200 OK' : cmEntryDeny ? '× 受信：403 / 404' : '× 受信：502 / 504'}
          tone={cmOk ? 'green' : 'bad'}
        />

        {/* User <-> GFE */}
        <Arrow d="M72 70 V108" tone="ink" />
        <Arrow d="M104 108 V70" tone={cmOk ? 'green' : 'bad'} dashed />
        <SubLabel x={64} y={93} align="end" size={10} tone="muted">
          依頼
        </SubLabel>
        <SubLabel x={112} y={93} align="start" size={10} tone={cmOk ? 'green' : 'bad'}>
          応答
        </SubLabel>

        {/* Google Frontend */}
        <Box
          x={14}
          y={108}
          w={148}
          h={48}
          label="Google Frontend"
          detail={cmEntryDeny ? '× Ingress / IAM 拒否' : '✓ Ingress・IAM 通過'}
          tone={cmEntryDeny ? 'bad' : 'ink'}
        />

        {/* GFE <-> Cloud Run */}
        {cmEntryDeny ? (
          <UnreachedLine d="M88 156 V196" />
        ) : (
          <>
            <Arrow d="M72 156 V196" tone="ink" />
            <Arrow d="M104 196 V156" tone={cmOk ? 'green' : 'bad'} dashed />
          </>
        )}

        {/* Cloud Run */}
        <Box
          x={14}
          y={196}
          w={148}
          h={56}
          label="Cloud Run"
          detail={cmEntryDeny ? 'stdout：0 件' : cmOk ? '✓ stdout：記録あり' : 'stdout：接続② 失敗'}
          tone={cmEntryDeny ? 'muted' : 'ink'}
        />

        {/* Horizontal Connection 2: Cloud Run <-> Search VM */}
        {cmEntryDeny ? (
          <UnreachedLine d="M162 224 H214" />
        ) : cmOk ? (
          <>
            <Arrow d="M162 214 H214" tone="ink" />
            <Arrow d="M214 236 H162" tone="green" dashed />
            <SubLabel x={188} y={208} size={9.5} tone="muted">
              検索
            </SubLabel>
            <SubLabel x={188} y={248} size={9.5} tone="green">
              結果
            </SubLabel>
          </>
        ) : (
          <>
            <Arrow d="M162 224 H214" tone="bad" />
            <SubLabel x={188} y={216} size={9.5} tone="bad" bold>
              × 遮断
            </SubLabel>
          </>
        )}

        {/* Search VM */}
        <Box
          x={214}
          y={196}
          w={114}
          h={56}
          label="検索 VM"
          detail={cmEntryDeny ? '未到達' : cmOk ? '✓ 検索応答' : '× 未到達'}
          tone={cmEntryDeny ? 'muted' : cmOk ? 'ink' : 'bad'}
        />

        <SubLabel x={170} y={276} size={10.5} tone="muted">
          Cloud Run は接続①では受信側、接続②では送信側へ立場が変わる
        </SubLabel>
      </Plot>

      <Intro>
        {`では、1 台のコンピューターが別のコンピューター上のアプリへ繋がるとき、裏では何が起きているのか。手元の PC で \`localhost:8000\` と \`localhost:8080\` を見分けるように、通信先は **IP アドレス（コンピューターの住所）** と **ポート番号（アプリごとの受付番号：HTTPS は \`443\`、検索アプリは \`8080\`、SSH は \`22\`）** の組で指定し、送信側も返事を受け取るための **一時ポート** を使う。\n通信データ（**パケット**）が相手の **OS（VM 内で動く基本ソフト）** やアプリへ届くまでは、**① DNS（電話帳）→ ② TCP（回線接続）→ ③ TLS（暗号化）→ ④ HTTP（会話）** の 4 段階が順に動く（HTTPS は HTTP の会話に TLS の暗号化を被せたもの）。社内専用ネットワーク（**VPC**、Part 1 で詳述）の **FW（ファイアウォール＝通信の門番）** や **ルート／NAT**（Part 2〜3）で静かに捨てられると「接続タイムアウト」、OS まで届いて待ち受けがないと **TCP RST（即座の拒否合図＝\`Connection refused\`）** が返る。`}
      </Intro>

      <Plot
        question="どの段階で止まると、どんな症状が見える？"
        height={328}
        controls={
          <Switch
            label="止まる場所"
            state={stageMode}
            choices={['すべて通過', '経路・FW で破棄', 'ポート未待ち受け', '入口で権限不足']}
          />
        }
        description={
          stOk
            ? 'DNS、TCP、TLS、HTTPの4段階がすべて通過し、200 OKが返る。'
            : stTimeout
              ? 'DNSは成功するが、TCPの段でパケットが破棄され無応答のまま接続タイムアウト。TLSとHTTPは未到達。'
              : stRefused
                ? 'DNS通過後、宛先OSまで届いたが指定ポートに待ち受けがなく、即座にTCP RSTで接続拒否。TLSとHTTPは未到達。'
                : 'DNS、TCP、TLSまで成功したうえで、HTTPの段で入口プロキシやアプリから403または404が返る。'
        }
        caption={
          <GuidedText
            text={
              stOk
                ? '名前解決 → 回線接続 → 暗号化 → 会話の 4 段階がすべて通ると 200 OK が返ります。'
                : stTimeout
                  ? '途中でパケットが静かに捨てられると返事が来ず「接続タイムアウト」になります。ルート不足・NAT 不足・VPC ファイアウォール破棄が最有力です（OS 側 FW の無応答破棄でも同様）。'
                  : stRefused
                    ? '宛先コンピューターの OS までは届いたのに、指定ポートでアプリが待っていない（または OS 側が明示拒否した）ため即座に TCP RST（Connection refused）が返ります。'
                    : 'HTTP 403 や 404 が返った時点で、DNS と TCP 接続までは Google Frontend へ届いています。調べるべきは VPC 内の経路や FW ではなく、入口の Ingress（接続元制限）・IAM やアプリです。'
            }
          />
        }
      >
        {/* 1. DNS */}
        <Box
          x={26}
          y={12}
          w={288}
          h={52}
          label="1. DNS（名前解決）"
          detail="✓ 名前 → IP アドレスへ変換"
          tone="ink"
        />
        <Arrow d="M170 64 V92" tone={stTimeout || stRefused ? 'bad' : 'ink'} />

        {/* 2. TCP */}
        <Box
          x={26}
          y={92}
          w={288}
          h={56}
          label={stTimeout ? '2. TCP：接続タイムアウト' : stRefused ? '2. TCP：接続拒否（RST）' : '2. TCP（回線接続）'}
          detail={
            stTimeout
              ? '× 無応答（経路不在・FW 破棄）'
              : stRefused
                ? '× OS 到達・ポート未待ち受け'
                : '✓ 送信元 IP:一時ポート → 宛先 IP:ポート'
          }
          tone={stTimeout || stRefused ? 'bad' : 'ink'}
        />

        {stTimeout || stRefused ? (
          <UnreachedLine d="M170 148 V176" />
        ) : (
          <Arrow d="M170 148 V176" tone="ink" />
        )}

        {/* 3. TLS */}
        <Box
          x={26}
          y={176}
          w={288}
          h={52}
          label={stTimeout || stRefused ? '3. TLS（未到達）' : '3. TLS（暗号化）'}
          detail={stTimeout || stRefused ? '下位層で停止' : '✓ HTTPS の暗号化を確立'}
          tone={stTimeout || stRefused ? 'muted' : 'ink'}
        />

        {stTimeout || stRefused ? (
          <UnreachedLine d="M170 228 V256" />
        ) : (
          <Arrow d="M170 228 V256" tone={stHttpDeny ? 'bad' : 'ink'} />
        )}

        {/* 4. HTTP */}
        <Box
          x={26}
          y={256}
          w={288}
          h={56}
          label={
            stOk
              ? '4. HTTP（会話）'
              : stHttpDeny
                ? '4. HTTP（会話）'
                : '4. HTTP（未到達）'
          }
          detail={
            stOk
              ? '✓ 200 OK（リクエスト到達・正常応答）'
              : stHttpDeny
                ? '× 403 / 404（回線成立・入口かアプリで拒否）'
                : 'リクエスト未送信'
          }
          tone={stOk ? 'green' : stHttpDeny ? 'bad' : 'muted'}
        />
      </Plot>
    </div>
  );
}

/* ============================================================================
 * Part 1: グローバル VPC（図 1-1）＋ CIDR 2 分割数直線（図 1-2）＋ 予約 4 IP と境界拡張（図 1-3）
 * ============================================================================ */
export function VpcSubnetCidrViz() {
  const mode = useState(0);
  const splitMode = useState(2);
  const expandMode = useState(0);

  const isAuto = mode[0] === 1;
  const sp = splitMode[0];
  const isEx2 = expandMode[0] === 1;

  return (
    <div className="study-plots">
      <Intro>
        {`検索 VM をインターネットに公開せず社内専用で置くための敷地が **VPC（仮想ネットワーク）**、その中にリージョン単位で切る住所区画が **サブネット** だ（1 つのサブネットはリージョン内のすべての **ゾーン＝物理データセンター単位** にまたがる）。GCP の VPC は **グローバル** な入れ物なので、同じ VPC 内の東京と米国のサブネット同士は **VPN（拠点間を暗号化して繋ぐ専用回線）** なしで直接つながる（ただし宛先 VM 側のファイアウォール許可は必要）。\nここで気をつけたいのが住所の重複だ。住所範囲の後ろに付く \`/数字\` は **数字が小さいほど広い範囲** を表す（詳しい 2 分割の仕組みは次の図 1-2 で見る）。全リージョンへ広い \`10.128.0.0/9\` を自動割当する **自動モード** は既存の **オンプレミス（自社データセンター）** の \`10.128.0.0/16\` を丸ごと含んで衝突しやすいため、計画設計する本番環境では **カスタムモード** が推奨される。`}
      </Intro>

      <Plot
        question="自動モードとカスタムモードで、社内網と繋ぐとき何が起きる？"
        height={306}
        controls={<Switch label="VPC モード" state={mode} choices={['カスタムモード', '自動モード']} />}
        description={
          isAuto
            ? '自動モードVPCは全リージョンに10.128.0.0/9から自動割当するため、オンプレミス社内網10.128.0.0/16とアドレス範囲が衝突する。'
            : 'カスタムモードVPCは東京10.10.0.0/24と米国10.10.10.0/24を計画配置し、リージョン間は自動ルートでVPN不要、オンプレミス10.128.0.0/16とも非重複で接続できる。'
        }
        caption={
          <GuidedText
            text={
              isAuto
                ? '自動モードは全リージョンへ 10.128.0.0/9 を自動生成します。オンプレミス社内網（10.128.0.0/16）と番地が重なるため接続時に衝突します。'
                : '同じグローバル VPC の東京と米国は自動サブネットルートで直接届きます（宛先 FW の許可は必要）。10.10.x.x で計画しておけばオンプレミスとも衝突しません。'
            }
          />
        }
      >
        {/* Global VPC crisp dashed boundary */}
        <rect
          x={10}
          y={10}
          width={320}
          height={186}
          rx={12}
          fill="#fbfdfb"
          stroke={isAuto ? 'var(--bad)' : '#8c9d95'}
          strokeWidth={1.4}
          strokeDasharray="5 4"
        />
        <SubLabel x={24} y={29} align="start" size={11} bold tone={isAuto ? 'bad' : 'ink'}>
          {isAuto ? 'VPC（グローバル・自動モード）' : 'VPC（グローバル・カスタムモード）'}
        </SubLabel>

        {/* Tokyo & US Subnets */}
        <Box
          x={20}
          y={46}
          w={130}
          h={58}
          label="東京サブネット"
          detail={isAuto ? '10.128.0.0/20' : '10.10.0.0/24'}
          tone={isAuto ? 'bad' : 'ink'}
        />
        <Box
          x={190}
          y={46}
          w={130}
          h={58}
          label="米国サブネット"
          detail={isAuto ? '10.146.0.0/20' : '10.10.10.0/24'}
          tone="ink"
        />

        {/* Inter-region automatic route */}
        <BiArrow d="M150 75 H190" tone="green" />
        <SubLabel x={170} y={128} size={10.5} tone="green" bold>
          リージョン間：自動ルートで直接通信（VPN 不要）
        </SubLabel>
        <SubLabel x={170} y={145} size={10} tone="muted">
          各サブネットはリージョン内の全ゾーンにまたがる
        </SubLabel>
        <SubLabel x={170} y={162} size={10} tone="muted">
          ※ カスタム VPC では宛先 VM の FW 許可が必要
        </SubLabel>

        {/* Future On-prem link */}
        {isAuto ? (
          <>
            <Arrow d="M90 196 V232" tone="bad" />
            <SubLabel x={102} y={219} align="start" size={10.5} bold tone="bad">
              × 10.128.0.0/9 が重複
            </SubLabel>
          </>
        ) : (
          <>
            <BiArrow d="M170 196 V232" tone="green" dashed />
            <SubLabel x={182} y={219} align="start" size={10} bold tone="green">
              ✓ 非重複（将来接続可）
            </SubLabel>
          </>
        )}

        <Box
          x={40}
          y={232}
          w={260}
          h={54}
          label="オンプレミス社内網"
          detail="10.128.0.0/16"
          tone={isAuto ? 'bad' : 'ink'}
        />
      </Plot>

      <Intro>
        {`VPC の中で使う \`10.x.x.x\` などは **プライベート IP（社内専用の内線住所）** といい、インターネット上の公開住所である **パブリック IP** とは区別される。IPv4 はドットで区切った 4 つの数値（**オクテット**：各 8 ビット \`0〜255\`）＝計 32 ビットで、後ろに付く **\`/N\`（CIDR 表記）** は「先頭 N ビットを固定し、残り \`32 - N\` ビットを区画内で配る」という意味だ。\n固定するビットを 1 つ増やすたびに、1 区画の広さはちょうど **半分** になる。下の数直線で見ると、\`/25\` の開始番地が \`.0\` と \`.128\` の 2 通りしか存在しない理由が一目で分かる。`}
      </Intro>

      <Plot
        question="/24 を 1 ビットずつ区切ると、アドレス範囲はどう割れる？"
        height={246}
        controls={
          <Switch
            label="区切るサイズ"
            state={splitMode}
            choices={['/24（256 個）', '/25（128 個×2）', '/26（64 個×4）']}
          />
        }
        description={
          sp === 0
            ? '10.50.1.0/24は.0から.255まで256個の1区画。'
            : sp === 1
              ? '/25は1ビット増やして半分に分割され、.0〜.127と.128〜.255の128個×2区画になる。'
              : '/26はさらに半分に分割され、.0〜.63、.64〜.127、.128〜.191、.192〜.255の64個×4区画になる。'
        }
        caption={
          <GuidedText
            text={
              sp === 0
                ? '上位 24 ビット（10.50.1 まで）を固定し、最後の 8 ビット（2⁸＝256 個）を使う区画です。'
                : sp === 1
                  ? '固定を 1 ビット増やすと半分に分かれます。開始番地は 128 の倍数（.0 か .128）に固定されるため、.64/25 や .192/25 という区画は存在しません。'
                  : 'さらに 1 ビット増やすと 64 個×4 区画になります。例えば検索 VM の 10.50.1.10 は一番左の .0〜.63（/26）に含まれます。'
            }
          />
        }
      >
        <SubLabel x={170} y={20} size={11} bold tone="ink" mono>
          10.50.1.0 〜 10.50.1.255 の 2 分割構造
        </SubLabel>

        {/* Aligned scale ticks */}
        <SubLabel x={16} y={38} align="start" size={9.5} tone="muted" mono>.0</SubLabel>
        <SubLabel x={94} y={38} align="middle" size={9.5} tone="muted" mono>.64</SubLabel>
        <SubLabel x={170} y={38} align="middle" size={9.5} tone="muted" mono>.128</SubLabel>
        <SubLabel x={248} y={38} align="middle" size={9.5} tone="muted" mono>.192</SubLabel>
        <SubLabel x={324} y={38} align="end" size={9.5} tone="muted" mono>.255</SubLabel>

        {/* Row 1: /24 */}
        <rect
          x={16}
          y={46}
          width={308}
          height={42}
          rx={7}
          fill={sp === 0 ? '#d1f4df' : 'white'}
          stroke={sp === 0 ? 'var(--green)' : '#8c9d95'}
          strokeWidth={sp === 0 ? 1.8 : 1.2}
        />
        <SubLabel x={170} y={64} size={12} bold tone={sp === 0 ? 'green' : 'ink'} mono>
          /24（256 個）
        </SubLabel>
        <SubLabel x={170} y={80} size={10} tone={sp === 0 ? 'green' : 'muted'} mono>
          .0 〜 .255
        </SubLabel>

        {/* Row 2: /25 x 2 */}
        {[
          [16, '.0 〜 .127'],
          [172, '.128 〜 .255'],
        ].map(([rx, txt]) => (
          <g key={txt as string}>
            <rect
              x={rx as number}
              y={104}
              width={152}
              height={44}
              rx={7}
              fill={sp === 1 ? '#d1f4df' : 'white'}
              stroke={sp === 1 ? 'var(--green)' : '#8c9d95'}
              strokeWidth={sp === 1 ? 1.8 : 1.2}
            />
            <SubLabel x={(rx as number) + 76} y={122} size={11.5} bold tone={sp === 1 ? 'green' : 'ink'} mono>
              /25（128 個）
            </SubLabel>
            <SubLabel x={(rx as number) + 76} y={138} size={9.5} tone={sp === 1 ? 'green' : 'muted'} mono>
              {txt}
            </SubLabel>
          </g>
        ))}

        {/* Row 3: /26 x 4 */}
        {[
          [16, '.0〜.63'],
          [94, '.64〜.127'],
          [172, '.128〜.191'],
          [250, '.192〜.255'],
        ].map(([rx, txt], idx) => {
          const isTarget = sp === 2 && idx === 0;
          return (
            <g key={txt as string}>
              <rect
                x={rx as number}
                y={164}
                width={74}
                height={46}
                rx={7}
                fill={isTarget ? '#d1f4df' : 'white'}
                stroke={isTarget ? 'var(--green)' : sp === 2 ? 'var(--ink)' : '#8c9d95'}
                strokeWidth={isTarget ? 1.8 : 1.2}
              />
              <SubLabel x={(rx as number) + 37} y={182} size={10.5} bold tone={isTarget ? 'green' : 'ink'} mono>
                /26 (64)
              </SubLabel>
              <SubLabel x={(rx as number) + 37} y={199} size={8.8} tone={isTarget ? 'green' : 'muted'} mono>
                {txt}
              </SubLabel>
              {isTarget && (
                <SubLabel x={(rx as number) + 37} y={228} size={9.5} bold tone="green" mono>
                  ↑ .10 はここ
                </SubLabel>
              )}
            </g>
          );
        })}

        {sp === 2 ? (
          <SubLabel x={212} y={228} size={9.5} tone="muted">
            各 /26 は 64 個ずつ（4 等分）
          </SubLabel>
        ) : (
          <SubLabel x={170} y={228} size={10} tone="muted">
            1 ビット増やすごとに幅は半分になり、境界の位置は固定される
          </SubLabel>
        )}
      </Plot>

      <Intro>
        {`この 2 分割の仕組みを頭に入れたうえで、GCP サブネットの 2 つの実務ルールを見る。1 つ目は、サブネットの主範囲（**プライマリ IPv4 範囲**）ではサイズを問わず **先頭 2 個（ネットワーク・デフォルトゲートウェイ）と末尾 2 個（Google 将来予約・ブロードキャスト）の計 4 個が予約される** こと（GKE 等で追加する **セカンダリ範囲** にはない）。2 つ目は、無停止で広げる操作（拡張）はさきほどの 2 分割境界へ揃うため、**右隣が空いていても左隣と合体して衝突する場合がある** ことだ（縮小は不可）。`}
      </Intro>

      <Plot
        question="サブネットを 1 段階広げると、どちらの隣と合体する？"
        height={296}
        controls={
          <Switch
            label="拡張を試す対象"
            state={expandMode}
            choices={['10.10.0.0/24 → /23', '10.10.1.192/26 → /25']}
          />
        }
        description={
          isEx2
            ? '対象B（.192〜.255/26）を/25へ広げると2分割境界に従い左隣のA（.128〜.191/26、使用中）と合体して衝突するため拡張不可。先頭2個(.192/.193)と末尾2個(.254/.255)が予約され利用可能は60個。'
            : '対象（10.10.0.0/24）を/23へ広げると2分割境界（第3オクテット偶数）に従い右隣の空き（10.10.1.0/24）を取り込んで10.10.0.0/23へ無停止拡張できる。先頭2個(.0/.1)と末尾2個(.254/.255)が予約され利用可能は252個。'
        }
        caption={
          <GuidedText
            text={
              isEx2
                ? '予約 4 IP は .192・.193・.254・.255（利用可能 60 個）。.192/26 を含む /25 は左側の .128/25 なので使用中 A と衝突します。空き領域へ新規サブネットを作って移行します。'
                : '予約 4 IP は .0・.1・.254・.255（利用可能 252 個）。第 3 オクテットが偶数の .0/24 は 2 分割境界上、右側の空き .1/24 と組んで .0/23 へそのまま拡張できます。'
            }
          />
        }
      >
        <SubLabel x={170} y={18} size={10.5} bold tone="ink">
          隣接アドレス空間の並び（左 → 右へ増加）
        </SubLabel>

        {isEx2 ? (
          <>
            <Box x={14} y={28} w={116} h={46} label="左隣 A" detail="使用中 .128〜.191" tone="bad" />
            <Box x={136} y={28} w={118} h={46} label="対象 B" detail=".192〜.255 /26" tone="ink" />
            <Box x={260} y={28} w={66} h={46} label="右隣" detail="空き" tone="muted" />
            {/* Left-span bracket showing collision */}
            <path d="M18 82 V90 H250 V82" fill="none" stroke="var(--bad)" strokeWidth={1.8} />
            <SubLabel x={134} y={107} size={10.5} bold tone="bad">
              × B を含む /25 ＝ .128/25（左の A と衝突）
            </SubLabel>
          </>
        ) : (
          <>
            <Box x={14} y={28} w={146} h={46} label="対象 .0/24" detail="10.10.0.0/24 使用中" tone="ink" />
            <Box x={166} y={28} w={160} h={46} label="右隣 .1/24" detail="10.10.1.0/24 空き" tone="muted" />
            {/* Right-span bracket showing valid expansion */}
            <path d="M18 82 V90 H322 V82" fill="none" stroke="var(--green)" strokeWidth={1.8} />
            <SubLabel x={170} y={107} size={10.5} bold tone="green">
              ✓ 偶数 .0/24 なので右隣 .1/24 と合体可
            </SubLabel>
          </>
        )}

        {/* Visual connector to breakdown */}
        <line x1={170} y1={115} x2={170} y2={127} stroke="#8c9d95" strokeWidth={1.2} strokeDasharray="2 2" />

        {/* Reservation breakdown */}
        <SubLabel x={170} y={140} size={10.5} bold tone="ink">
          {isEx2 ? '対象 B（.192/26）の内訳（予約 4 IP）' : '対象（.0/24）の内訳（予約 4 IP）'}
        </SubLabel>

        <rect x={14} y={150} width={72} height={50} rx={7} fill="#f7faf8" stroke="#8c9d95" strokeWidth={1.2} />
        <SubLabel x={50} y={171} size={9.5} bold tone="ink" mono>
          {isEx2 ? '.192 / .193' : '.0 / .1'}
        </SubLabel>
        <SubLabel x={50} y={187} size={9} tone="muted">
          先頭 2 予約
        </SubLabel>

        <Box
          x={92}
          y={150}
          w={156}
          h={50}
          label={isEx2 ? '利用可能 60 個' : '利用可能 252 個'}
          detail={isEx2 ? '.194 〜 .253' : '.2 〜 .253'}
          tone="ink"
        />

        <rect x={254} y={150} width={72} height={50} rx={7} fill="#f7faf8" stroke="#8c9d95" strokeWidth={1.2} />
        <SubLabel x={290} y={171} size={9.5} bold tone="ink" mono>
          .254 / .255
        </SubLabel>
        <SubLabel x={290} y={187} size={9} tone="muted">
          末尾 2 予約
        </SubLabel>

        {/* Verdict */}
        <Box
          x={14}
          y={224}
          w={312}
          h={52}
          label={isEx2 ? '× /25 へ拡張不可（新サブネットへ移行）' : '✓ 10.10.0.0/23 へ無停止拡張可'}
          detail={
            isEx2
              ? '境界上 .192/25 は存在せず左と衝突（縮小不可）'
              : '縮小は不可 ／ 予約 4 IP はプライマリ範囲のみ'
          }
          tone={isEx2 ? 'bad' : 'green'}
        />
      </Plot>
    </div>
  );
}

/* ============================================================================
 * Part 2: ルート最長一致（図 2-1）＋ NIC 分散ステートフル FW（図 2-2）＋ IAP 4 関所（図 2-3）
 * ============================================================================ */
export function RouteFirewallStatefulViz() {
  const routeMode = useState(0);
  const fwMode = useState(0);
  const iapMode = useState(0);

  const isNarrow = routeMode[0] === 0;
  const fw = fwMode[0];
  const fwTieDeny = fw === 0;
  const fwAllow = fw === 1;
  const fwReverse = fw === 2;

  const iap = iapMode[0];
  const iapOk = iap === 0;
  const iapNoIam = iap === 1;
  const iapNoFw = iap === 2;
  const iapNoSshd = iap === 3;

  return (
    <div className="study-plots">
      <Intro>
        {`住所が決まったら、次は「パケットをどの道へ送るか（**ルート**）」と「通してよいか（**VPC ファイアウォール**）」を区別する。この 2 つは判定ルールがまったく別物だ。\nまず **ルート** は郵便局の仕分けと同じ。「東京都全域 → A 便」と「東京都港区 → B 便」の両方に一致するとき、優先度番号より先に **より狭い範囲（最長プレフィックス一致）** が選ばれる。`}
      </Intro>

      <Plot
        question="広い /16（優先度 100・高）と狭い /24（優先度 500・低）、どちらへ進む？"
        height={284}
        controls={
          <Switch
            label="宛先 IP アドレス"
            state={routeMode}
            choices={['192.168.10.25', '192.168.20.25']}
          />
        }
        description={
          isNarrow
            ? '宛先192.168.10.25は広い/16（優先度100・高）と狭い/24（優先度500・低）の両方に含まれるが、最長プレフィックス一致により狭い/24が勝ち転送先Bへ送られる。'
            : '宛先192.168.20.25は/24に含まれず/16のみ一致するため、転送先Aへ送られる。'
        }
        caption={
          <GuidedText
            text={
              isNarrow
                ? '優先度は番号が小さい方が高い（100 ＞ 500）ですが、ルートではそれより先に「より狭い範囲（最長プレフィックス一致）」が勝ちます。優先度番号で比べるのは同じ広さのときだけです。'
                : '192.168.20.25 は狭い /24 の外にあるため、広い /16（ルート X）だけが一致して転送先 A へ進みます。'
            }
          />
        }
      >
        <SubLabel x={170} y={16} size={10} bold tone="muted">
          優先度は番号が小さいほど高い（100 の方が 500 より高優先）
        </SubLabel>

        {/* Outer /16 */}
        <rect
          x={14}
          y={26}
          width={312}
          height={142}
          rx={10}
          fill={!isNarrow ? '#edf8f1' : 'white'}
          stroke={!isNarrow ? 'var(--green)' : 'var(--ink)'}
          strokeWidth={!isNarrow ? 1.8 : 1.2}
        />
        <SubLabel x={24} y={46} align="start" size={10.5} bold tone={!isNarrow ? 'green' : 'ink'} mono>
          ルート X：192.168.0.0/16 (優先度 100・高)
        </SubLabel>

        {/* Inner /24 */}
        <rect
          x={28}
          y={60}
          width={284}
          height={64}
          rx={8}
          fill={isNarrow ? '#d1f4df' : '#f7faf8'}
          stroke={isNarrow ? 'var(--green)' : '#8c9d95'}
          strokeWidth={isNarrow ? 1.8 : 1.2}
        />
        <SubLabel x={38} y={79} align="start" size={10.5} bold tone={isNarrow ? 'green' : 'muted'} mono>
          ルート Y：192.168.10.0/24 (優先度 500・低)
        </SubLabel>

        {/* Destination pin */}
        {isNarrow ? (
          <g>
            <rect x={44} y={90} width={174} height={24} rx={6} fill="white" stroke="var(--green)" strokeWidth={1.4} />
            <SubLabel x={131} y={106} size={10.5} bold tone="green" mono>
              宛先：192.168.10.25
            </SubLabel>
          </g>
        ) : (
          <g>
            <rect x={44} y={134} width={174} height={24} rx={6} fill="white" stroke="var(--green)" strokeWidth={1.4} />
            <SubLabel x={131} y={150} size={10.5} bold tone="green" mono>
              宛先：192.168.20.25
            </SubLabel>
          </g>
        )}

        {/* Arrows to Next Hops */}
        {isNarrow ? (
          <>
            <UnreachedLine d="M88 168 V212" />
            <Arrow d="M252 124 V212" tone="green" />
            <SubLabel x={242} y={194} align="end" size={10} bold tone="green">
              最長一致が先
            </SubLabel>
          </>
        ) : (
          <>
            <Arrow d="M88 168 V212" tone="green" />
            <UnreachedLine d="M252 124 V212" />
            <SubLabel x={98} y={194} align="start" size={10} bold tone="green">
              /16 一致
            </SubLabel>
          </>
        )}

        <Box
          x={14}
          y={212}
          w={148}
          h={54}
          label={!isNarrow ? '✓ 転送先 A' : '転送先 A'}
          detail={!isNarrow ? '/16 を採用' : '不採用'}
          tone={!isNarrow ? 'green' : 'muted'}
        />
        <Box
          x={178}
          y={212}
          w={148}
          h={54}
          label={isNarrow ? '✓ 転送先 B' : '転送先 B'}
          detail={isNarrow ? '/24 を採用' : '不一致'}
          tone={isNarrow ? 'green' : 'muted'}
        />
      </Plot>

      <Intro>
        {`次に **VPC ファイアウォール**。これはネットワーク中央の壁ではなく、**各 VM のネットワーク口（NIC）ごと**に立つ門番だ。通信の向きは **Ingress（入ってくる受信。Part 0・4 の Cloud Run の Ingress とは別物）** と **Egress（出ていく送信）** に分かれ、ルール対象は IP 範囲のほか **ネットワークタグ（\`tag: app\` のように VM へ貼る識別ラベル）** でも指定できる。\n判定は最長一致ではなく **優先度番号（小さい方が先勝ち、同順位なら DENY 勝ち）** で決まり、最下層（優先度 \`65535\`）に「Ingress 全拒否・Egress 全許可」の暗黙ルールがある。また門番は **ステートフル（通話中を記憶する）** なので、一度許可した往路の返答は逆方向ルールなしで戻るが、相手からの新規接続は別審査になる。`}
      </Intro>

      <Plot
        question="ルールの優先度や送信方向を変えると、どこで止まる？"
        height={314}
        controls={
          <Switch
            label="評価する条件"
            state={fwMode}
            choices={['優先度 1000 同士', 'DENY を 1200 に変更', 'VM-B から新規 :8080']}
          />
        }
        description={
          fwTieDeny
            ? 'VM-AからVM-Bの8080番への通信。VM-BのNICで優先度1000のALLOWとDENYが同時一致し、同順位はDENYが勝つため破棄される。'
            : fwAllow
              ? 'DENYを1200へ下げたため優先度1000のALLOWが勝ち8080番へ到達。反転した復路の応答はステートフル追跡によりVM-Aの暗黙Ingress Denyにかかわらず自動許可される。'
              : 'VM-BからVM-Aの8080番へ新規接続を開始すると、既存接続の応答ではないためVM-AのNICで暗黙Ingress Deny（65535）により遮断される。'
        }
        caption={
          <GuidedText
            text={
              fwTieDeny
                ? 'ファイアウォールでは送信元範囲の狭さに関係なく優先度番号（小さいほど高優先）で決まり、同順位は必ず DENY が勝ちます。パケットは静かに捨てられるため接続タイムアウトになります。'
                : fwAllow
                  ? '優先度 1000 の ALLOW が 1200 の DENY より先に一致して到達します。復路（IP とポートが反転した応答）はステートフル追跡で自動許可されるため、VM-A 側に Ingress ルールは不要です。'
                  : '同じ 8080 番宛てでも、相手から新しく始めた接続は追跡対象外です。VM-A 側の暗黙 Ingress Deny（優先度 65535）で遮断されます。'
            }
          />
        }
      >
        {/* VM-A */}
        <Box
          x={14}
          y={12}
          w={312}
          h={58}
          label="VM-A（10.10.1.5 ／ tag: app）"
          detail={
            fwReverse
              ? '× Ingress 暗黙 Deny（65535）で新規接続を遮断'
              : fwAllow
                ? 'Egress 暗黙 Allow ／ 復路は追跡応答で自動許可'
                : 'Egress 暗黙 Allow（VM-A の出口は通過）'
          }
          tone={fwReverse ? 'bad' : 'ink'}
        />

        {/* Middle arrows */}
        {fwTieDeny && (
          <>
            <Arrow d="M170 70 V140" tone="bad" />
            <SubLabel x={182} y={108} align="start" size={10} mono tone="ink">
              .5:51234 → .6:8080
            </SubLabel>
            <SubLabel x={182} y={128} align="start" size={9.5} bold tone="bad">
              NIC 入口で審査 → 破棄
            </SubLabel>
          </>
        )}

        {fwAllow && (
          <>
            <Arrow d="M108 70 V140" tone="ink" />
            <SubLabel x={100} y={104} align="end" size={9.5} mono tone="ink">
              往 .5:51234
            </SubLabel>
            <SubLabel x={100} y={118} align="end" size={9.5} mono tone="ink">
              → .6:8080
            </SubLabel>

            <Arrow d="M232 140 V70" tone="green" dashed />
            <SubLabel x={240} y={104} align="start" size={9.5} mono tone="green">
              復 .6:8080
            </SubLabel>
            <SubLabel x={240} y={118} align="start" size={9.5} mono tone="green">
              → .5:51234
            </SubLabel>
          </>
        )}

        {fwReverse && (
          <>
            <Arrow d="M170 140 V70" tone="bad" />
            <SubLabel x={182} y={103} align="start" size={10} mono tone="bad">
              新規 .6:53000 → .5:8080
            </SubLabel>
            <SubLabel x={182} y={120} align="start" size={10} bold tone="bad">
              × 応答ではないため対象外
            </SubLabel>
          </>
        )}

        {/* VM-B NIC evaluation */}
        <rect
          x={14}
          y={142}
          width={312}
          height={158}
          rx={10}
          fill="white"
          stroke={fwTieDeny ? 'var(--bad)' : fwAllow ? 'var(--green)' : '#8c9d95'}
          strokeWidth={1.4}
        />
        <SubLabel x={26} y={163} align="start" size={11.5} bold tone="ink">
          VM-B（10.10.1.6 ／ tag: search）の NIC
        </SubLabel>

        {/* Rule 1 */}
        <rect
          x={26}
          y={174}
          width={288}
          height={36}
          rx={6}
          fill={fwAllow ? '#d1f4df' : '#f7faf8'}
          stroke={fwAllow ? 'var(--green)' : '#b4c2bb'}
          strokeWidth={fwAllow ? 1.6 : 1}
        />
        <SubLabel x={36} y={196} align="start" size={10} bold={fwAllow} tone={fwAllow ? 'green' : 'muted'} mono>
          {fwAllow ? '✓ 優先度 1000 ALLOW (app→search :8080)' : '優先度 1000 ALLOW (app→search :8080)'}
        </SubLabel>

        {/* Rule 2 */}
        <rect
          x={26}
          y={216}
          width={288}
          height={42}
          rx={6}
          fill={fwTieDeny ? '#ffebe4' : '#f7faf8'}
          stroke={fwTieDeny ? 'var(--bad)' : '#b4c2bb'}
          strokeWidth={fwTieDeny ? 1.6 : 1}
        />
        <SubLabel x={36} y={234} align="start" size={10} bold={fwTieDeny} tone={fwTieDeny ? 'bad' : 'muted'} mono>
          {fwTieDeny
            ? '× 優先度 1000 DENY (10.10.0.0/16 :8080)'
            : '優先度 1200 DENY (10.10.0.0/16 :8080)'}
        </SubLabel>
        <SubLabel x={36} y={250} align="start" size={9.5} bold={fwTieDeny} tone={fwTieDeny ? 'bad' : 'muted'}>
          {fwTieDeny ? '↑ 両方一致 → 同順位は DENY 勝ち（NIC で静かに破棄）' : '優先度 1000 が先勝ち（番号が小さいほど高優先）'}
        </SubLabel>

        {/* Bottom outcome inside VM-B */}
        <SubLabel x={170} y={284} size={11} bold tone={fwTieDeny ? 'bad' : fwAllow ? 'green' : 'muted'}>
          {fwTieDeny
            ? 'OS :8080 未到達 → 接続タイムアウト'
            : fwAllow
              ? '✓ OS :8080 到達 → 応答を自動返却'
              : 'Egress 暗黙 Allow で送信したが VM-A 側で遮断'}
        </SubLabel>
      </Plot>

      <Intro>
        {`最後に、検索アプリの通信とは別目的となる **運用者の管理ログイン（SSH：\`tcp:22\`）** だ。VM に外部 IP を付けたり SSH 専用の経由サーバー（**踏み台 VM**）を置いたりすると攻撃面が増えるため、Google の専用窓口 **IAP（Identity-Aware Proxy）** を経由してトンネル接続する。\n成功するには、運用者 → IAP（中継元範囲 \`35.235.240.0/20\`）→ VM 内で 22 番を待つ **\`sshd\`** → IAM と連動した認証 **OS Login** の **4 つの関所すべて** を通る必要がある。`}
      </Intro>

      <Plot
        question="外部 IP なし VM への IAP SSH：1 つ欠けるとどこで止まる？"
        height={328}
        controls={
          <Switch
            label="条件を切替"
            state={iapMode}
            choices={['4 条件すべて揃う', '① IAM なし', '② FW 許可なし', '③ sshd 停止']}
          />
        }
        description={
          iapOk
            ? '①利用者IAM、②VPC Ingress FW（IAP中継元35.235.240.0/20→tcp:22）、③VMのsshd待ち受け、④OS Login認証の4関所をすべて通過しSSHログイン成立。'
            : iapNoIam
              ? '①利用者IAM（iap.tunnelResourceAccessor）不足でIAP入口にて拒否。②以降は未到達。'
              : iapNoFw
                ? '①IAMは通過するが、②VPC Ingress FWでIAP中継元35.235.240.0/20→tcp:22が遮断されタイムアウトまたは4003エラー。'
                : '①IAMと②FWは通過するが、③VM内でsshdが22番待ち受けしておらず接続拒否。'
        }
        caption={
          <GuidedText
            text={
              iapOk
                ? 'パブリック IP も踏み台 VM も置かずに安全に管理接続できます。VM に SA が紐づく場合は、OS Login 時に操作者へその SA への actAs 権限も要ります。'
                : iapNoIam
                  ? 'IAP SSH ではネットワークより先に IAM（roles/iap.tunnelResourceAccessor）が効きます。FW を開けてもここは通れません。'
                  : iapNoFw
                    ? 'IAP の中継元範囲 35.235.240.0/20 からの tcp:22 許可が必要です。IAM を持っていても VPC FW は迂回できません。'
                    : '経路と FW を通過しても、VM 側の sshd が 22 番で待っていなければ接続拒否になります。外部 IP を付けても解決しません。'
            }
          />
        }
      >
        {/* Gate 1 */}
        <Box
          x={20}
          y={12}
          w={300}
          h={52}
          label={iapNoIam ? '× ① IAM 権限不足' : '① 利用者 IAM（IAP トンネル許可）'}
          detail="roles/iap.tunnelResourceAccessor"
          tone={iapNoIam ? 'bad' : 'ink'}
        />
        {iapNoIam ? <UnreachedLine d="M170 64 V90" /> : <Arrow d="M170 64 V90" tone={iapNoFw ? 'bad' : 'ink'} />}

        {/* Gate 2 */}
        <Box
          x={20}
          y={90}
          w={300}
          h={52}
          label={iapNoFw ? '× ② VPC Ingress FW で遮断' : '② VPC Ingress FW'}
          detail="IAP 中継元 35.235.240.0/20 → tcp:22"
          tone={iapNoIam ? 'muted' : iapNoFw ? 'bad' : 'ink'}
        />
        {iapNoIam || iapNoFw ? (
          <UnreachedLine d="M170 142 V168" />
        ) : (
          <Arrow d="M170 142 V168" tone={iapNoSshd ? 'bad' : 'ink'} />
        )}

        {/* Gate 3 */}
        <Box
          x={20}
          y={168}
          w={300}
          h={52}
          label={iapNoSshd ? '× ③ sshd 停止（接続拒否）' : '③ VM 内の待ち受け'}
          detail="sshd が tcp:22 で待機"
          tone={iapNoIam || iapNoFw ? 'muted' : iapNoSshd ? 'bad' : 'ink'}
        />
        {!iapOk ? <UnreachedLine d="M170 220 V246" /> : <Arrow d="M170 220 V246" tone="green" />}

        {/* Gate 4 */}
        <Box
          x={20}
          y={246}
          w={300}
          h={62}
          label={iapOk ? '④ OS Login 認証 → ✓ SSH 成立' : '④ OS Login / SSH 鍵（未到達）'}
          detail="roles/compute.osLogin（SA 紐付時は actAs）"
          tone={iapOk ? 'green' : 'muted'}
        />
      </Plot>
    </div>
  );
}

/* ============================================================================
 * Part 3: NAT ポート変換表（図 3-1）＋ PGA と Public Cloud NAT の境界（図 3-2）
 * ============================================================================ */
export function PgaCloudNatViz() {
  const natMode = useState(0);
  const pgaMode = useState(0);

  const isWebhook = natMode[0] === 1;
  const pm = pgaMode[0];
  const pmPgaOnly = pm === 0;
  const pmWithNat = pm === 1;
  const pmDeleted = pm === 2;

  return (
    <div className="study-plots">
      <Intro>
        {`外部 IP を外した VM には「すべての IPv4 宛先」を表す既定ルート（**\`0.0.0.0/0\`**）が残っているのに、一般の外部サイトへは繋がらない。相手サーバーから見て、社内専用の内線番号（プライベート IP）へ返事を戻せないためだ。\nそこで **Cloud NAT** が発信元の住所を「会社の代表番号（手動で予約し固定する **静的外部 IP**）」へ書き換え、どの VM の発信かを **ポート番号の変換表** に控えておく。まずこの変換表の動きを見ると、「2 台の応答は返せるのに、外部から自社へ新しく送られてくる通知（**Webhook**）はなぜ受けられず **ロードバランサー（外部からの受信を振り分ける窓口）** が必要なのか」が自然に解ける。`}
      </Intro>

      <Plot
        question="1 つの外部 IP を 2 台で共有するとき、応答と新規受信はどう扱われる？"
        height={304}
        controls={
          <Switch
            label="通信の向き"
            state={natMode}
            choices={['VM → 外部 SaaS（往復）', '外部 → NAT へ新規 Webhook']}
          />
        }
        description={
          isWebhook
            ? '外部からNATの静的IP（34.84.10.20:443）へ新規Webhookが届いても、変換表に対応する既存エントリがないためVM-A/Bへ振り分けられず破棄される。'
            : 'VM-A（10.20.1.5:51234）とVM-B（10.20.1.6:51234）が同じ送信元ポートで発信しても、Public Cloud NATが34.84.10.20の別ポート(:40001/:40002)へ変換表で記録し、応答を逆引きして各VMへ戻す。'
        }
        caption={
          <GuidedText
            text={
              isWebhook
                ? 'Cloud NAT は送信専用です。まだ通話していない相手から代表番号へ新規リクエストが届いても、変換表に記録がないためどの VM へ渡すべきか分からず破棄されます。外部からの受信にはロードバランサー等を前段に置きます。'
                : '同じ送信元ポート :51234 でも、NAT が別々の外部ポート（:40001 / :40002）を割り振って控えるため、返答を迷わず元の VM へ戻せます。'
            }
          />
        }
      >
        {/* Two VMs */}
        <Box x={14} y={12} w={146} h={46} label="VM-A（10.20.1.5）" detail="送信元 :51234" tone={isWebhook ? 'muted' : 'ink'} />
        <Box x={180} y={12} w={146} h={46} label="VM-B（10.20.1.6）" detail="送信元 :51234" tone={isWebhook ? 'muted' : 'ink'} />

        {/* VM <-> NAT arrows */}
        {isWebhook ? (
          <>
            <UnreachedLine d="M87 58 V96" />
            <UnreachedLine d="M253 58 V96" />
          </>
        ) : (
          <>
            <Arrow d="M74 58 V96" tone="ink" />
            <Arrow d="M100 96 V58" tone="green" dashed />
            <Arrow d="M240 58 V96" tone="ink" />
            <Arrow d="M266 96 V58" tone="green" dashed />
          </>
        )}

        {/* NAT Translation Table */}
        <rect
          x={14}
          y={96}
          width={312}
          height={98}
          rx={10}
          fill={isWebhook ? '#ffebe4' : 'white'}
          stroke={isWebhook ? 'var(--bad)' : 'var(--ink)'}
          strokeWidth={1.6}
        />
        <SubLabel x={170} y={117} size={12} bold tone={isWebhook ? 'bad' : 'ink'}>
          Public Cloud NAT 変換表（34.84.10.20）
        </SubLabel>
        <SubLabel x={170} y={142} size={10.5} mono tone={isWebhook ? 'muted' : 'ink'}>
          10.20.1.5:51234 ↔ 34.84.10.20:40001
        </SubLabel>
        <SubLabel x={170} y={162} size={10.5} mono tone={isWebhook ? 'muted' : 'ink'}>
          10.20.1.6:51234 ↔ 34.84.10.20:40002
        </SubLabel>
        <SubLabel x={170} y={183} size={10.5} bold tone={isWebhook ? 'bad' : 'green'}>
          {isWebhook ? '× 外部新規 :443 は表に該当なし → 破棄' : '✓ 応答はポート逆引きで各 VM へ返送'}
        </SubLabel>

        {/* NAT <-> SaaS arrows */}
        {isWebhook ? (
          <>
            <Arrow d="M170 240 V194" tone="bad" />
            <SubLabel x={182} y={221} align="start" size={10} bold tone="bad">
              新規 Webhook（:443）
            </SubLabel>
          </>
        ) : (
          <>
            <Arrow d="M148 194 V240" tone="ink" />
            <Arrow d="M192 240 V194" tone="green" dashed />
            <SubLabel x={140} y={221} align="end" size={9.5} tone="muted">
              送信
            </SubLabel>
            <SubLabel x={200} y={221} align="start" size={9.5} tone="green">
              応答
            </SubLabel>
          </>
        )}

        <Box
          x={38}
          y={240}
          w={264}
          h={48}
          label="外部パートナー SaaS"
          detail={isWebhook ? 'NAT の静的 IP 宛てに新規送信' : '✓ 送信元 34.84.10.20 で到達'}
          tone={isWebhook ? 'ink' : 'green'}
        />
      </Plot>

      <Intro>
        {`ただし宛先が **Google API（Cloud Storage や BigQuery 等）だけ** なら、わざわざ Cloud NAT を立てなくても、サブネットの設定スイッチ **Private Google Access（PGA）** を ON にするだけで Google 内部網のまま届く。\nまた Public Cloud NAT をサブネットに適用すると、実効上の PGA が自動で有効になる（GCS は NAT 変換されない）。NAT 作成時に必要な **Cloud Router** は設定を配布するコントロールプレーンで、実パケットは通過しない点も押さえる。`}
      </Intro>

      <Plot
        question="PGA と Public Cloud NAT の有無で、2 つの宛先はどう変わる？"
        height={322}
        controls={
          <Switch
            label="サブネット構成"
            state={pgaMode}
            choices={['PGA のみ ON', 'Public NAT 追加', '元が PGA OFF で NAT 削除']}
          />
        }
        description={
          pmPgaOnly
            ? 'PGAのみONのサブネット。外部IPなしVMからGCSはGoogle内部網で到達するが、一般の外部SaaSへはNATがなく未到達。'
            : pmWithNat
              ? 'Public Cloud NATを追加。Cloud Routerは破線で設定配布のみ（パケット非通過）。GCSは実効PGA自動ONによりNAT非経由でGoogle内部網を通り、外部SaaSのみNATの静的IPで到達する。'
              : '元々PGA設定がOFFのサブネットからNATを削除した状態。実効PGAも外れ、外部SaaSだけでなくGCSまで到達できなくなる。'
        }
        caption={
          <GuidedText
            text={
              pmPgaOnly
                ? 'Google API（GCS）だけなら PGA を ON にするだけで済み、不要な一般インターネット出口を作らずに済みます。'
                : pmWithNat
                  ? 'NAT を適用すると実効上の PGA が自動で有効になり、GCS は NAT 変換されず Google 内部網を通ります。Cloud Router は設定を配布するだけでパケットは通りません。'
                  : 'NAT 適用中に有効だったのは実効上の PGA であり、サブネット自体の設定値が自動で ON に書き換わるわけではありません。削除前にサブネットの PGA を明示的に ON へ確認し、手動予約の静的 IP も別途解放します。'
            }
          />
        }
      >
        {/* Top quiet Cloud Router (control-plane for NAT) */}
        <Box
          x={14}
          y={10}
          w={296}
          h={44}
          label="Cloud Router（NAT の設定配布）"
          detail={pmWithNat ? '設定配布のみ（実パケットは通らない）' : '未配置（NAT 利用時のみ配置）'}
          tone="muted"
        />

        {/* Always-visible control-plane connection to Public Cloud NAT */}
        <path
          d="M310 32 H332 V195 H318"
          fill="none"
          stroke={pmWithNat ? 'var(--ink)' : '#8c9d95'}
          strokeWidth={1.35}
          strokeDasharray="4 3"
        />
        <Arrow d="M326 195 H312" tone={pmWithNat ? 'ink' : 'muted'} dashed />

        {/* Subnet crisp dashed zone + VM */}
        <rect
          x={14}
          y={68}
          width={296}
          height={74}
          rx={10}
          fill="#fbfdfb"
          stroke="#8c9d95"
          strokeWidth={1.35}
          strokeDasharray="5 4"
        />
        <SubLabel x={24} y={85} align="start" size={9.8} tone="muted" mono>
          サブネット 10.20.1.0/24（0.0.0.0/0 既定ルート）
        </SubLabel>
        <Box
          x={24}
          y={93}
          w={276}
          h={42}
          label="外部 IP なし VM（10.20.1.5）"
          detail={pmPgaOnly ? 'サブネット PGA：ON' : pmWithNat ? 'NAT 適用 → 実効 PGA ON' : '元設定 PGA：OFF'}
          tone={pmDeleted ? 'bad' : 'ink'}
        />

        {/* Two branches directly from VM box bottom (y=135) */}
        {/* Left: Google API */}
        <Arrow d="M88 135 V172" tone={pmDeleted ? 'bad' : 'green'} />
        <SubLabel x={96} y={162} align="start" size={9.5} bold tone={pmDeleted ? 'bad' : 'green'}>
          {pmWithNat ? 'NAT 非経由' : pmDeleted ? '× PGA 無効' : '内部網'}
        </SubLabel>
        <Box
          x={14}
          y={172}
          w={140}
          h={46}
          label="Google 内部網"
          detail={pmDeleted ? '経路なし' : '10.20.1.5 のまま'}
          tone={pmDeleted ? 'muted' : 'ink'}
        />
        {pmDeleted ? <UnreachedLine d="M84 218 V252" /> : <Arrow d="M84 218 V252" tone="green" />}
        <Box
          x={14}
          y={252}
          w={140}
          h={52}
          label="GCS（Google API）"
          detail={pmDeleted ? '× 到達停止' : '✓ 到達'}
          tone={pmDeleted ? 'bad' : 'green'}
        />

        {/* Right: External SaaS */}
        {pmWithNat ? (
          <Arrow d="M236 135 V172" tone="ink" />
        ) : (
          <Arrow d="M236 135 V172" tone="bad" />
        )}
        <SubLabel x={244} y={162} align="start" size={9.5} bold tone={pmWithNat ? 'ink' : 'bad'}>
          {pmWithNat ? 'NAT 変換' : '× 出口なし'}
        </SubLabel>
        <Box
          x={170}
          y={172}
          w={140}
          h={46}
          label="Public Cloud NAT"
          detail={pmWithNat ? '静的 IP 34.84.10.20' : pmDeleted ? '削除済み' : '未配置'}
          tone={pmWithNat ? 'ink' : 'muted'}
        />
        {pmWithNat ? <Arrow d="M240 218 V252" tone="green" /> : <UnreachedLine d="M240 218 V252" />}
        <Box
          x={170}
          y={252}
          w={140}
          h={52}
          label="外部 SaaS"
          detail={pmWithNat ? '✓ 固定 IP で到達' : '× 未到達'}
          tone={pmWithNat ? 'green' : 'bad'}
        />
      </Plot>
    </div>
  );
}

/* ============================================================================
 * Part 4: Cloud Run 正面受付（図 4-1）＋ 裏口 Egress とリビジョン（図 4-2）＋ /26 容量バー（図 4-3）
 * ============================================================================ */
export function CloudRunAsymmetricVpcViz() {
  const inMode = useState(0);
  const outMode = useState(0);
  const capMode = useState(0);

  const im = inMode[0];
  const imAll = im === 0;
  const imIntExt = im === 1;
  const imIntVpc = im === 2;
  const imIamFail = im === 3;

  const om = outMode[0];
  const omPriv = om === 0;
  const omAllNoNat = om === 1;
  const omAllNat = om === 2;

  const isRoll = capMode[0] === 1;

  return (
    <div className="study-plots">
      <Intro>
        {`ここで Part 0 の「2 つの独立した往復図」へ戻る。Cloud Run は VPC の「中」にある箱ではなく、**VPC の外**に建つサービスだ。\nまず **正面受付（接続①：受信）** を見る。ここは VPC ファイアウォールの対象外で、Google Frontend の **① Ingress（どの経路からの通信を受けるか）** と **② IAM（\`roles/run.invoker\`）** の 2 関所で判定される（Cloud Run の窓口は Google API 側のエンドポイント経由で呼ばれるため、外部 IP なしの同一 VPC 内 VM から呼ぶにはサブネットの **PGA ON** が要る）。なお \`ingress=internal\` 変更はサービス単位の設定なので **新リビジョンは作られない**。`}
      </Intro>

      <Plot
        question="Ingress と IAM の条件を変えると、正面受付のどこで止まる？"
        height={292}
        controls={
          <Switch
            label="受信条件"
            state={inMode}
            choices={['all / 外部から', 'internal / 外部から', 'internal / 同一 VPC', 'IAM 権限不足']}
          />
        }
        description={
          imAll
            ? 'ingress=allで外部から呼び出し。Ingress・IAMの両方を通過しCloud Runが起動、stdoutに記録が残る。'
            : imIntExt
              ? 'ingress=internalに対して外部から呼び出し。①Ingress制御で404拒否され、②IAMやコンテナには未到達（stdout 0件）。'
              : imIntVpc
                ? 'ingress=internalに対して同一プロジェクトVPC内VM（PGA ON）から有効トークンで呼び出し。①Ingressと②IAMの両方を通過し200 OK。'
                : '同一VPC内VMから呼び出し①Ingressは通過するが、②IAM認証で403拒否されコンテナ未到達（stdout 0件）。'
        }
        caption={
          <GuidedText
            text={
              imAll
                ? '外部からの呼び出しも Ingress を通過し、次に IAM 認証を通ってコンテナへ届きます（VPC ファイアウォールは受信には効きません）。'
                : imIntExt
                  ? 'ingress=internal は同一プロジェクトの VPC など内部経路だけを許します。外部からは IAM 判定より前の入口で拒否（404 等）され、stdout は 0 件です。'
                  : imIntVpc
                    ? '外部 IP なし VM でもサブネットの PGA が ON なら Google 内部網で ① Ingress を通り、有効な ID トークンで ② IAM も通過します。'
                    : '同じ VPC 内から呼んで ① Ingress を通っても、認証必須サービスなら ② IAM（roles/run.invoker）が足りなければ 403 で止まります。'
            }
          />
        }
      >
        {/* Caller */}
        <Box
          x={20}
          y={12}
          w={300}
          h={46}
          label={imAll || imIntExt ? '外部の利用者（インターネット）' : '同一プロジェクト VPC 内 VM'}
          detail={
            imAll
              ? '有効な ID トークンあり'
              : imIntExt
                ? 'トークン有無に関わらず外部経路'
                : imIntVpc
                  ? 'PGA ON ＋ 有効 ID トークン'
                  : 'PGA ON ／ Invoker 権限なし'
          }
          tone="ink"
        />

        <Arrow d="M170 58 V90" tone={imIntExt ? 'bad' : 'ink'} />

        {/* Google Frontend zone */}
        <rect
          x={14}
          y={90}
          width={312}
          height={102}
          rx={10}
          fill="#fbfdfb"
          stroke="#8c9d95"
          strokeWidth={1.35}
          strokeDasharray="5 4"
        />
        <SubLabel x={26} y={108} align="start" size={10.5} bold tone="ink">
          Google Frontend（VPC ファイアウォール対象外）
        </SubLabel>

        <Box
          x={24}
          y={118}
          w={136}
          h={62}
          label={imIntExt ? '× ① Ingress' : '✓ ① Ingress'}
          detail={imAll ? 'all（通過）' : imIntExt ? 'internal（404）' : 'internal（通過）'}
          tone={imIntExt ? 'bad' : 'ink'}
        />
        {imIntExt ? (
          <UnreachedLine d="M160 149 H180" />
        ) : (
          <Arrow d="M160 149 H180" tone={imIamFail ? 'bad' : 'ink'} />
        )}
        <Box
          x={180}
          y={118}
          w={136}
          h={62}
          label={imIntExt ? '② IAM' : imIamFail ? '× ② IAM' : '✓ ② IAM'}
          detail={imIntExt ? '未到達' : imIamFail ? '403 拒否' : 'Invoker 通過'}
          tone={imIntExt ? 'muted' : imIamFail ? 'bad' : 'ink'}
        />

        {imIntExt || imIamFail ? (
          <UnreachedLine d="M170 192 V224" />
        ) : (
          <Arrow d="M170 192 V224" tone="green" />
        )}

        {/* Cloud Run container */}
        <Box
          x={20}
          y={224}
          w={300}
          h={54}
          label={imIntExt || imIamFail ? 'Cloud Run（未到達）' : '✓ Cloud Run（200 OK）'}
          detail={imIntExt || imIamFail ? 'stdout：0 件' : 'stdout：記録あり'}
          tone={imIntExt || imIamFail ? 'muted' : 'green'}
        />
      </Plot>

      <Intro>
        {`次に **裏口（接続②・③：送信）**。Cloud Run が VPC 内の検索 VM や外部 SaaS へ出るときに使うのが **Direct VPC Egress** で、専用サブネットから一時プライベート IP を借りて通信する（宛先 VM の Ingress FW は送信元にタグや SA を指定できず、このサブネットの **CIDR** で許可する）。送信先の振り分けには、社内プライベート宛てだけ VPC へ流す **\`private-ranges-only\`**（既定）と、一般外部も含め全送信を VPC へ流す **\`all-traffic\`** の 2 モードがある。\n第 4 週で混同しやすかった **イメージ（\`@sha256\`）とリビジョンの境界** もここで確認する。\`vpc-egress\` 変更は Cloud Run 側の設定なので新リビジョンが作られるが、VPC 側への Cloud NAT 追加ではリビジョンは変わらない。`}
      </Intro>

      <Plot
        question="Egress モードと NAT を変えると、通信先とリビジョンはどう動く？"
        height={328}
        controls={
          <Switch
            label="設定を切替"
            state={outMode}
            choices={['private-ranges-only', 'all-traffic（NAT なし）', 'Public NAT 追加']}
          />
        }
        description={
          omPriv
            ? 'private-ranges-only（rev-001）。検索VM宛ての接続②のみ専用サブネット10.50.2.0/26を通り到達。外部SaaS宛ての接続③はVPCを通らず直接到達（IP不定）。'
            : omAllNoNat
              ? 'all-trafficへ変更すると同一イメージ@sha256:a1b2のままrev-002へ増える。全送信が専用サブネットへ流れるがNATがなく、検索VMは到達する一方、外部SaaSはタイムアウトする。'
              : 'VPC側へPublic Cloud NATを追加。Cloud Runのリビジョンはrev-002のまま増えず、接続③も固定送信元IP（34.84.20.30）で外部SaaSへ到達回復する。'
        }
        caption={
          <GuidedText
            text={
              omPriv
                ? '既定の private-ranges-only ではプライベート宛て（接続②）だけ VPC を通り、一般外部（接続③）は VPC を通らず出ていきます（固定 IP にはなりません）。'
                : omAllNoNat
                  ? 'all-traffic への変更は Cloud Run のテンプレート変更なので新リビジョン（rev-002）が作られます（イメージ @sha256 は不変）。全送信が VPC へ入るため NAT がないと外部 SaaS は止まります（PGA OFF なら GCS も止まります）。'
                  : 'Public Cloud NAT の追加は VPC 側の変更なので、リビジョンは rev-002 のまま変わりません。専用サブネット経由で固定 IP 到達が回復します。'
            }
          />
        }
      >
        {/* Cloud Run + Revision status */}
        <rect
          x={14}
          y={10}
          width={312}
          height={68}
          rx={10}
          fill="white"
          stroke="var(--ink)"
          strokeWidth={1.4}
        />
        <SubLabel x={26} y={30} align="start" size={11.5} bold tone="ink">
          Cloud Run（manual-api・VPC の外）
        </SubLabel>
        <SubLabel x={26} y={48} align="start" size={10} mono tone="muted">
          イメージ：@sha256:a1b2（不変）
        </SubLabel>
        <rect
          x={26}
          y={54}
          width={288}
          height={18}
          rx={4}
          fill={omAllNoNat ? '#d1f4df' : '#f7faf8'}
        />
        <SubLabel x={170} y={66} size={10} bold tone={omAllNoNat ? 'green' : 'ink'} mono>
          {omPriv
            ? 'rev-001 ／ vpc-egress=private-ranges-only'
            : omAllNoNat
              ? 'rev-002 へ増加 ／ vpc-egress=all-traffic'
              : 'rev-002（不変） ／ VPC 側のみ変更'}
        </SubLabel>

        {/* Arrows out of Cloud Run */}
        {omPriv ? (
          <>
            <Arrow d="M100 78 V116" tone="ink" />
            <SubLabel x={92} y={102} align="end" size={9.5} tone="muted">
              接続②のみ
            </SubLabel>
            {/* Bypass VPC directly to External SaaS */}
            <path d="M276 78 V264" fill="none" stroke="var(--green)" strokeWidth={1.8} />
            <Arrow d="M276 250 V266" tone="green" />
            <SubLabel x={282} y={142} align="start" size={9.5} bold tone="green">
              接続③
            </SubLabel>
            <SubLabel x={282} y={156} align="start" size={9} tone="muted">
              VPC 非経由
            </SubLabel>
          </>
        ) : (
          <>
            <Arrow d="M170 78 V116" tone="ink" />
            <SubLabel x={180} y={102} align="start" size={9.5} bold tone="ink">
              接続②・③（全送信を VPC へ）
            </SubLabel>
          </>
        )}

        {/* VPC dashed zone */}
        <rect
          x={14}
          y={116}
          width={omPriv ? 248 : 312}
          height={128}
          rx={10}
          fill="#fbfdfb"
          stroke="#8c9d95"
          strokeWidth={1.35}
          strokeDasharray="5 4"
        />
        <SubLabel x={24} y={133} align="start" size={10} bold tone="ink">
          VPC（Direct VPC Egress）
        </SubLabel>

        {/* Dedicated subnet */}
        <Box
          x={24}
          y={140}
          w={omPriv ? 228 : 292}
          h={38}
          label="専用サブネット 10.50.2.0/26"
          tone="ink"
        />

        {/* Branch to Search VM */}
        {omPriv ? (
          <>
            <Arrow d="M138 178 V196" tone="green" />
            <Box
              x={24}
              y={196}
              w={228}
              h={40}
              label="✓ 検索 VM（:8080）"
              detail="別サブネット ／ 送信元 CIDR 許可"
              tone="green"
            />
          </>
        ) : (
          <>
            <Arrow d="M92 178 V196" tone="green" />
            <Box
              x={24}
              y={196}
              w={136}
              h={40}
              label="✓ 検索 VM (:8080)"
              detail="CIDR で許可"
              tone="green"
            />
            <Arrow d="M244 178 V196" tone={omAllNat ? 'ink' : 'bad'} />
            <Box
              x={176}
              y={196}
              w={140}
              h={40}
              label="Public Cloud NAT"
              detail={omAllNat ? '34.84.20.30' : '× 未配置'}
              tone={omAllNat ? 'ink' : 'bad'}
            />
            {omAllNat ? <Arrow d="M246 236 V266" tone="green" /> : <UnreachedLine d="M246 236 V266" />}
          </>
        )}

        {/* External SaaS */}
        <Box
          x={14}
          y={266}
          w={312}
          h={48}
          label={omAllNoNat ? '× 外部パートナー SaaS' : '✓ 外部パートナー SaaS'}
          detail={
            omPriv
              ? '到達（送信元 IP は固定されない）'
              : omAllNoNat
                ? 'タイムアウト（PGA OFF なら GCS も不可）'
                : '固定送信元 IP 34.84.20.30 で到達'
          }
          tone={omAllNoNat ? 'bad' : 'green'}
        />
      </Plot>

      <Intro>
        {`最後に、Direct VPC Egress 用サブネットの広さだ。最小サイズ \`/26\`（64 IP）は、16 IP の \`/28\` ブロック 4 つ分に相当し、先頭 2・末尾 2 予約を除くと **利用可能 60 IP（枠 14・16・16・14）** になる。\n通常は 1 台 1 IP だが、起動切替や縮小後最大 20 分の保持・\`/28\` 単位の確保による **断片化**（余り枠が別用途へ回りにくくなる現象）で一時的に最大 2 倍程度まで膨らむため、公式の設計目安として **最大インスタンス数の 2 倍** を見込む。旧版を動かしながら新版へ段階切替する **ローリング更新** での試算例を見てみよう。`}
      </Intro>

      <Plot
        question="定常 12 台とローリング更新（旧 12 ＋ 新 18 台）で、60 IP はどう埋まる？"
        height={294}
        controls={
          <Switch
            label="稼働状態"
            state={capMode}
            choices={['定常時：12 台', '更新中：旧 12 ＋ 新 18 台']}
          />
        }
        description={
          isRoll
            ? '/26サブネット（利用可能60 IP）を4つの/28ブロック（可14・16・16・14）で示す試算例。2倍目安で旧12台=24 IPがブロック1(14)とブロック2(旧10＋余り6)を占めると、新18台=36 IPはブロック3(16)に入り残り20 IPがブロック4(枠14)に収まらず6 IP不足となる。'
            : '定常12台（2倍目安で24 IP）。4つの/28ブロックのうちブロック1(14)とブロック2(10)を使用。全体の空きは36 IP、うち未使用の/28ブロック（ブロック3・4）は30 IPで余裕がある。'
        }
        caption={
          <GuidedText
            text={
              isRoll
                ? '合計 30 台 × 2 倍目安 ＝ 60 IP で利用可能枠の上限に達します。/28（16 IP）単位の確保による断片化（余り 6 IP が新版へ回らない試算例）や縮小後最大 20 分の保持が重なると枯渇するため、余裕のある /25 や /24 を検討します。'
                : '定常 12 台（24 IP 目安）なら空き計 36 IP（うち丸ごと空いた /28 ブロックが 30 IP）あり余裕です。切替時の同時稼働分と 20 分保持を見込まず /26 にすると更新時に詰まりやすくなります。'
            }
          />
        }
      >
        <SubLabel x={170} y={18} size={10.5} bold tone="ink">
          Direct VPC /26 ＝ 4 つの /28 ブロック（利用可能 60 IP）
        </SubLabel>
        <SubLabel x={170} y={35} size={9.8} tone="muted">
          {isRoll
            ? '試算例（2 倍目安）：旧 12 台(24) ＋ 新 18 台(36) ＝ 60 上限'
            : '試算例（2 倍目安）：定常 12 台 × 2 ＝ 24 IP 目安'}
        </SubLabel>

        {/* 4 clean rows with truthful proportional gauges (100% = full track width 124px) */}
        {[
          {
            idx: 1,
            y: 48,
            capLabel: '枠 14（先頭2予約）',
            status: '旧 14 / 14（満杯）',
            ratio: 1,
            barColor: '#86c8a0',
            tone: 'ink' as const,
          },
          {
            idx: 2,
            y: 94,
            capLabel: '枠 16',
            status: isRoll ? '旧 10 / 16（余り 6 断片化）' : '旧 10 / 16（空き 6）',
            ratio: 10 / 16,
            barColor: '#86c8a0',
            tone: 'ink' as const,
          },
          {
            idx: 3,
            y: 140,
            capLabel: '枠 16',
            status: isRoll ? '新 16 / 16（満杯）' : '空き 16 / 16',
            ratio: isRoll ? 1 : 0,
            barColor: '#7fb3d5',
            tone: isRoll ? ('ink' as const) : ('muted' as const),
          },
          {
            idx: 4,
            y: 186,
            capLabel: '枠 14（末尾2予約）',
            status: isRoll ? '× 新 20 必要 → 6 不足' : '空き 14 / 14',
            ratio: isRoll ? 1 : 0,
            barColor: '#e28b78',
            tone: isRoll ? ('bad' as const) : ('muted' as const),
          },
        ].map((row) => {
          const trackW = 132;
          const fillW = Math.round(trackW * row.ratio);
          return (
            <g key={row.idx}>
              <rect
                x={14}
                y={row.y}
                width={312}
                height={38}
                rx={7}
                fill={row.tone === 'bad' ? '#ffebe4' : 'white'}
                stroke={row.tone === 'bad' ? 'var(--bad)' : '#8c9d95'}
                strokeWidth={row.tone === 'bad' ? 1.6 : 1.1}
              />
              <SubLabel x={24} y={row.y + 16} align="start" size={10} bold tone={row.tone === 'bad' ? 'bad' : 'ink'}>
                ブロック {row.idx}（/28）
              </SubLabel>
              <SubLabel x={24} y={row.y + 30} align="start" size={8.8} tone="muted">
                {row.capLabel}
              </SubLabel>

              {/* Status text above proportional bar */}
              <SubLabel
                x={316}
                y={row.y + 14}
                align="end"
                size={9.3}
                bold={row.tone === 'bad' || row.ratio > 0}
                tone={row.tone === 'bad' ? 'bad' : row.ratio > 0 ? 'ink' : 'muted'}
              >
                {row.status}
              </SubLabel>

              {/* Dedicated proportional gauge track */}
              <rect x={184} y={row.y + 21} width={trackW} height={9} rx={4.5} fill="#edf2ef" stroke="#cad6cf" strokeWidth={0.8} />
              {fillW > 0 && <rect x={184} y={row.y + 21} width={fillW} height={9} rx={4.5} fill={row.barColor} />}
            </g>
          );
        })}

        {/* Bottom summary with explicit transparent arithmetic */}
        <Box
          x={14}
          y={236}
          w={312}
          h={48}
          label={isRoll ? '× /26 は枯渇リスク高 → /25・/24 を検討' : '✓ 定常時は余裕（空き計 36 IP）'}
          detail={
            isRoll
              ? '断片化・縮小後 20 分保持を含めて余裕設計する'
              : 'うち丸ごと未使用の /28 ブロック（3・4）は 30 IP'
          }
          tone={isRoll ? 'bad' : 'green'}
        />
      </Plot>
    </div>
  );
}
