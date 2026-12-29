import { useId, useState, type ReactNode } from 'react';
import { Arrow, Box, Mark, Plot, Switch } from './StudyPlot';

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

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
  tone?: 'ink' | 'green' | 'bad' | 'muted' | 'blue';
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

function BlueArrow({ d, dashed = false }: { d: string; dashed?: boolean }) {
  const id = useId();
  const color = '#1f5f7a';
  return (
    <g>
      <defs>
        <marker id={id} markerWidth="6" markerHeight="6" refX="5.5" refY="3" orient="auto">
          <path d="M0 0L6 3L0 6Z" fill={color} />
        </marker>
      </defs>
      <path
        d={d}
        stroke={color}
        strokeWidth="1.8"
        strokeDasharray={dashed ? '5 3' : undefined}
        fill="none"
        markerEnd={`url(#${id})`}
      />
    </g>
  );
}

function UnreachedLine({ d }: { d: string }) {
  return (
    <path
      d={d}
      stroke="var(--figure-line)"
      strokeWidth="1.6"
      strokeDasharray="3 3"
      fill="none"
    />
  );
}

function BiArrow({ d, tone = 'green', dashed = false }: { d: string; tone?: 'ink' | 'green' | 'bad' | 'muted'; dashed?: boolean }) {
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

/* ============================================================================
 * Part 0: 4 段階プロトコルと失敗症状（図 0-1）＋ 2 つの独立した接続（図 0-2）
 * ============================================================================ */
export function Week5ConnectionMapViz() {
  const stageMode = useState(0);
  const connMode = useState(0);

  const st = stageMode[0];
  const stOk = st === 0;
  const stTimeout = st === 1;
  const stRefused = st === 2;
  const stHttpDeny = st === 3;

  const cm = connMode[0];
  const cmOk = cm === 0;
  const cmIngress = cm === 1;
  const cmIam = cm === 2;
  const cmEntryDeny = cmIngress || cmIam;
  const cmFw = cm === 3;
  const cmRefused = cm === 4;

  return (
    <div className="study-plots">
      <p className="plot-intro">
        まず、ブラウザや <code>curl</code> で 1 件の URL を叩いてから応答が返るまでに裏で動く 4 段階を押さえる。失敗時の症状（タイムアウト・接続拒否・HTTP 403/404）は、どの段まで到達して止まったかのサインになる。
      </p>
      <Plot
        question="失敗の症状ごとに、4 段階のどこまで進んだ？"
        height={352}
        controls={
          <Switch
            label="失敗の症状を切替"
            state={stageMode}
            choices={['正常 (200)', 'タイムアウト', '接続拒否 (RST)', 'HTTP 403/404']}
          />
        }
        description={
          stOk
            ? 'DNS、TCP接続、TLS暗号化、HTTP応答の4段階すべてが通過し200 OKが返る。'
            : stTimeout
              ? 'DNSは通過したがTCP接続で応答が返らずタイムアウト。TLSとHTTPには未到達。'
              : stRefused
                ? 'DNS通過後、宛先OSまで届いたがポート未待ち受け等で即座にTCP RST（接続拒否）。TLSとHTTPは未到達。'
                : 'DNS、TCP、TLSはすべて通過し、HTTP層で403または404が返る。'
        }
        caption={
          [
            'DNS で名前を IP に引き、TCP で宛先ポートへ繋ぎ、TLS で暗号化してから、ようやく HTTP のやり取りが始まります。',
            'TCP の応答自体が返らず待ち続ける状態です。経路（ルート）不在、外部 IP なし VM の NAT/PGA 不足、VPC FW の静かな破棄が最有力です。',
            'パケットは宛先 VM の OS まで到達しています。指定ポートでプロセスが待ち受けていない（または 127.0.0.1 のみ受付・OS FW 拒否）ため即座に TCP RST が返ります。',
            'HTTPS 通信で HTTP ステータスが 1 つでも返った時点で、DNS・TCP・TLS までは成功済みです。拒否しているのは到達先の入口（Ingress / IAM）やアプリ層です。',
          ][st]
        }
      >
        <Box x={18} y={12} w={304} h={52} label="1. DNS（名前解決）" detail="example.com → IPv4 番地" tone="green" />
        <Arrow d="M170 64V94" tone="green" />

        <Box
          x={18}
          y={94}
          w={304}
          h={58}
          label={stTimeout ? '× 2. TCP：接続タイムアウト' : stRefused ? '× 2. TCP：接続拒否 (RST)' : '✓ 2. TCP 接続確立'}
          detail={
            stTimeout
              ? 'ルート不在・NAT不足・FW破棄（無応答）'
              : stRefused
                ? 'OS到達済・ポート未待ち受け等で即時拒否'
                : '送信元 IP:一時ポート → 宛先 IP:443 / 8080'
          }
          tone={stTimeout || stRefused ? 'bad' : 'green'}
        />
        {stTimeout || stRefused ? (
          <UnreachedLine d="M170 152V182" />
        ) : (
          <Arrow d="M170 152V182" tone="green" />
        )}

        <Box
          x={18}
          y={182}
          w={304}
          h={52}
          label={stTimeout || stRefused ? '3. TLS（未到達）' : '✓ 3. TLS（暗号化）'}
          detail={stTimeout || stRefused ? 'TCP 未成立のため開始されない' : 'HTTPS 通信の暗号化ハンドシェイク'}
          tone={stTimeout || stRefused ? 'muted' : 'green'}
        />
        {stTimeout || stRefused ? (
          <UnreachedLine d="M170 234V264" />
        ) : (
          <Arrow d="M170 234V264" tone={stHttpDeny ? 'bad' : 'green'} />
        )}

        <Box
          x={18}
          y={264}
          w={304}
          h={62}
          label={
            stOk
              ? '✓ 4. HTTP 200 OK'
              : stHttpDeny
                ? '× 4. HTTP 403 / 404 拒否'
                : '4. HTTP（未到達）'
          }
          detail={
            stOk
              ? 'ヘッダー・本文の送受信が完了'
              : stHttpDeny
                ? '到達先の入口（Ingress・IAM）やアプリが拒否'
                : '下位層で停止しリクエスト未送信'
          }
          tone={stOk ? 'green' : stHttpDeny ? 'bad' : 'muted'}
        />
      </Plot>

      <p className="plot-intro">
        次に Week 5 の全体図を見る。利用者が Cloud Run（<code>manual-api</code>）経由で VPC 内の検索 VM を呼ぶとき、動いているのは 1 本の直通パイプではなく <strong>2 つの独立した TCP 接続</strong> だ。入口で止まる場合と、VPC 内で止まる場合のログと応答の違いを比べる。
      </p>
      <Plot
        question="接続①（入口）と接続②（VPC 内 VM）、どこで止まった？"
        height={446}
        controls={
          <Switch
            label="通信シナリオを切替"
            state={connMode}
            choices={['正常 (200)', 'Ingress 拒否', 'IAM 拒否', 'FW 遮断', '未待ち受け']}
          />
        }
        description={
          cmOk
            ? '接続1で利用者からGoogle Frontendを通過しCloud Runが起動。接続2でVPC送信用サブネットから検索VMのNIC FWと8080待ち受けを通過し200 OK。'
            : cmIngress
              ? '接続1のGoogle FrontendでIngress制御により404拒否。Cloud Runのstdoutは0件で接続2は発生しない。'
              : cmIam
                ? '接続1のIngressは通過したがIAM認証で403拒否。Cloud Runのstdoutは0件で接続2は発生しない。'
                : cmFw
                  ? '接続1は通過しCloud Runにstdout記録あり。接続2が検索VMのNIC FWで静かに破棄されタイムアウト、利用者へ502/504。'
                  : '接続1もVPC FWも通過して検索VMのOSまで到達したが8080未待ち受けでTCP RST。Cloud RunのstdoutにConnection refusedが記録され利用者へ502。'
        }
        caption={
          [
            '接続①（HTTPS）は Google Frontend で終端され、Cloud Run が専用サブネットから検索 VM（:8080）へ平文 HTTP の接続② を新しく開きます。',
            'ingress=internal へ外部から当たると入口で 404 等になり、Cloud Run コンテナの stdout は 0 件です（接続① の DNS・TCP・TLS は成功済み）。',
            'Ingress を通っても roles/run.invoker が足りないと入口で 403 になります。ここもコンテナ未到達のため stdout は 0 件です。',
            '接続① は通ってアプリが動いています。検索 VM の VPC FW（NIC で評価）がパケットを破棄するため接続② がタイムアウトし、利用者へ 502/504 が返ります。IAM を増やしても直りません。',
            'FW を通って検索 VM の OS まで届いたため、OS が即座に TCP RST（Connection refused）を返します。VPC FW ではなく VM のプロセス起動や 0.0.0.0:8080 バインドを確認します。',
          ][cm]
        }
      >
        {/* 上半部：VPC の外（接続①） */}
        <rect x={6} y={6} width={328} height={212} rx={10} fill="white" stroke="var(--figure-line)" />
        <SubLabel x={16} y={24} align="start" tone="blue" bold size={11.5}>
          VPC の外・接続①（HTTPS：VPC FW 対象外）
        </SubLabel>

        <Box
          x={16}
          y={34}
          w={308}
          h={40}
          label="利用者（Browser / curl）"
          detail={
            cmOk
              ? '受信：200 OK'
              : cmIngress
                ? '受信：404 等（Ingress 拒否）'
                : cmIam
                  ? '受信：403（IAM 拒否）'
                  : cmFw
                    ? '受信：502 / 504（下流タイムアウト）'
                    : '受信：502（下流接続拒否）'
          }
          tone={cmOk ? 'green' : 'bad'}
        />
        <BlueArrow d="M170 74V96" />

        {/* Google Frontend */}
        <rect
          x={16}
          y={96}
          width={308}
          height={54}
          rx={8}
          fill="#eaf3f7"
          stroke={cmEntryDeny ? 'var(--bad)' : '#1f5f7a'}
          strokeWidth={1.3}
        />
        <SubLabel x={26} y={113} align="start" tone="blue" bold size={11}>
          Google Frontend（入口プロキシ・TCP/TLS 終端）
        </SubLabel>
        <rect
          x={22}
          y={119}
          width={136}
          height={24}
          rx={5}
          fill={cmIngress ? '#ffebe4' : 'white'}
          stroke={cmIngress ? 'var(--bad)' : 'var(--green)'}
        />
        <SubLabel x={90} y={135} tone={cmIngress ? 'bad' : 'green'} bold size={10.5}>
          {cmIngress ? '× Ingress 拒否' : '✓ Ingress 通過'}
        </SubLabel>
        <SubLabel x={169} y={135} tone={cmIngress ? 'muted' : 'green'} bold size={12}>
          →
        </SubLabel>
        <rect
          x={180}
          y={119}
          width={138}
          height={24}
          rx={5}
          fill={cmIam ? '#ffebe4' : cmIngress ? '#f4f6f5' : 'white'}
          stroke={cmIam ? 'var(--bad)' : cmIngress ? 'var(--figure-line)' : 'var(--green)'}
        />
        <SubLabel x={249} y={135} tone={cmIam ? 'bad' : cmIngress ? 'muted' : 'green'} bold size={10.5}>
          {cmIam ? '× IAM (403)' : cmIngress ? 'IAM 未到達' : '✓ IAM 通過'}
        </SubLabel>

        {cmEntryDeny ? <UnreachedLine d="M170 150V170" /> : <BlueArrow d="M170 150V170" />}
        <Box
          x={16}
          y={170}
          w={308}
          h={40}
          label="Cloud Run（manual-api）"
          detail={
            cmEntryDeny
              ? 'stdout: 0件（コンテナ未到達）'
              : cmOk
                ? 'stdout: 記録あり → 接続② 200 取得'
                : cmFw
                  ? 'stdout: 記録あり（接続② タイムアウト）'
                  : 'stdout: 記録あり（Connection refused）'
          }
          tone={cmEntryDeny ? 'muted' : cmOk ? 'green' : 'ink'}
        />

        {/* 境界接続矢印：Cloud Run → VPC */}
        {cmEntryDeny ? <UnreachedLine d="M170 210V248" /> : <Arrow d="M170 210V248" tone="green" />}
        <SubLabel x={176} y={233} align="start" tone={cmEntryDeny ? 'muted' : 'green'} bold size={10}>
          {cmEntryDeny ? '接続② 未発生' : '新 TCP 接続②（平文 HTTP）'}
        </SubLabel>

        {/* 下半部：VPC ネットワーク（接続②） */}
        <rect
          x={6}
          y={248}
          width={328}
          height={190}
          rx={10}
          fill="#f4faf6"
          stroke={cmEntryDeny ? 'var(--figure-line)' : 'var(--green)'}
          strokeDasharray="5 4"
        />
        <SubLabel x={16} y={266} align="start" tone={cmEntryDeny ? 'muted' : 'green'} bold size={11.5}>
          VPC ネットワーク・接続②（Direct VPC Egress）
        </SubLabel>

        <Box
          x={16}
          y={274}
          w={308}
          h={38}
          label="送信用サブネット（10.50.2.0/26）"
          detail="一時 IP 10.50.2.12:51234 → 10.50.1.10:8080"
          tone={cmEntryDeny ? 'muted' : 'ink'}
        />
        {cmEntryDeny ? (
          <UnreachedLine d="M170 312V334" />
        ) : (
          <Arrow d="M170 312V334" tone={cmFw ? 'bad' : 'green'} />
        )}
        {cmFw && (
          <SubLabel x={176} y={327} align="start" tone="bad" bold size={9.8}>
            × VPC FW（VM NIC）で破棄
          </SubLabel>
        )}

        {/* 検索 VM（VPC FW [NIC 評価] + OS 待ち受け） */}
        <rect x={16} y={334} width={308} height={94} rx={8} fill="white" stroke={cmEntryDeny ? 'var(--figure-line)' : 'var(--ink)'} />
        <SubLabel x={26} y={352} align="start" tone={cmEntryDeny ? 'muted' : 'ink'} bold size={11.5}>
          検索 VM（10.50.1.10 ／ サブネット 10.50.1.0/26）
        </SubLabel>

        <Box
          x={24}
          y={360}
          w={136}
          h={58}
          label={cmFw ? '× VPC FW 破棄' : cmEntryDeny ? 'VPC FW（NIC）' : '✓ VPC FW 通過'}
          detail={cmFw ? 'NIC で無応答破棄' : cmEntryDeny ? '未到達' : 'NIC で tcp:8080 許可'}
          tone={cmFw ? 'bad' : cmEntryDeny ? 'muted' : 'green'}
        />
        {cmEntryDeny || cmFw ? (
          <UnreachedLine d="M160 389H180" />
        ) : (
          <Arrow d="M160 389H180" tone={cmRefused ? 'bad' : 'green'} />
        )}
        <Box
          x={180}
          y={360}
          w={136}
          h={58}
          label={cmRefused ? '× :8080 未待受' : cmOk ? '✓ OS :8080 応答' : 'OS :8080'}
          detail={cmRefused ? '即座に TCP RST 返却' : cmOk ? '0.0.0.0:8080 で受付' : '未到達'}
          tone={cmRefused ? 'bad' : cmOk ? 'green' : 'muted'}
        />
      </Plot>
    </div>
  );
}

/* ============================================================================
 * Part 1: 3 階層と自動 vs カスタム（図 1-1）＋ 予約 4 IP と CIDR 境界（図 1-2）
 * ============================================================================ */
export function VpcSubnetCidrViz() {
  const modeState = useState(0);
  const cidrState = useState(0);

  const isAuto = modeState[0] === 1;
  const isEx1 = cidrState[0] === 0;

  return (
    <div className="study-plots">
      <p className="plot-intro">
        GCP の VPC はリージョンごとではなく <strong>グローバル</strong> な入れ物だ。サブネットはリージョン単位、VM はゾーン単位に属する。自動モードとカスタムモードで、将来のオンプレミス接続時に何が起きるかを比べる。
      </p>
      <Plot
        question="東京と米国はどう繋がり、自動モードは何がぶつかる？"
        height={356}
        controls={
          <Switch label="VPC モードを切替" state={modeState} choices={['カスタム（推奨）', '自動モード（衝突注意）']} />
        }
        description={
          isAuto
            ? '自動モードVPCは全リージョンへ10.128.0.0/9から自動割当するため、オンプレミス社内網10.128.0.0/16とIP範囲が衝突する。'
            : 'カスタムモードVPCは重複しない10.10.x.xを計画割当。東京と米国サブネット間は自動サブネットルートでVPN不要の内部IP直接通信が可能（宛先NIC FW許可は必要）。'
        }
        caption={
          isAuto
            ? '自動モードは全リージョンへ 10.128.0.0/9 を自動生成するため、オンプレミス（10.128.0.0/16）や別 Auto VPC とアドレスが重複しやすく接続できなくなります。'
            : '同一 VPC 内の東京と米国サブネットは、VPN なしで自動サブネットルートにより内部 IP のまま直接通信できます（ただしカスタム VPC では宛先 NIC FW の明示許可が必要）。'
        }
      >
        {/* グローバル VPC 枠 */}
        <rect
          x={6}
          y={8}
          width={328}
          height={246}
          rx={10}
          fill="#f4faf6"
          stroke={isAuto ? 'var(--bad)' : 'var(--green)'}
          strokeDasharray="5 4"
        />
        <SubLabel x={16} y={26} align="start" tone={isAuto ? 'bad' : 'green'} bold size={11.5}>
          {isAuto ? 'グローバル VPC（自動モード：10.128.0.0/9）' : 'グローバル VPC（カスタムモード：計画設計）'}
        </SubLabel>

        {/* 東京リージョン（サブネットの中に VM を入れ子） */}
        <rect x={16} y={35} width={308} height={92} rx={8} fill="white" stroke="var(--figure-line)" />
        <SubLabel x={26} y={51} align="start" tone="ink" bold size={10.5}>
          東京リージョン（asia-northeast1）
        </SubLabel>
        <rect
          x={24}
          y={57}
          width={292}
          height={62}
          rx={7}
          fill={isAuto ? '#f7faf8' : '#eaf7ef'}
          stroke={isAuto ? 'var(--ink)' : 'var(--green)'}
        />
        <SubLabel x={34} y={73} align="start" tone={isAuto ? 'ink' : 'green'} bold size={10.5} mono>
          {isAuto ? '東京サブネット 10.146.0.0/20（全ゾーン）' : '東京サブネット 10.10.0.0/24（全ゾーン）'}
        </SubLabel>
        <rect x={34} y={81} width={130} height={30} rx={5} fill="white" stroke="var(--figure-line)" />
        <SubLabel x={99} y={100} tone="ink" bold size={10.5}>
          VM-A（zone-a）
        </SubLabel>
        <rect x={174} y={81} width={132} height={30} rx={5} fill="white" stroke="var(--figure-line)" />
        <SubLabel x={240} y={100} tone="ink" bold size={10.5}>
          VM-B（zone-b）
        </SubLabel>

        {/* リージョン間双方向ルート */}
        <BiArrow d="M90 129V155" tone="green" />
        <SubLabel x={100} y={146} align="start" tone="green" bold size={10.5}>
          自動ルート双方向（VPN 不要・FW 要許可）
        </SubLabel>

        {/* 米国リージョン（サブネットの中に VM を入れ子） */}
        <rect x={16} y={157} width={308} height={88} rx={8} fill="white" stroke="var(--figure-line)" />
        <SubLabel x={26} y={173} align="start" tone="ink" bold size={10.5}>
          米国リージョン（us-central1）
        </SubLabel>
        <rect
          x={24}
          y={179}
          width={292}
          height={58}
          rx={7}
          fill={isAuto ? '#ffebe4' : '#eaf7ef'}
          stroke={isAuto ? 'var(--bad)' : 'var(--green)'}
        />
        <SubLabel x={34} y={195} align="start" tone={isAuto ? 'bad' : 'green'} bold size={10.5} mono>
          {isAuto ? '米国サブネット 10.128.0.0/20（自動割当）' : '米国サブネット 10.10.10.0/24'}
        </SubLabel>
        <rect x={34} y={202} width={272} height={27} rx={5} fill="white" stroke="var(--figure-line)" />
        <SubLabel x={170} y={220} tone="ink" bold size={10.5}>
          VM-US（ゾーナル・VPC FW 許可で内部 IP 到達）
        </SubLabel>

        {/* オンプレミス接続（将来予定のため常に点線・双方向） */}
        <BiArrow d="M90 256V284" tone={isAuto ? 'bad' : 'green'} dashed />
        <SubLabel x={100} y={274} align="start" tone={isAuto ? 'bad' : 'green'} bold size={10.8}>
          {isAuto ? '× 10.128.0.0/20 と重複し接続不可' : '✓ 将来接続：IP 重複なく接続可'}
        </SubLabel>

        <Box
          x={16}
          y={286}
          w={308}
          h={56}
          label="オンプレミス社内網（10.128.0.0/16）"
          detail={isAuto ? '× 自動モードの米国帯と IP 衝突' : '✓ カスタム設計の 10.10.x.x と非重複'}
          tone={isAuto ? 'bad' : 'green'}
        />
      </Plot>

      <p className="plot-intro">
        次はサブネットの IP 数と拡張の罠。GCP のプライマリ IPv4 範囲はどのサイズでも <strong>先頭 2 個・末尾 2 個（計 4 個）</strong> が予約される。さらに無停止拡張は「右が空いていれば伸びる」のではなく、2 進数の <strong>CIDR 境界</strong> に従う。
      </p>
      <Plot
        question="予約 4 IP はどこで、なぜ /25 へ拡張できない？"
        height={354}
        controls={
          <Switch
            label="CIDR の例を切替"
            state={cidrState}
            choices={['例1：.0/24（/23 可）', '例2：.192/26（/25 不可）']}
          />
        }
        description={
          isEx1
            ? '10.10.0.0/24は先頭.0と.1、末尾.254と.255が予約で利用可能252個。右隣10.10.1.0/24が空きなら10.10.0.0/23へ無停止拡張可能。'
            : '10.10.1.192/26は先頭.192と.193、末尾.254と.255が予約で利用可能60個。これを含む/25は左側の10.10.1.128/25であり、使用中のサブネットAと衝突し拡張不可。'
        }
        caption={
          isEx1
            ? '先頭 2 個（.0 ネット・.1 GW）と末尾 2 個（.254 予約・.255 BC）が予約され利用可能は 252 個。右隣が空いていれば 10.10.0.0/23（利用可能 508 個）へ無停止拡張できます（縮小は不可）。'
            : '予約 4 IP は .192 / .193 / .254 / .255（利用可能 60 個）。CIDR 境界上 .192/25 は存在せず、含む /25 は左側の .128/25 です。左隣が使用中なら拡張不可のため新サブネットへ移行します。'
        }
      >
        {isEx1 ? (
          <>
            <SubLabel x={14} y={22} align="start" tone="ink" bold size={11.5}>
              拡張の判定：アドレス空間の並び（左右に隣接）
            </SubLabel>

            {/* 横並びアドレスバー */}
            <rect x={14} y={30} width={152} height={46} rx={6} fill="#d1f4df" stroke="var(--green)" strokeWidth={1.5} />
            <SubLabel x={90} y={49} tone="green" bold size={11} mono>
              10.10.0.0/24
            </SubLabel>
            <SubLabel x={90} y={66} tone="ink" size={10}>
              拡張対象（256 個）
            </SubLabel>

            <rect
              x={172}
              y={30}
              width={154}
              height={46}
              rx={6}
              fill="#f7faf8"
              stroke="var(--figure-line)"
              strokeDasharray="5 4"
            />
            <SubLabel x={249} y={49} tone="muted" bold size={11} mono>
              10.10.1.0/24
            </SubLabel>
            <SubLabel x={249} y={66} tone="green" size={10}>
              右隣（未使用・空き）
            </SubLabel>

            {/* 下ブラケット → 結論へ直結 */}
            <path d="M14 80V88H326V80" stroke="var(--green)" strokeWidth="1.5" fill="none" />
            <SubLabel x={170} y={104} tone="green" bold size={10.5}>
              ✓ /23 は第 3 オクテット偶数開始 → 結合可
            </SubLabel>
            <Arrow d="M170 110V132" tone="green" />
            <Box
              x={14}
              y={132}
              w={312}
              h={60}
              label="✓ 10.10.0.0/23 へ無停止拡張可"
              detail="総数 512・利用可能 508（縮小・変更は不可）"
              tone="green"
            />

            {/* 別枠：予約 4 IP 内訳 */}
            <rect x={14} y={208} width={312} height={108} rx={8} fill="white" stroke="var(--figure-line)" />
            <SubLabel x={24} y={228} align="start" tone="green" bold size={11}>
              参考：対象 .0/24 の予約 4 IP（利用可能 252）
            </SubLabel>
            <rect x={24} y={238} width={52} height={58} rx={6} fill="#ffebe4" stroke="var(--bad)" />
            <SubLabel x={50} y={261} tone="bad" bold size={10.5} mono>.0 / .1</SubLabel>
            <SubLabel x={50} y={280} tone="ink" size={9.5}>先頭2予約</SubLabel>

            <rect x={80} y={238} width={180} height={58} rx={6} fill="#d1f4df" stroke="var(--green)" strokeWidth={1.4} />
            <Mark x={170} y={261} tone="green">利用可能 252 個</Mark>
            <SubLabel x={170} y={281} tone="ink" size={10.5} mono>10.10.0.2 〜 .253</SubLabel>

            <rect x={264} y={238} width={52} height={58} rx={6} fill="#ffebe4" stroke="var(--bad)" />
            <SubLabel x={290} y={261} tone="bad" bold size={9} mono>.254/.255</SubLabel>
            <SubLabel x={290} y={280} tone="ink" size={9.2}>末尾2予約</SubLabel>

            <SubLabel x={170} y={338} tone="muted" size={10.5}>
              ※ セカンダリ IPv4 範囲には先頭 2・末尾 2 の 4 予約なし
            </SubLabel>
          </>
        ) : (
          <>
            <SubLabel x={14} y={22} align="start" tone="ink" bold size={11.5}>
              拡張の判定：左から順にアドレス番号が増える
            </SubLabel>

            {/* 横並びアドレスバー：左隣 A | 対象 B | 右隣空き */}
            <rect x={14} y={30} width={126} height={46} rx={6} fill="#ffebe4" stroke="var(--bad)" strokeWidth={1.4} />
            <SubLabel x={77} y={48} tone="bad" bold size={10.5}>
              左隣 A（使用中）
            </SubLabel>
            <SubLabel x={77} y={65} tone="ink" size={10} mono>
              .128〜.191 /26
            </SubLabel>

            <rect x={144} y={30} width={126} height={46} rx={6} fill="#eaf3f7" stroke="#1f5f7a" strokeWidth={1.5} />
            <SubLabel x={207} y={48} tone="blue" bold size={10.5}>
              対象 B（拡張希望）
            </SubLabel>
            <SubLabel x={207} y={65} tone="ink" size={10} mono>
              .192〜.255 /26
            </SubLabel>

            <rect
              x={274}
              y={30}
              width={52}
              height={46}
              rx={6}
              fill="#f7faf8"
              stroke="var(--figure-line)"
              strokeDasharray="4 3"
            />
            <SubLabel x={300} y={48} tone="muted" bold size={10}>
              右隣
            </SubLabel>
            <SubLabel x={300} y={65} tone="muted" size={9.5}>
              空き
            </SubLabel>

            {/* A+B を括る赤ブラケット → 結論へ直結 */}
            <path d="M14 80V88H270V80" stroke="var(--bad)" strokeWidth="1.6" fill="none" />
            <SubLabel x={170} y={104} tone="bad" bold size={10.2}>
              × /25 は 128 の倍数開始 → .128/25（A と衝突！）
            </SubLabel>
            <Arrow d="M170 110V132" tone="bad" />
            <Box
              x={14}
              y={132}
              w={312}
              h={60}
              label="× /25 拡張不可（右が空きでも不可）"
              detail="空き領域へ新規の /25・/24 サブネットを作成して移行"
              tone="bad"
            />

            {/* 別枠：対象 B の予約 4 IP 内訳 */}
            <rect x={14} y={208} width={312} height={108} rx={8} fill="white" stroke="var(--figure-line)" />
            <SubLabel x={24} y={228} align="start" tone="blue" bold size={11}>
              参考：対象 B（.192/26）の予約 4 IP（利用可能 60）
            </SubLabel>
            <rect x={24} y={238} width={56} height={58} rx={6} fill="#ffebe4" stroke="var(--bad)" />
            <SubLabel x={52} y={261} tone="bad" bold size={9} mono>.192/.193</SubLabel>
            <SubLabel x={52} y={280} tone="ink" size={9.2}>先頭2予約</SubLabel>

            <rect x={84} y={238} width={172} height={58} rx={6} fill="#eaf3f7" stroke="#1f5f7a" strokeWidth={1.4} />
            <SubLabel x={170} y={262} tone="blue" bold size={12.5}>利用可能 60 個</SubLabel>
            <SubLabel x={170} y={281} tone="ink" size={10.5} mono>.194 〜 .253</SubLabel>

            <rect x={260} y={238} width={56} height={58} rx={6} fill="#ffebe4" stroke="var(--bad)" />
            <SubLabel x={288} y={261} tone="bad" bold size={9} mono>.254/.255</SubLabel>
            <SubLabel x={288} y={280} tone="ink" size={9.2}>末尾2予約</SubLabel>

            <SubLabel x={170} y={338} tone="muted" size={10.5}>
              ※ セカンダリ IPv4 範囲には先頭 2・末尾 2 の 4 予約なし
            </SubLabel>
          </>
        )}
      </Plot>
    </div>
  );
}

/* ============================================================================
 * Part 2: ルート最長一致（図 2-1）＋ NIC 分散 FW（図 2-2）＋ IAP 4 関所（図 2-3）
 * ============================================================================ */
export function RouteFirewallStatefulViz() {
  const routeState = useState(0);
  const fwState = useState(0);
  const iapState = useState(0);

  const isNarrow = routeState[0] === 0;
  const fw = fwState[0];
  const fwTie = fw === 0;
  const fwReply = fw === 1;
  const fwRevNew = fw === 2;

  const iap = iapState[0];
  const iapOk = iap === 0;
  const iapNoIam = iap === 1;
  const iapNoFw = iap === 2;
  const iapNoSshd = iap === 3;

  return (
    <div className="study-plots">
      <p className="plot-intro">
        ルート選択（道案内）とファイアウォール（門番）は判定ルールがまったく別物だ。まずルーティングから。同じ宛先に複数の同種カスタム静的ルートが一致したとき、優先度番号より先に <strong>最長プレフィックス一致（より狭い範囲）</strong> が勝つ。
      </p>
      <Plot
        question="広い /16（優先度 100）と狭い /24（優先度 500）、どちらへ進む？"
        height={332}
        controls={
          <Switch label="宛先 IP を切替" state={routeState} choices={['192.168.10.25（両一致）', '192.168.20.25（/16 のみ）']} />
        }
        description={
          isNarrow
            ? '192.168.10.25は広い192.168.0.0/16（優先度100）と狭い192.168.10.0/24（優先度500）の両方に含まれ、最長一致で狭い/24の転送先Bへ進む。'
            : '192.168.20.25は/24の範囲外であり、広い192.168.0.0/16のみに一致して転送先Aへ進む。'
        }
        caption={
          isNarrow
            ? '192.168.10.25 は /16 と /24 の両方に含まれます。優先度番号は /16（100）の方が小さくても、より狭い /24（最長一致）が優先されて転送先 B が選ばれます。'
            : '192.168.20.25 は /24 の外側なので、広い /16 だけに一致して転送先 A へ進みます。なお既存サブネットと完全一致または内側に収まる静的ルートは作成できず、サブネットルートが優先されます。'
        }
      >
        {/* 外枠：/16 */}
        <rect
          x={12}
          y={10}
          width={316}
          height={186}
          rx={10}
          fill="#eaf3f7"
          stroke="#1f5f7a"
          strokeWidth={isNarrow ? 1.4 : 2.2}
        />
        <SubLabel x={22} y={30} align="start" tone="blue" bold size={11.5} mono>
          ルート X：192.168.0.0/16（広い：65,536 個）
        </SubLabel>
        <SubLabel x={22} y={48} align="start" tone="ink" size={11}>
          優先度 100（高優先・番号小）→ 転送先 A
        </SubLabel>

        {/* 内枠：/24 */}
        <rect
          x={26}
          y={62}
          width={288}
          height={86}
          rx={8}
          fill="#d1f4df"
          stroke="var(--green)"
          strokeWidth={isNarrow ? 2.2 : 1.3}
        />
        <SubLabel x={36} y={82} align="start" tone="green" bold size={11.5} mono>
          ルート Y：192.168.10.0/24（狭い：256 個）
        </SubLabel>
        <SubLabel x={36} y={100} align="start" tone="ink" size={11}>
          優先度 500（低優先・番号大）→ 転送先 B
        </SubLabel>

        {isNarrow ? (
          <>
            <rect x={60} y={110} width={220} height={28} rx={6} fill="white" stroke="var(--green)" strokeWidth={1.6} />
            <SubLabel x={170} y={129} tone="green" bold size={12} mono>
              ● 宛先：192.168.10.25
            </SubLabel>
          </>
        ) : (
          <>
            <rect x={60} y={158} width={220} height={28} rx={6} fill="white" stroke="#1f5f7a" strokeWidth={1.6} />
            <SubLabel x={170} y={177} tone="blue" bold size={12} mono>
              ● 宛先：192.168.20.25（/24 の外）
            </SubLabel>
          </>
        )}

        {/* 転送先ボックス 2 つ */}
        {isNarrow ? (
          <Arrow d="M170 148V224H250V242" tone="green" />
        ) : (
          <BlueArrow d="M170 186V224H90V242" />
        )}

        <Box
          x={14}
          y={242}
          w={150}
          h={68}
          label="転送先 A（/16）"
          detail={isNarrow ? '不採用（広い）' : '✓ 採用（X のみ一致）'}
          tone={isNarrow ? 'muted' : 'green'}
        />
        <Box
          x={176}
          y={242}
          w={150}
          h={68}
          label="転送先 B（/24）"
          detail={isNarrow ? '✓ 採用（最長一致）' : '範囲外'}
          tone={isNarrow ? 'green' : 'muted'}
        />
      </Plot>

      <p className="plot-intro">
        次に VPC ファイアウォール。中央の壁ではなく <strong>各 VM の NIC 境界</strong> で評価され、最長一致ではなく <strong>優先度番号（同順位は DENY 勝ち）</strong> で決まる。一度許可された接続の応答と、逆方向からの新規接続の扱いの差を確かめる。
      </p>
      <Plot
        question="同順位の勝敗と、ステートフル応答 vs 逆方向新規は？"
        height={386}
        controls={
          <Switch
            label="FW の状態を切替"
            state={fwState}
            choices={['同順位 1000（DENY 勝）', 'DENY 1200（往復許可）', '逆方向の新規 :8080']}
          />
        }
        description={
          fwTie
            ? 'VM-BのNICで優先度1000のALLOWと1000のDENYが同時一致。同順位はDENYが勝ちVM-Bへ未到達。'
            : fwReply
              ? 'DENYを1200に下げると1000のALLOWが勝ち通過。VM-BからVM-Aへの応答（IP:ポート反転）はステートフルで逆方向ルール不要の自動許可。'
              : 'VM-BからVM-Aの8080番へ新しく接続を開始すると既存接続の応答ではないため、VM-Aの暗黙Ingress DENY（65535）で遮断される。'
        }
        caption={
          [
            'FW に最長一致はありません。送信元が狭い tag:app（ALLOW 1000）より、同じ優先度 1000 の DENY が必ず勝ち、VM-B の NIC で遮断されます。',
            'DENY を 1200 に下げると 1000 の ALLOW が先勝ちします。追跡中の応答（.6:8080 → .5:51234）は VM-A の Ingress ルールを書かなくても自動通過します。',
            '同じ 8080 番宛てでも、相手から新しく開始した接続（.6:53000 → .5:8080）は別コネクションです。VM-A の暗黙 Ingress DENY（65535）で止まります。',
          ][fw]
        }
      >
        {/* VM-A（上段） */}
        <rect x={12} y={8} width={316} height={110} rx={10} fill="white" stroke="var(--ink)" />
        <SubLabel x={24} y={26} align="start" tone="ink" bold size={12}>
          VM-A（10.10.1.5 ／ tag: app）
        </SubLabel>
        <Box x={22} y={34} w={92} h={72} label="Egress" detail="暗黙 Allow" tone="green" />
        <Box
          x={124}
          y={34}
          w={92}
          h={72}
          label="追跡応答"
          detail={fwReply ? '✓ 自動許可' : '—'}
          tone={fwReply ? 'green' : 'muted'}
        />
        <Box
          x={226}
          y={34}
          w={92}
          h={72}
          label="Ingress"
          detail={fwRevNew ? '× 65535遮断' : '暗黙 Deny'}
          tone={fwRevNew ? 'bad' : 'muted'}
        />

        {/* 中央の通信帯 */}
        {fwTie && (
          <>
            <Arrow d="M68 118V200" tone="bad" />
            <rect x={86} y={142} width={236} height={36} rx={6} fill="#ffebe4" stroke="var(--bad)" />
            <SubLabel x={204} y={158} tone="bad" bold size={11} mono>
              新規① .5:51234 → .6:8080
            </SubLabel>
            <SubLabel x={204} y={173} tone="bad" bold size={10.5}>
              VM-B NIC で同順位 DENY が勝ち遮断
            </SubLabel>
          </>
        )}
        {fwReply && (
          <>
            <Arrow d="M68 118V200" tone="green" />
            <Arrow d="M166 200V118" tone="green" dashed />
            <rect x={176} y={136} width={154} height={46} rx={6} fill="#d1f4df" stroke="var(--green)" />
            <SubLabel x={253} y={155} tone="green" bold size={10} mono>
              往 .5:51234 → .6:8080
            </SubLabel>
            <SubLabel x={253} y={172} tone="green" bold size={10} mono>
              復 .6:8080 → .5:51234 ✓
            </SubLabel>
          </>
        )}
        {fwRevNew && (
          <>
            <Arrow d="M272 200V118" tone="bad" />
            <rect x={16} y={138} width={244} height={42} rx={6} fill="#ffebe4" stroke="var(--bad)" />
            <SubLabel x={138} y={155} tone="bad" bold size={11} mono>
              逆方向の新規② .6:53000 → .5:8080
            </SubLabel>
            <SubLabel x={138} y={172} tone="bad" bold size={10.5}>
              別コネクションのため VM-A NIC で遮断
            </SubLabel>
          </>
        )}

        {/* VM-B（下段） */}
        <rect x={12} y={200} width={316} height={176} rx={10} fill="white" stroke="var(--ink)" />
        <SubLabel x={24} y={219} align="start" tone="ink" bold size={12}>
          VM-B（10.10.1.6 ／ tag: search）NIC 評価
        </SubLabel>

        <Box
          x={22}
          y={228}
          w={144}
          h={62}
          label={fwRevNew ? 'VM-B Egress' : fwTie ? '優先度1000 DENY' : '優先度1000 ALLOW'}
          detail={fwRevNew ? '暗黙 Allow で発信可' : fwTie ? '10.10.0.0/16 :8080(勝)' : 'app→search :8080 ✓'}
          tone={fwRevNew ? 'ink' : fwTie ? 'bad' : 'green'}
        />
        <Box
          x={174}
          y={228}
          w={144}
          h={62}
          label={fwRevNew ? 'VM-B Ingress ルール' : fwTie ? '優先度1000 ALLOW' : '優先度1200 DENY'}
          detail={fwRevNew ? '今回未使用（発信側）' : fwTie ? 'app→search :8080(負)' : '10.10.0.0/16 :8080'}
          tone="muted"
        />

        <Box
          x={22}
          y={302}
          w={296}
          h={60}
          label={fwTie ? '× VM-B :8080 未到達' : fwReply ? '✓ :8080 到達 → 応答を反転返却' : 'VM-B から :8080 へ新規発信'}
          detail={
            fwTie
              ? 'パケットは NIC で破棄（タイムアウト）'
              : fwReply
                ? 'ステートフル追跡により VM-A へ自動帰還'
                : '送信 Egress は暗黙許可でも VM-A 受信で遮断'
          }
          tone={fwTie ? 'bad' : fwReply ? 'green' : 'ink'}
        />
      </Plot>

      <p className="plot-intro">
        最後に、外部 IP を持たないプライベート VM へパブリック IP や踏み台なしで安全にログインする <strong>IAP TCP 転送</strong>。次の 4 つの関所がすべて揃って初めて SSH が成立し、1 つでも欠けるとそこで止まる。
      </p>
      <Plot
        question="外部 IP なし VM への IAP SSH：4 関所のどこが欠けると止まる？"
        height={380}
        controls={
          <Switch
            label="欠ける条件を切替"
            state={iapState}
            choices={['4 条件すべて揃う', '① IAM なし', '② FW なし', '③ sshd 停止']}
          />
        }
        description={
          iapOk
            ? '運用者からIAP(35.235.240.0/20)経由で、IAMのiap.tunnelResourceAccessor、VPC Ingress FWのtcp:22許可、VM内sshd待ち受け、OS LoginまたはSSH鍵認証の4条件が揃いSSH成功。'
            : iapNoIam
              ? '1つ目のIAM権限が欠けているため、IAPトンネルを開く前に拒否され、VPC FWやVMには未到達。'
              : iapNoFw
                ? 'IAMは通ったが2つ目のVPC Ingress FW（35.235.240.0/20→tcp:22）がないためVMのNICで破棄されタイムアウト。'
                : 'IAMとVPC FWを通過してVMのOSまで届いたが、3つ目のVM内sshdが22番で待ち受けていないため接続拒否で失敗し、OS Login認証へ進めない。'
        }
        caption={
          [
            '運用者 → IAP（35.235.240.0/20）→ 外部 IP なし VM の順に進み、① IAM → ② FW → ③ VM の sshd (:22) → ④ OS Login または SSH 鍵認証の 4 条件が揃えば SSH できます。',
            'IAP ではネットワーク到達より先に IAM が効きます。roles/iap.tunnelResourceAccessor がないとトンネル自体が開けません。',
            'IAM を持っていても VPC FW は迂回できません。IAP の送信元範囲 35.235.240.0/20 からの tcp:22 Ingress 許可が必須です（22 番を DENY すると自分も締め出されます）。',
            'IAM も VPC FW も通過して VM の OS まで到達していますが、sshd が 22 番で待ち受けていないため接続拒否になり認証段へ進めません。パブリック IP ではなく VM 内の sshd や OS FW を直します。',
          ][iap]
        }
      >
        <rect x={18} y={8} width={304} height={26} rx={6} fill="#eaf3f7" stroke="#1f5f7a" />
        <SubLabel x={170} y={25} tone="blue" bold size={10.2}>
          運用者 → IAP（35.235.240.0/20）→ 外部 IP なし VM
        </SubLabel>

        <Box
          x={18}
          y={44}
          w={304}
          h={56}
          label={iapNoIam ? '× ① 利用者 IAM（不足）' : '✓ ① 利用者 IAM'}
          detail="roles/iap.tunnelResourceAccessor（最初の関所）"
          tone={iapNoIam ? 'bad' : 'green'}
        />
        {iapNoIam ? (
          <UnreachedLine d="M170 100V126" />
        ) : (
          <Arrow d="M170 100V126" tone={iapNoFw ? 'bad' : 'green'} />
        )}

        <Box
          x={18}
          y={126}
          w={304}
          h={56}
          label={iapNoFw ? '× ② VPC Ingress FW（未許可）' : iapNoIam ? '② VPC Ingress FW（未到達）' : '✓ ② VPC Ingress FW'}
          detail="送信元 35.235.240.0/20 → tcp:22 を許可"
          tone={iapNoFw ? 'bad' : iapNoIam ? 'muted' : 'green'}
        />
        {iapNoIam || iapNoFw ? (
          <UnreachedLine d="M170 182V208" />
        ) : (
          <Arrow d="M170 182V208" tone={iapNoSshd ? 'bad' : 'green'} />
        )}

        <Box
          x={18}
          y={208}
          w={304}
          h={56}
          label={
            iapNoSshd
              ? '× ③ VM の sshd 停止（接続拒否）'
              : iapNoIam || iapNoFw
                ? '③ VM の sshd (:22)（未到達）'
                : '✓ ③ VM の sshd (:22 待ち受け)'
          }
          detail={iapNoSshd ? 'FW 通過済・VM 内で sshd が未起動' : 'TCP 接続を VM の 22 番ポートで受付'}
          tone={iapNoSshd ? 'bad' : iapNoIam || iapNoFw ? 'muted' : 'green'}
        />
        {iapNoIam || iapNoFw || iapNoSshd ? (
          <UnreachedLine d="M170 264V290" />
        ) : (
          <Arrow d="M170 264V290" tone="green" />
        )}

        <Box
          x={18}
          y={290}
          w={304}
          h={62}
          label={
            iapOk
              ? '✓ ④ OS Login または SSH 鍵 → 成立'
              : '④ OS Login または SSH 鍵（未到達）'
          }
          detail="compute.osLogin 等（SA 紐付時は操作者に actAs）"
          tone={iapOk ? 'green' : 'muted'}
        />
      </Plot>
    </div>
  );
}

/* ============================================================================
 * Part 3: PGA vs Public NAT（図 3-1）＋ 2 台 VM の NAT ポート変換表（図 3-2）
 * ============================================================================ */
export function PgaCloudNatViz() {
  const pathState = useState(0);
  const natState = useState(0);

  const pm = pathState[0];
  const isPgaOnly = pm === 0;
  const isNatAdded = pm === 1;
  const isNatRemove = pm === 2;

  const isInbound = natState[0] === 1;

  return (
    <div className="study-plots">
      <p className="plot-intro">
        外部 IP を外した VM は、デフォルトルートが残っていても外へ出られない。宛先が <strong>Google API（GCS 等）だけならサブネット設定の PGA</strong>、<strong>一般インターネットへ出すなら Public Cloud NAT</strong> を使う。Cloud Router が中継箱ではない点と、NAT 削除時の罠も確認する。
      </p>
      <Plot
        question="PGA と Public Cloud NAT、通信経路と相互作用はどう違う？"
        height={398}
        controls={
          <Switch
            label="サブネット構成を切替"
            state={pathState}
            choices={['PGA のみ ON', 'Public NAT 追加', 'NAT 削除時の罠']}
          />
        }
        description={
          isPgaOnly
            ? 'サブネット設定PGAのみON。VMからGCSへはGoogle内部網で到達するが、一般外部SaaSはNAT不在でタイムアウト。'
            : isNatAdded
              ? 'Public NATを追加すると対象サブネットのPGAは自動有効化され、GCSはNAT変換されずGoogle内部網を通る。一般外部SaaSのみ静的外部IP経由で到達。Cloud Routerは設定配布のみのコントロールプレーン。'
              : '元のサブネット設定がPGA OFFのままPublic NATを削除すると、自動有効だった実効PGAも消え、GCS通信まで途切れる。削除前にPGAを手動ONにする必要がある。'
        }
        caption={
          [
            'Private Google Access（PGA）は独立装置ではなくサブネット設定です。default-internet-gateway ルートを使っても宛先が Google API と判定され Google 内部網に留まります（一般外部は不可）。',
            'Public NAT を適用すると PGA は自動で有効になり、GCS 向け通信は NAT 変換されず Google 内部網を通ります。Cloud Router は設定を配布するコントロールプレーンで、実パケットは通りません。',
            'NAT 稼働中は実効上 PGA が ON でも、サブネット自体の設定値（privateIpGoogleAccess）は自動書換されません。元々 OFF の環境から NAT を消す前に、必ず PGA を明示 ON にして確認します。',
          ][pm]
        }
      >
        {/* 上部：Cloud Router（コントロールプレーン） */}
        <rect
          x={14}
          y={10}
          width={296}
          height={48}
          rx={8}
          fill={isNatAdded ? 'white' : '#f7faf8'}
          stroke={isNatAdded ? 'var(--muted)' : 'var(--figure-line)'}
          strokeDasharray="5 4"
        />
        <SubLabel x={162} y={30} tone={isNatAdded ? 'ink' : 'muted'} bold size={12}>
          Cloud Router（コントロールプレーン）
        </SubLabel>
        <SubLabel x={162} y={48} tone="muted" size={10.2}>
          {isNatAdded ? 'NAT 設定を配布（実パケットは通過しない）' : isNatRemove ? 'NAT 削除済（静的外部 IP は別途解放必須）' : '未作成（PGA だけなら不要）'}
        </SubLabel>

        {/* サブネット（既定ルートは VPC/サブネット側・PGA バッジは左経路の真上） */}
        <rect x={14} y={82} width={296} height={96} rx={10} fill="#f4faf6" stroke="var(--green)" strokeDasharray="5 4" />
        <SubLabel x={24} y={100} align="start" tone="green" bold size={10.5}>
          サブネット 10.20.1.0/24（既定ルート 0.0.0.0/0）
        </SubLabel>
        <Box x={24} y={108} w={276} h={38} label="外部 IP なし VM（10.20.1.5）" detail="内部 IP のみ・パブリック IP なし" tone="ink" />
        <rect
          x={24}
          y={151}
          width={142}
          height={21}
          rx={4}
          fill={isNatRemove ? '#ffebe4' : '#d1f4df'}
          stroke={isNatRemove ? 'var(--bad)' : 'var(--green)'}
        />
        <SubLabel x={95} y={165} tone={isNatRemove ? 'bad' : 'green'} bold size={9.5}>
          {isPgaOnly ? '設定：PGA ON' : isNatAdded ? 'NAT 適用→実効 PGA ON' : '元設定：PGA OFF!'}
        </SubLabel>
        <SubLabel x={236} y={165} tone="muted" size={9.8}>
          一般外部宛て出口
        </SubLabel>

        {/* 分岐矢印：左＝GCS（PGA）、右＝外部 SaaS（NAT） */}
        <Arrow d="M84 178V220" tone={isNatRemove ? 'bad' : 'green'} />
        <SubLabel x={92} y={203} align="start" tone={isNatRemove ? 'bad' : 'green'} bold size={9.8}>
          {isNatRemove ? '× 途切れる' : 'NAT 非経由'}
        </SubLabel>

        <Arrow d="M238 178V220" tone={isNatAdded ? 'green' : 'bad'} />
        <SubLabel x={246} y={203} align="start" tone={isNatAdded ? 'blue' : 'bad'} bold size={9.8}>
          {isNatAdded ? 'NAT 変換' : '出口なし'}
        </SubLabel>

        {/* Cloud Router からの点線設定配布矢印（余白内に明確配置） */}
        {isNatAdded && (
          <>
            <Arrow d="M310 34H328V251H310" tone="muted" dashed />
            <SubLabel x={324} y={72} align="end" tone="muted" bold size={9.5}>
              設定配布
            </SubLabel>
          </>
        )}

        {/* 左中下：Google 内部網 → GCS */}
        <Box
          x={14}
          y={220}
          w={142}
          h={62}
          label={isNatRemove ? '× PGA 失効' : 'Google 内部網'}
          detail={isNatRemove ? '削除前に PGA ON' : '10.20.1.5 のまま到達'}
          tone={isNatRemove ? 'bad' : 'green'}
        />
        <Arrow d="M85 282V310" tone={isNatRemove ? 'bad' : 'green'} dashed={isNatRemove} />
        <Box
          x={14}
          y={310}
          w={142}
          h={72}
          label="Google API"
          detail={isNatRemove ? '× GCS 停止リスク' : '✓ GCS 到達'}
          tone={isNatRemove ? 'bad' : 'green'}
        />

        {/* 右中下：Public Cloud NAT → 外部 SaaS */}
        <Box
          x={168}
          y={220}
          w={142}
          h={62}
          label="Public Cloud NAT"
          detail={isNatAdded ? '静的 IP 34.84.10.20' : '未配置 / 削除済'}
          tone={isNatAdded ? 'green' : 'muted'}
        />
        <Arrow d="M239 282V310" tone={isNatAdded ? 'green' : 'bad'} dashed={!isNatAdded} />
        <Box
          x={168}
          y={310}
          w={142}
          h={72}
          label="外部 SaaS"
          detail={isNatAdded ? '✓ 固定 IP で到達' : '× タイムアウト'}
          tone={isNatAdded ? 'green' : 'bad'}
        />
      </Plot>

      <p className="plot-intro">
        では、1 つの静的外部 IP を 2 台の VM で共有したとき、どうやって応答を迷わず元の VM へ返せるのか。また「同じ外部 IP 宛てに外部から Webhook を送ったら届くのでは？」がなぜ成立しないのかを、NAT の <strong>ポート変換表</strong> で見る。
      </p>
      <Plot
        question="2 台の応答は返せるのに、外部からの新規 Webhook はなぜ弾かれる？"
        height={356}
        controls={
          <Switch
            label="通信方向を切替"
            state={natState}
            choices={['内→外と応答（成功）', '外部から新規 Webhook（破棄）']}
          />
        }
        description={
          isInbound
            ? '外部パートナーから34.84.10.20:443へ新規Webhookが届いても、NATポート変換表に該当エントリがなくVM-AとVM-Bのどちらへ送るか不明なため破棄される。'
            : 'VM-AとVM-Bが同じ送信元ポート51234で発信しても、NATが34.84.10.20:40001と:40002へ別々に変換表へ記録するため、応答パケットを各VMへ正確に返送できる。'
        }
        caption={
          isInbound
            ? 'Cloud NAT は送信専用です。まだ通話していない外部からの新規接続（34.84.10.20:443）は変換表に該当がなく、誰の内線へ繋ぐか判別できないため破棄されます。外部受信には Load Balancing 等を使います。'
            : '2 台の VM が同じ送信元ポート :51234 を使っても、NAT が外部ポート :40001 / :40002 へ振り分けて変換表に控えるため、応答の宛先ポートを逆引きして迷わず元の VM へ戻せます。'
        }
      >
        {/* 上段：2 台の VM */}
        <Box x={14} y={10} w={150} h={62} label="VM-A（内部のみ）" detail="10.20.1.5:51234" tone="ink" />
        <Box x={176} y={10} w={150} h={62} label="VM-B（内部のみ）" detail="10.20.1.6:51234" tone="ink" />

        {/* VM ↔ NAT 矢印 */}
        {!isInbound && (
          <>
            <BlueArrow d="M76 72V110" />
            <BlueArrow d="M102 110V72" dashed />
            <BlueArrow d="M238 72V110" />
            <BlueArrow d="M264 110V72" dashed />
          </>
        )}

        {/* 中段：NAT ポート変換表 */}
        <rect
          x={14}
          y={110}
          width={312}
          height={122}
          rx={10}
          fill="white"
          stroke={isInbound ? 'var(--bad)' : '#1f5f7a'}
          strokeWidth={1.6}
        />
        <rect x={14} y={110} width={312} height={28} rx={10} fill={isInbound ? '#ffebe4' : '#eaf3f7'} />
        <SubLabel x={170} y={129} tone={isInbound ? 'bad' : 'blue'} bold size={11.5}>
          Public Cloud NAT 変換表（34.84.10.20）
        </SubLabel>

        <rect x={24} y={146} width={292} height={28} rx={5} fill="#f7faf8" stroke="var(--figure-line)" />
        <SubLabel x={170} y={165} tone="ink" bold size={11} mono>
          10.20.1.5:51234 ↔ 34.84.10.20:40001
        </SubLabel>

        <rect x={24} y={180} width={292} height={28} rx={5} fill="#f7faf8" stroke="var(--figure-line)" />
        <SubLabel x={170} y={199} tone="ink" bold size={11} mono>
          10.20.1.6:51234 ↔ 34.84.10.20:40002
        </SubLabel>

        <SubLabel x={170} y={225} tone={isInbound ? 'bad' : 'green'} bold size={10.5}>
          {isInbound ? '× 宛先 :443 の新規接続は表になく破棄' : '✓ 応答ポート :40001 / :40002 を逆引き返送'}
        </SubLabel>

        {/* NAT ↔ 外部 SaaS 矢印 */}
        {isInbound ? (
          <>
            <Arrow d="M170 282V238" tone="bad" />
            <SubLabel x={180} y={264} align="start" tone="bad" bold size={10.5}>
              × 新規 :443 遮断
            </SubLabel>
          </>
        ) : (
          <>
            <BlueArrow d="M150 232V282" />
            <BlueArrow d="M190 282V232" dashed />
            <SubLabel x={140} y={262} align="end" tone="blue" size={10.5}>往路</SubLabel>
            <SubLabel x={200} y={262} align="start" tone="blue" size={10.5}>応答</SubLabel>
          </>
        )}

        {/* 下段：外部 SaaS */}
        <Box
          x={14}
          y={282}
          w={312}
          h={62}
          label="外部パートナー SaaS（一般インターネット）"
          detail={isInbound ? '× 新規 Webhook 送信不可（受信には LB 等）' : '✓ 送信元 34.84.10.20 で受信・IP 許可リスト可'}
          tone={isInbound ? 'bad' : 'green'}
        />
      </Plot>
    </div>
  );
}

/* ============================================================================
 * Part 4: Cloud Run 受信（図 4-1）＋ 送信・NAT・リビジョン（図 4-2）＋ IP 容量（図 4-3）
 * ============================================================================ */
export function CloudRunAsymmetricVpcViz() {
  const inState = useState(0);
  const outState = useState(0);
  const ipState = useState(0);

  const im = inState[0];
  const inAll = im === 0;
  const inExtDeny = im === 1;
  const inSameVpc = im === 2;
  const inIamDeny = im === 3;

  const om = outState[0];
  const isPriv = om === 0;
  const isAllNoNat = om === 1;
  const isAllWithNat = om === 2;

  const isRolling = ipState[0] === 1;

  return (
    <div className="study-plots">
      <p className="plot-intro">
        Cloud Run は VPC の外にあるオフィスビルだ。まず <strong>正面受付（受信＝接続①）</strong> を見る。ここには VPC ファイアウォールは効かず、Google Frontend の <strong>① Ingress 設定</strong> と <strong>② IAM（<code>roles/run.invoker</code>）</strong> の 2 関所で判定される。
      </p>
      <Plot
        question="Cloud Run の受信（接続①）：Ingress と IAM はどう効く？"
        height={354}
        controls={
          <Switch
            label="受信パターンを切替"
            state={inState}
            choices={['all（外部から）', 'internal（外部から）', 'internal（同一VPC）', 'IAM 不足 (403)']}
          />
        }
        description={
          inAll
            ? 'ingress=allでは外部クライアントからGoogle FrontendのIngressとIAMを通過しCloud Runのstdoutへ到達する。VPC FWは対象外。'
            : inExtDeny
              ? 'ingress=internalへ外部（または別プロジェクトVPC）からアクセスするとGoogle FrontendのIngress制御で404等になりコンテナ未到達。'
              : inSameVpc
                ? '同一プロジェクトのVPC内VM（サブネットPGA ON）からIDトークン付きで呼ぶと、ingress=internalとIAMの両関所を通過して200 OK。'
                : 'Ingressを通過しても呼び出し元にroles/run.invokerがないとGoogle FrontendのIAM認証で403拒否されコンテナ未到達。'
        }
        caption={
          [
            'VPC ファイアウォールは Cloud Run の受信に効きません。ingress=all では外部から Google Frontend へ届き、IAM 認証を通過するとコンテナが動きます。',
            'ingress=internal は同一プロジェクトの VPC 等からの内部経路だけを許します。外部や別プロジェクト VPC からは入口で 404 等になり stdout は 0 件です。',
            '同一プロジェクトの外部 IP なし VM から internal な Cloud Run を呼ぶには、サブネットの PGA ON に加えて ID トークンと roles/run.invoker が必要です。',
            'ingress=internal を通過しても、認証必須サービスなら IAM の関所が残ります。権限不足は入口で 403 になり、コンテナの stdout には記録されません。',
          ][im]
        }
      >
        <SubLabel x={170} y={20} tone="muted" bold size={11}>
          ※ VPC ファイアウォールは Cloud Run 受信の対象外
        </SubLabel>

        <Box
          x={18}
          y={30}
          w={304}
          h={54}
          label={inSameVpc || inIamDeny ? '同一プロジェクト VPC 内 VM' : '外部クライアント / 別プロジェクト VPC'}
          detail={
            inSameVpc
              ? 'サブネット PGA ON ＋ ID トークン付与'
              : inIamDeny
                ? 'サブネット PGA ON・ID トークン / Invoker 不足'
                : '有効な ID トークンあり'
          }
          tone="ink"
        />
        <BlueArrow d="M170 84V112" />

        {/* Google Frontend 2 関所 */}
        <rect
          x={18}
          y={112}
          width={304}
          height={146}
          rx={10}
          fill="#eaf3f7"
          stroke={inExtDeny || inIamDeny ? 'var(--bad)' : '#1f5f7a'}
          strokeWidth={1.5}
        />
        <SubLabel x={170} y={131} tone="blue" bold size={12}>
          Google Frontend（受信入口）
        </SubLabel>

        <Box
          x={30}
          y={140}
          w={280}
          h={46}
          label={inExtDeny ? '× ① Ingress 制御（internal）' : `✓ ① Ingress 制御（${inAll ? 'all' : 'internal'}）`}
          detail={
            inExtDeny
              ? '外部・別プロジェクト VPC は 404 等で拒否'
              : inSameVpc || inIamDeny
                ? '同一プロジェクト内部経路として通過'
                : '全経路を許可'
          }
          tone={inExtDeny ? 'bad' : 'green'}
        />
        {inExtDeny ? (
          <UnreachedLine d="M170 186V202" />
        ) : (
          <Arrow d="M170 186V202" tone={inIamDeny ? 'bad' : 'green'} />
        )}
        <Box
          x={30}
          y={202}
          w={280}
          h={46}
          label={inIamDeny ? '× ② IAM 認証（403 拒否）' : inExtDeny ? '② IAM 認証（未到達）' : '✓ ② IAM 認証（run.invoker）'}
          detail={inIamDeny ? 'トークン / run.invoker 不足で停止' : inExtDeny ? 'Ingress で停止済み' : '呼び出し元の身元とロールを確認'}
          tone={inIamDeny ? 'bad' : inExtDeny ? 'muted' : 'green'}
        />

        {inExtDeny || inIamDeny ? (
          <UnreachedLine d="M170 258V284" />
        ) : (
          <Arrow d="M170 258V284" tone="green" />
        )}
        <Box
          x={18}
          y={284}
          w={304}
          h={56}
          label="Cloud Run（manual-api）"
          detail={inExtDeny || inIamDeny ? 'stdout: 0件（コンテナ未到達）' : '✓ 200 OK（stdout に記録あり）'}
          tone={inExtDeny || inIamDeny ? 'muted' : 'green'}
        />
      </Plot>

      <p className="plot-intro">
        次に <strong>裏口の社用車ガレージ（送信＝接続②・③）</strong>。Cloud Run が VPC 内の検索 VM や外部 SaaS へ出るとき、<code>vpc-egress</code> の切替と VPC 側の NAT 追加で「何が変わり、リビジョン番号はどう動くか」を追う。
      </p>
      <Plot
        question="Egress と NAT を変えると、通信先とリビジョンはどう動く？"
        height={434}
        controls={
          <Switch
            label="送信構成を切替"
            state={outState}
            choices={['private-ranges-only', 'all-traffic（NAT なし）', 'Public NAT 追加']}
          />
        }
        description={
          isPriv
            ? 'private-ranges-only（rev-001）では検索VM向け接続2だけ専用サブネット10.50.2.0/26を通り、宛先VMのNIC FWはCIDR許可で通過。外部SaaS向け接続3はVPC非経由の既定経路で到達。'
            : isAllNoNat
              ? 'all-trafficへ変えるとイメージ@sha256:a1b2同一のままrev-002が作られる。検索VMは通るが外部SaaS宛てもVPCへ流れNAT不在のため失敗。'
              : 'VPC側へPublic Cloud NATを追加すると接続3が静的外部IP34.84.20.30で回復。VPC側変更のためCloud Runのリビジョンはrev-002のまま増えない。'
        }
        caption={
          [
            '検索 VM の Ingress FW で指定できる送信元は専用サブネットの CIDR（10.50.2.0/26）のみです（Cloud Run のタグや SA は指定不可）。固定 IP 不要なら NAT なしで外部 SaaS へ届きます。',
            'vpc-egress 変更は Cloud Run 実行設定変更なので同じ @sha256:a1b2 のまま rev-002 が作られます。全送信が VPC へ流れるため、NAT 不在では一般外部 SaaS だけ失敗します（Google API 向けも PGA ON 必須）。',
            'VPC 側の NAT・FW・PGA 変更では Cloud Run の新リビジョンは作られません。rev-002 のまま接続③ が固定 IP 34.84.20.30 で回復します。',
          ][om]
        }
      >
        {/* Cloud Run 本体とリビジョン境界を一体化 */}
        <rect x={10} y={8} width={320} height={112} rx={10} fill="#d1f4df" stroke="var(--green)" strokeWidth={1.4} />
        <SubLabel x={22} y={28} align="start" tone="green" bold size={12}>
          Cloud Run（manual-api・VPC の外）
        </SubLabel>
        <SubLabel x={22} y={45} align="start" tone="ink" size={10.5} mono>
          {`vpc-egress=${isPriv ? 'private-ranges-only' : 'all-traffic'}`}
        </SubLabel>
        <rect x={18} y={54} width={304} height={58} rx={7} fill="white" stroke="var(--figure-line)" />
        <SubLabel x={28} y={72} align="start" tone="muted" bold size={10.2} mono>
          イメージ：@sha256:a1b2（再ビルドなし・不変）
        </SubLabel>
        <rect
          x={28}
          y={80}
          width={92}
          height={23}
          rx={5}
          fill={isAllNoNat ? '#fcf6ea' : '#d1f4df'}
          stroke={isAllNoNat ? '#825200' : 'var(--green)'}
        />
        <SubLabel x={74} y={96} tone={isAllNoNat ? 'ink' : 'green'} bold size={11} mono>
          {isPriv ? 'rev-001' : 'rev-002'}
        </SubLabel>
        <SubLabel x={128} y={96} align="start" tone={isAllNoNat ? 'ink' : 'green'} bold size={10.5}>
          {isPriv ? '初期リビジョン' : isAllNoNat ? 'Egress 変更 → 新版生成' : 'NAT 追加 → リビジョン不変'}
        </SubLabel>

        {/* 分岐：左＝VPC 経由、右＝VPC 非経由（private-ranges-only のみ） */}
        <Arrow d="M90 120V160" tone="green" />
        <SubLabel x={98} y={144} align="start" tone="green" bold size={10.5}>
          {isPriv ? '接続②（内部宛て）' : '接続②・③（全送信）'}
        </SubLabel>

        {isPriv && (
          <>
            <BlueArrow d="M262 120V354" />
            <rect x={200} y={132} width={126} height={24} rx={5} fill="#eaf3f7" stroke="#1f5f7a" />
            <SubLabel x={263} y={148} tone="blue" bold size={10}>
              接続③ VPC 非経由
            </SubLabel>
          </>
        )}

        {/* VPC 枠 */}
        <rect
          x={10}
          y={160}
          width={isPriv ? 228 : 320}
          height={182}
          rx={10}
          fill="#f4faf6"
          stroke="var(--green)"
          strokeDasharray="5 4"
        />
        <SubLabel x={20} y={178} align="start" tone="green" bold size={11}>
          VPC（Direct VPC Egress）
        </SubLabel>

        {/* 専用サブネット */}
        <Box
          x={20}
          y={186}
          w={isPriv ? 208 : 300}
          h={44}
          label="専用サブネット 10.50.2.0/26"
          detail="一時 IP 貸出・他サービスと分離推奨"
          tone="ink"
        />

        {/* 検索 VM へ */}
        <Arrow d="M90 230V262" tone="green" />
        <SubLabel x={98} y={250} align="start" tone="green" bold size={9.8}>
          接続②（別サブネット）
        </SubLabel>
        <Box
          x={20}
          y={262}
          w={isPriv ? 208 : 148}
          h={70}
          label="検索 VM（:8080）"
          detail={isPriv ? 'CIDR 10.50.2.0/26 (src-tag不可)' : 'CIDR許可 (src-tag不可)'}
          tone="green"
        />

        {/* all-traffic 時の NAT 枠 */}
        {!isPriv && (
          <>
            <Arrow d="M250 230V262" tone={isAllWithNat ? 'green' : 'bad'} />
            <SubLabel x={258} y={250} align="start" tone={isAllWithNat ? 'green' : 'bad'} bold size={10}>
              接続③
            </SubLabel>
            <Box
              x={178}
              y={262}
              w={142}
              h={70}
              label="Public Cloud NAT"
              detail={isAllWithNat ? '✓ 34.84.20.30 変換' : '× 未配置で遮断'}
              tone={isAllWithNat ? 'green' : 'bad'}
            />
            {isAllNoNat ? (
              <UnreachedLine d="M250 332V356" />
            ) : (
              <Arrow d="M250 332V356" tone="green" />
            )}
          </>
        )}

        {/* 下段：外部 SaaS */}
        <Box
          x={14}
          y={356}
          w={312}
          h={66}
          label="外部パートナー SaaS（一般公開 IP）"
          detail={
            isPriv
              ? '✓ 既定経路で到達（固定 IP なし・NAT 不要）'
              : isAllNoNat
                ? '× NAT 不在のため出口で失敗（タイムアウト）'
                : '✓ 固定送信元 IP 34.84.20.30 で到達回復'
          }
          tone={isAllNoNat ? 'bad' : 'green'}
        />
      </Plot>

      <p className="plot-intro">
        最後に、実務で見落としやすい Direct VPC Egress の <strong>サブネット IP 容量</strong>。最低サイズは <code>/26</code>（先頭 2・末尾 2 予約で利用可能 60 IP）だが、最大インスタンス数の <strong>2 倍</strong> を見込む設計目安（16 IP＝<code>/28</code> 単位予約・縮小後も最大 20 分間保持）で考える必要がある。
      </p>
      <Plot
        question="/26（利用可能 60 IP）がローリング更新で危なくなる理由は？"
        height={328}
        controls={
          <Switch
            label="稼働フェーズを切替"
            state={ipState}
            choices={['定常時：12 台', '更新中：旧 12 ＋ 新 18 台']}
          />
        }
        description={
          isRolling
            ? '先頭2個と末尾2個が予約された/26（利用可能60 IP）で、Cloud Runローリング更新中に旧12台(24 IP)と新18台(36 IP)の計30台×2=60 IPへ到達。上限いっぱいで/28単位確保による断片化や20分保持の余裕がなく枯渇リスクが高い。'
            : '先頭2個と末尾2個が予約された/26（利用可能60 IP）で、定常12台×2=24 IPはブロック1(14 IP)とブロック2(10 IP使用+6余り)に収まり、ブロック3・4（計30 IP）に空きがある。'
        }
        caption={
          isRolling
            ? '切替中は設計目安 2 倍で (12+18)×2 = 60 IP となり /26 の利用可能上限いっぱいです。さらに /28（16 IP）単位の確保で断片化（余り枠）が生じたり縮小後最大 20 分の保持が重なると枠不足で枯渇リスクが高くなるため、/25 や /24 を検討します（図はブロック 2 に 6 IP の余り枠が生じた一例）。'
            : '定常 12 台なら設計目安の 2 倍で 24 IP（ブロック 1 の 14 IP ＋ ブロック 2 の 10 IP）を消費し、残 2 ブロック（30 IP）に余裕があります。ただし更新時の重複を見込まずに /26 にすると後から枯渇します。'
        }
      >
        <rect x={12} y={10} width={316} height={224} rx={10} fill="white" stroke={isRolling ? 'var(--bad)' : 'var(--green)'} strokeWidth={1.5} />
        <SubLabel x={22} y={30} align="start" tone="ink" bold size={10.2}>
          Direct VPC /26（固定予約4・可60 IP・/28単位確保）
        </SubLabel>
        <SubLabel x={22} y={48} align="start" tone={isRolling ? 'bad' : 'green'} bold size={10.2} mono>
          {isRolling ? '目安 1台×2 IP：旧24＋新36 = 60 IP（断片化例）' : '目安 1台×2 IP：定常12台×2 = 24 IP（2ブロック確保）'}
        </SubLabel>

        {/* 4 つの /28（16 IP）ブロック（先頭 2・末尾 2 予約を Part 1 と一致、役割別に色分け） */}
        {[
          {
            idx: 0,
            title: 'ブロック 1（/28）',
            cap: '先頭予約2＋可14 IP',
            kind: isRolling ? 'alloc' : 'ok',
            label: isRolling ? '旧割当 14 IP（満杯）' : '使用中 14 IP',
          },
          {
            idx: 1,
            title: 'ブロック 2（/28）',
            cap: '利用可能 16 IP',
            kind: isRolling ? 'frag' : 'ok',
            label: isRolling ? '旧10＋余り6（断片化）' : '使用 10＋確保余り 6',
          },
          {
            idx: 2,
            title: 'ブロック 3（/28）',
            cap: '利用可能 16 IP',
            kind: isRolling ? 'alloc' : 'free',
            label: isRolling ? '新割当 16 IP（満杯）' : '空き（16 IP 可）',
          },
          {
            idx: 3,
            title: 'ブロック 4（/28）',
            cap: '可14 IP＋末尾予約2',
            kind: isRolling ? 'short' : 'free',
            label: isRolling ? '新20必要・枠14(6不足!)' : '空き（14 IP 可）',
          },
        ].map((b) => {
          const col = b.idx % 2;
          const row = Math.floor(b.idx / 2);
          const x = 22 + col * 152;
          const y = 62 + row * 80;
          const fill =
            b.kind === 'short'
              ? '#ffebe4'
              : b.kind === 'frag'
                ? '#fcf6ea'
                : b.kind === 'alloc'
                  ? '#eaf3f7'
                  : b.kind === 'ok'
                    ? '#d1f4df'
                    : '#f7faf8';
          const stroke =
            b.kind === 'short'
              ? 'var(--bad)'
              : b.kind === 'frag'
                ? '#825200'
                : b.kind === 'alloc'
                  ? '#1f5f7a'
                  : b.kind === 'ok'
                    ? 'var(--green)'
                    : 'var(--figure-line)';
          const textTone: 'bad' | 'blue' | 'green' | 'ink' | 'muted' =
            b.kind === 'short'
              ? 'bad'
              : b.kind === 'frag'
                ? 'ink'
                : b.kind === 'alloc'
                  ? 'blue'
                  : b.kind === 'ok'
                    ? 'green'
                    : 'muted';
          return (
            <g key={b.title}>
              <rect
                x={x}
                y={y}
                width={144}
                height={68}
                rx={8}
                fill={fill}
                stroke={stroke}
                strokeDasharray={b.kind === 'free' ? '4 4' : undefined}
              />
              <SubLabel x={x + 72} y={y + 22} tone={textTone} bold size={11.5}>
                {b.title}
              </SubLabel>
              <SubLabel x={x + 72} y={y + 40} tone="muted" size={9.8} mono>
                {b.cap}
              </SubLabel>
              <SubLabel x={x + 72} y={y + 58} tone={textTone} bold size={10.5}>
                {b.label}
              </SubLabel>
            </g>
          );
        })}

        <Box
          x={12}
          y={248}
          w={316}
          h={66}
          label={isRolling ? '× /26 は上限 60 IP・断片化で枯渇リスク高' : '✓ 定常時は余裕あり（残 30 IP 空き）'}
          detail={
            isRolling
              ? '縮小後最大 20 分保持 → /25・/24 を検討'
              : '専用分離（粒度）とサイズ（容量）を分けて設計'
          }
          tone={isRolling ? 'bad' : 'green'}
        />
      </Plot>
    </div>
  );
}
