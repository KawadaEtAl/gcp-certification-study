import { useState } from 'react';
import { ChoiceGroup, Insight } from '../ui/Diagrams';

const INK = '#1b211e';
const MUTED = '#5d645f';
const GREEN = '#136843';
const GREEN_BG = '#e6f5ec';
const BAD = '#993d2e';
const BAD_BG = '#fdece8';
const LINE = '#b6c5bb';
const VPC_BG = '#f4faf6';
const BLUE = '#1f5f7a';
const BLUE_BG = '#eaf3f7';
const WARN_BG = '#f5f2e8';
const WARN = '#8a6d2f';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const SANS = "-apple-system, BlinkMacSystemFont, 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif";

function ArrowDefs({ id }: { id: string }) {
  return (
    <defs>
      <marker id={`${id}-green`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1 1.5L9 5L1 8.5Z" fill={GREEN} />
      </marker>
      <marker id={`${id}-blue`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1 1.5L9 5L1 8.5Z" fill={BLUE} />
      </marker>
      <marker id={`${id}-bad`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1 1.5L9 5L1 8.5Z" fill={BAD} />
      </marker>
      <marker id={`${id}-muted`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1 1.5L9 5L1 8.5Z" fill={MUTED} />
      </marker>
    </defs>
  );
}

/* ============================================================================
 * Part 0: 1 件の通信の裏側（DNS・TCP・HTTP）と 2 つの独立した接続
 * ============================================================================ */
export function Week5ConnectionMapViz() {
  const [mode, setMode] = useState(0);
  const modes = [
    '正常（200 OK）',
    '接続① Ingress 拒否（404）',
    '接続① IAM 拒否（403）',
    '接続② FW 遮断（タイムアウト）',
    '接続② 未待ち受け（接続拒否）',
  ] as const;

  const isOk = mode === 0;
  const isIngressDeny = mode === 1;
  const isIamDeny = mode === 2;
  const isEntryDeny = isIngressDeny || isIamDeny;
  const isFwDrop = mode === 3;
  const isRefused = mode === 4;

  // 接続①（利用者→Google Frontend：HTTPS）の 4 段階
  const conn1Stages = [
    { name: '1. DNS', state: 'ok', x: 146, w: 66 },
    { name: '2. TCP (:443)', state: 'ok', x: 218, w: 92 },
    { name: '3. TLS 終端', state: 'ok', x: 316, w: 84 },
    {
      name: isIngressDeny ? '4. HTTP 404' : isIamDeny ? '4. HTTP 403' : isOk ? '4. HTTP 200' : isRefused ? '4. HTTP 502' : '4. HTTP 502/504',
      state: isOk ? 'ok' : 'bad',
      x: 406,
      w: 108,
    },
  ];

  // 接続②（Cloud Run→検索 VM：VPC 内平文 HTTP、TLS なし）
  const conn2Stages = [
    {
      name: isEntryDeny ? 'TCP :8080（未発生）' : isFwDrop ? 'TCP :8080 タイムアウト' : isRefused ? 'TCP :8080 接続拒否(RST)' : 'TCP :8080 確立',
      state: isEntryDeny ? 'idle' : isOk ? 'ok' : 'bad',
      x: 564,
      w: 158,
    },
    {
      name: isEntryDeny ? '平文 HTTP（未発生）' : isOk ? '平文 HTTP 200' : '平文 HTTP（未到達）',
      state: isEntryDeny ? 'idle' : isOk ? 'ok' : 'warn',
      x: 728,
      w: 120,
    },
  ];

  const stageStyle = (s: string) => {
    if (s === 'ok') return { bg: GREEN_BG, stroke: GREEN, text: INK };
    if (s === 'bad') return { bg: BAD_BG, stroke: BAD, text: BAD };
    if (s === 'warn') return { bg: WARN_BG, stroke: WARN, text: INK };
    return { bg: '#f4f6f5', stroke: LINE, text: MUTED };
  };

  const insights = [
    {
      title: '接続① と接続② は別の TCP 接続：入口プロキシ終端後にアプリが VPC へ新接続を開く',
      body: '利用者の接続①（HTTPS）は Google Frontend（Ingress・IAM）で TCP/TLS 終端され、リクエストが Cloud Run へ渡されます。Cloud Run コンテナは専用サブネット（10.50.2.0/26）から検索 VM（10.50.1.10:8080）へ平文 HTTP の接続② を開き、応答を得てから接続① で 200 を返します。',
    },
    {
      title: '接続① の ① Ingress 制御で弾かれると、IAM 判定・Cloud Run・接続② へ進まない',
      body: 'ingress=internal のサービスへ外部経路からアクセスすると、Google Frontend の入口で 404 等が返り、コンテナの stdout ログは 0 件です。HTTP 応答が返った時点で、接続① の DNS・TCP・TLS までは成功しています。',
    },
    {
      title: '① Ingress を通っても ② IAM 認証（roles/run.invoker）が足りないと入口で 403 になる',
      body: '経路の許可（Ingress）と実行主体の許可（IAM）は別の関所です。IAM 不足も Google Frontend で止まるため、コンテナの stdout ログは 0 件のままです。',
    },
    {
      title: '接続② が検索 VM の NIC FW で破棄されると、応答が返らず接続タイムアウトになる',
      body: '接続① の IAM は通過してアプリが動いています。検索 VM の NIC でパケットが静かに破棄されるため接続② がタイムアウトし、Cloud Run から利用者へ 502/504 が返ります（IAM を増やしても直りません）。',
    },
    {
      title: 'FW を通って OS まで届いたのに 8080 番で待ち受けがないと、即座に接続拒否になる',
      body: 'タイムアウト（FW 破棄）と違い、パケットが検索 VM の OS まで到達したため OS が即座に TCP RST（Connection refused）を返します。VPC FW ではなく VM 側のプロセス起動・0.0.0.0 バインド・OS FW を確認します。',
    },
  ][mode];

  return (
    <div className="w5-viz-root">
      <div className="standalone sheet w5-canvas">
        <div className="w5-controls">
          <ChoiceGroup label="通信シナリオを切替" choices={modes} value={mode} onChange={setMode} />
        </div>
        <svg viewBox="0 0 880 430" className="w5-svg" role="img" aria-label="利用者からCloud Runへの接続1とCloud Runから検索VMへの接続2の構造図">
          <ArrowDefs id="w5p0" />

          {/* 上段：接続別のプロトコル段階帯 */}
          <rect x="20" y="12" width="504" height="58" rx="10" fill="#fff" stroke={BLUE} strokeWidth="1.2" />
          <text x="32" y="30" fontSize="11" fontWeight="700" fill={BLUE} fontFamily={SANS}>
            接続① の段階（HTTPS）
          </text>
          <text x="32" y="54" fontSize="10" fill={MUTED} fontFamily={SANS}>
            入口プロキシ終端
          </text>
          {conn1Stages.map((l) => {
            const st = stageStyle(l.state);
            return (
              <g key={l.name}>
                <rect x={l.x} y="37" width={l.w} height="24" rx="5" fill={st.bg} stroke={st.stroke} strokeWidth="1" />
                <text x={l.x + l.w / 2} y="53" textAnchor="middle" fontSize="10" fontWeight="700" fill={st.text} fontFamily={SANS}>
                  {l.name}
                </text>
              </g>
            );
          })}

          <rect x="536" y="12" width="324" height="58" rx="10" fill="#fff" stroke={GREEN} strokeWidth="1.2" />
          <text x="550" y="30" fontSize="11" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            接続② の段階（VPC 内 平文 HTTP・TLS なし）
          </text>
          {conn2Stages.map((l) => {
            const st = stageStyle(l.state);
            return (
              <g key={l.name}>
                <rect x={l.x} y="37" width={l.w} height="24" rx="5" fill={st.bg} stroke={st.stroke} strokeWidth="1" />
                <text x={l.x + l.w / 2} y="53" textAnchor="middle" fontSize="9.8" fontWeight="700" fill={st.text} fontFamily={SANS}>
                  {l.name}
                </text>
              </g>
            );
          })}

          {/* 左側：VPC の外（マネージド空間） */}
          <rect x="20" y="84" width="466" height="292" rx="14" fill="#fff" stroke={LINE} strokeWidth="1.3" />
          <text x="34" y="106" fontSize="11.5" fontWeight="700" fill={MUTED} fontFamily={SANS}>
            VPC の外（Google マネージド空間：VPC FW 対象外）
          </text>

          {/* 右側：VPC ネットワーク（2 サブネット明示） */}
          <rect x="500" y="84" width="360" height="292" rx="14" fill={VPC_BG} stroke={GREEN} strokeWidth="1.6" strokeDasharray="7 4" />
          <text x="514" y="106" fontSize="11.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            VPC ネットワーク（2 つのサブネットを自動ルートで接続）
          </text>

          {/* ノード 1：利用者 */}
          <rect x="32" y="150" width="98" height="122" rx="10" fill="#f7f9f8" stroke={INK} strokeWidth="1.5" />
          <text x="81" y="176" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} fontFamily={SANS}>
            利用者
          </text>
          <text x="81" y="195" textAnchor="middle" fontSize="10" fill={MUTED} fontFamily={MONO}>
            curl/Browser
          </text>
          <rect x="40" y="218" width="82" height="38" rx="6" fill={isOk ? GREEN_BG : BAD_BG} stroke={isOk ? GREEN : BAD} strokeWidth="1.2" />
          <text x="81" y="235" textAnchor="middle" fontSize="9.3" fontWeight="700" fill={isOk ? GREEN : BAD} fontFamily={MONO}>
            {isOk ? '200 OK' : isIngressDeny ? '404 NotFound' : isIamDeny ? '403 Forbidden' : isFwDrop ? '502 / 504' : '502 Error'}
          </text>
          <text x="81" y="250" textAnchor="middle" fontSize="9" fill={INK} fontFamily={SANS}>
            {isOk ? '正常応答' : isIngressDeny ? 'Ingress 拒否' : isIamDeny ? 'IAM 拒否' : isFwDrop ? '下流タイムアウト' : '下流接続拒否'}
          </text>

          {/* ノード 2：Google Frontend */}
          <rect x="172" y="134" width="132" height="154" rx="10" fill={BLUE_BG} stroke={BLUE} strokeWidth="1.6" />
          <text x="238" y="156" textAnchor="middle" fontSize="12" fontWeight="700" fill={BLUE} fontFamily={SANS}>
            Google Frontend
          </text>
          <text x="238" y="171" textAnchor="middle" fontSize="10" fill={MUTED} fontFamily={SANS}>
            入口プロキシ（TCP終端）
          </text>
          <rect x="184" y="184" width="108" height="38" rx="6" fill={isIngressDeny ? BAD_BG : '#fff'} stroke={isIngressDeny ? BAD : GREEN} strokeWidth="1.3" />
          <text x="238" y="200" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={isIngressDeny ? BAD : GREEN} fontFamily={SANS}>
            {isIngressDeny ? '× Ingress 制御' : '○ Ingress 制御'}
          </text>
          <text x="238" y="215" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={MONO}>
            all / internal
          </text>
          <rect
            x="184"
            y="230"
            width="108"
            height="42"
            rx="6"
            fill={isIamDeny ? BAD_BG : isIngressDeny ? '#f3f5f4' : '#fff'}
            stroke={isIamDeny ? BAD : isIngressDeny ? LINE : GREEN}
            strokeWidth="1.3"
          />
          <text x="238" y="247" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={isIamDeny ? BAD : isIngressDeny ? MUTED : GREEN} fontFamily={SANS}>
            {isIamDeny ? '× IAM 認証' : isIngressDeny ? '— IAM 未到達' : '○ IAM 認証'}
          </text>
          <text x="238" y="263" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={MONO}>
            run.invoker
          </text>

          {/* ノード 3：Cloud Run */}
          <rect x="348" y="150" width="124" height="122" rx="10" fill="#fff" stroke={isEntryDeny ? LINE : INK} strokeWidth="1.6" />
          <text x="410" y="176" textAnchor="middle" fontSize="13" fontWeight="700" fill={isEntryDeny ? MUTED : INK} fontFamily={SANS}>
            Cloud Run
          </text>
          <text x="410" y="194" textAnchor="middle" fontSize="10.5" fill={MUTED} fontFamily={MONO}>
            manual-api
          </text>
          <rect x="358" y="208" width="104" height="48" rx="6" fill={isEntryDeny ? '#f3f5f4' : isOk ? GREEN_BG : WARN_BG} stroke={isEntryDeny ? LINE : INK} strokeWidth="1" />
          <text x="410" y="227" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={isEntryDeny ? MUTED : INK} fontFamily={MONO}>
            {isEntryDeny ? 'stdout: 0件' : 'stdout: 記録あり'}
          </text>
          <text x="410" y="245" textAnchor="middle" fontSize="9.2" fill={MUTED} fontFamily={SANS}>
            {isEntryDeny ? 'コンテナ未到達' : isOk ? '接続② 200取得' : isFwDrop ? '接続② タイムアウト' : 'Connection refused'}
          </text>

          {/* VPC 内サブネット A：Cloud Run Direct VPC 送信用 */}
          <rect x="512" y="122" width="102" height="176" rx="9" fill="#fff" stroke={GREEN} strokeWidth="1.3" />
          <text x="563" y="140" textAnchor="middle" fontSize="10" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            送信用サブネット
          </text>
          <text x="563" y="155" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={MONO}>
            10.50.2.0/26
          </text>
          <rect x="520" y="170" width="86" height="62" rx="6" fill={isEntryDeny ? '#f4f6f5' : GREEN_BG} stroke={isEntryDeny ? LINE : GREEN} strokeWidth="1.2" />
          <text x="563" y="190" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={isEntryDeny ? MUTED : GREEN} fontFamily={SANS}>
            一時 IP 貸出
          </text>
          <text x="563" y="206" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={MONO}>
            10.50.2.12
          </text>
          <text x="563" y="221" textAnchor="middle" fontSize="9" fill={MUTED} fontFamily={MONO}>
            :51234
          </text>
          <text x="563" y="286" textAnchor="middle" fontSize="9" fill={MUTED} fontFamily={SANS}>
            Direct VPC 出口
          </text>

          {/* VPC 内サブネット B：検索 VM 用 */}
          <rect x="630" y="122" width="218" height="176" rx="9" fill="#fff" stroke={INK} strokeWidth="1.4" />
          <text x="739" y="140" textAnchor="middle" fontSize="10" fontWeight="700" fill={INK} fontFamily={SANS}>
            検索 VM サブネット（10.50.1.0/26）
          </text>
          <text x="739" y="156" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={MONO}>
            search-vm (10.50.1.10)
          </text>

          {/* NIC 境界 FW */}
          <rect
            x="638"
            y="168"
            width="82"
            height="118"
            rx="7"
            fill={isFwDrop ? BAD_BG : isEntryDeny ? '#f3f5f4' : GREEN_BG}
            stroke={isFwDrop ? BAD : isEntryDeny ? LINE : GREEN}
            strokeWidth="1.7"
          />
          <text x="679" y="191" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={isFwDrop ? BAD : isEntryDeny ? MUTED : GREEN} fontFamily={SANS}>
            NIC 境界
          </text>
          <text x="679" y="208" textAnchor="middle" fontSize="10" fontWeight="700" fill={isFwDrop ? BAD : isEntryDeny ? MUTED : GREEN} fontFamily={SANS}>
            Ingress FW
          </text>
          <text x="679" y="232" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={MONO}>
            tcp:8080
          </text>
          <text x="679" y="256" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={isFwDrop ? BAD : isEntryDeny ? MUTED : GREEN} fontFamily={SANS}>
            {isFwDrop ? '× 破棄' : isEntryDeny ? '未到達' : '○ 通過'}
          </text>

          {/* OS・8080 待ち受け */}
          <rect
            x="732"
            y="168"
            width="108"
            height="118"
            rx="7"
            fill={isRefused ? BAD_BG : isOk ? GREEN_BG : '#f3f5f4'}
            stroke={isRefused ? BAD : isOk ? GREEN : LINE}
            strokeWidth="1.5"
          />
          <text x="786" y="191" textAnchor="middle" fontSize="10" fontWeight="700" fill={isRefused ? BAD : isOk ? GREEN : MUTED} fontFamily={SANS}>
            OS・待ち受け
          </text>
          <text x="786" y="212" textAnchor="middle" fontSize="10" fill={INK} fontFamily={MONO}>
            0.0.0.0:8080
          </text>
          <text x="786" y="238" textAnchor="middle" fontSize="10" fontWeight="700" fill={isRefused ? BAD : isOk ? GREEN : MUTED} fontFamily={SANS}>
            {isOk ? '○ 待ち受け中' : isRefused ? '× 未待ち受け' : '未到達'}
          </text>
          {isRefused && (
            <text x="786" y="262" textAnchor="middle" fontSize="9" fontWeight="700" fill={BAD} fontFamily={MONO}>
              即座に TCP RST
            </text>
          )}

          {/* 接続① の矢印（利用者 ↔ Google Frontend ↔ Cloud Run） */}
          <line x1="130" y1="186" x2="168" y2="186" stroke={BLUE} strokeWidth="2.3" markerEnd="url(#w5p0-blue)" />
          <text x="150" y="177" textAnchor="middle" fontSize="10" fontWeight="700" fill={BLUE} fontFamily={SANS}>
            接続①
          </text>
          <line
            x1="170"
            y1="238"
            x2="134"
            y2="238"
            stroke={isOk ? BLUE : BAD}
            strokeWidth="2.1"
            strokeDasharray="5 3"
            markerEnd={isOk ? 'url(#w5p0-blue)' : 'url(#w5p0-bad)'}
          />

          {!isEntryDeny ? (
            <>
              <line x1="304" y1="186" x2="344" y2="186" stroke={BLUE} strokeWidth="2.3" markerEnd="url(#w5p0-blue)" />
              <line
                x1="346"
                y1="238"
                x2="308"
                y2="238"
                stroke={isOk ? BLUE : BAD}
                strokeWidth="2"
                strokeDasharray="5 3"
                markerEnd={isOk ? 'url(#w5p0-blue)' : 'url(#w5p0-bad)'}
              />
            </>
          ) : (
            <text x="326" y="210" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={BAD} fontFamily={SANS}>
              遮断
            </text>
          )}

          {/* 接続② の矢印（Cloud Run → 送信用サブネット → 検索 VM NIC → OS：文字に被らない区間接続） */}
          {!isEntryDeny && (
            <>
              <line x1="472" y1="196" x2="514" y2="196" stroke={GREEN} strokeWidth="2.4" markerEnd="url(#w5p0-green)" />
              <line
                x1="606"
                y1="196"
                x2="634"
                y2="196"
                stroke={isFwDrop ? BAD : GREEN}
                strokeWidth="2.4"
                markerEnd={isFwDrop ? 'url(#w5p0-bad)' : 'url(#w5p0-green)'}
              />
              {!isFwDrop && (
                <line x1="720" y1="196" x2="729" y2="196" stroke={GREEN} strokeWidth="2.4" markerEnd="url(#w5p0-green)" />
              )}
            </>
          )}

          {/* 接続② の戻り（正常 or RST or 無応答） */}
          {isOk && (
            <>
              <line x1="732" y1="248" x2="723" y2="248" stroke={GREEN} strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#w5p0-green)" />
              <line x1="636" y1="248" x2="476" y2="248" stroke={GREEN} strokeWidth="2.1" strokeDasharray="5 3" markerEnd="url(#w5p0-green)" />
            </>
          )}
          {isRefused && (
            <>
              <line x1="732" y1="248" x2="723" y2="248" stroke={BAD} strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#w5p0-bad)" />
              <line x1="636" y1="248" x2="476" y2="248" stroke={BAD} strokeWidth="2.1" strokeDasharray="4 3" markerEnd="url(#w5p0-bad)" />
              <rect x="530" y="253" width="66" height="18" rx="4" fill={BAD_BG} stroke={BAD} strokeWidth="1" />
              <text x="563" y="266" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={BAD} fontFamily={MONO}>
                TCP RST
              </text>
            </>
          )}
          {isFwDrop && (
            <rect x="524" y="242" width="78" height="20" rx="4" fill={BAD_BG} stroke={BAD} strokeWidth="1" />
          )}
          {isFwDrop && (
            <text x="563" y="256" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={BAD} fontFamily={SANS}>
              無応答(破棄)
            </text>
          )}

          {/* 下部注記バー：接続① vs 接続② */}
          <rect x="32" y="314" width="440" height="44" rx="8" fill="#fff" stroke={BLUE} strokeWidth="1.2" />
          <text x="252" y="332" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={BLUE} fontFamily={SANS}>
            接続①（利用者 ↔ Google Frontend ↔ Cloud Run）
          </text>
          <text x="252" y="349" textAnchor="middle" fontSize="9.8" fill={MUTED} fontFamily={SANS}>
            利用者の TCP/TLS は入口プロキシで終端。Ingress と IAM が効く（VPC FW 対象外）
          </text>

          <rect x="512" y="314" width="336" height="44" rx="8" fill="#fff" stroke={isEntryDeny ? LINE : isOk ? GREEN : BAD} strokeWidth="1.2" />
          <text x="680" y="332" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={isEntryDeny ? MUTED : isOk ? GREEN : BAD} fontFamily={SANS}>
            接続②（Cloud Run が VPC へ新しく開く別 TCP 接続）
          </text>
          <text x="680" y="349" textAnchor="middle" fontSize="10" fill={INK} fontFamily={MONO}>
            10.50.2.12:51234 → 10.50.1.10:8080（平文 HTTP）
          </text>

          {/* 凡例 */}
          <g transform="translate(20 392)">
            <line x1="0" y1="12" x2="26" y2="12" stroke={BLUE} strokeWidth="2.4" />
            <text x="32" y="16" fontSize="11" fill={INK} fontFamily={SANS}>接続①（利用者→入口）</text>
            <line x1="180" y1="12" x2="206" y2="12" stroke={GREEN} strokeWidth="2.4" />
            <text x="212" y="16" fontSize="11" fill={INK} fontFamily={SANS}>接続②（アプリ→VPC VM）</text>
            <line x1="382" y1="12" x2="408" y2="12" stroke={INK} strokeWidth="2" strokeDasharray="5 3" />
            <text x="414" y="16" fontSize="11" fill={INK} fontFamily={SANS}>応答パケット</text>
            <rect x="510" y="4" width="14" height="14" rx="3" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
            <text x="530" y="16" fontSize="11" fill={BAD} fontFamily={SANS}>遮断・エラー発生地点</text>
          </g>
        </svg>
      </div>
      <Insight title={insights.title}>{insights.body}</Insight>
    </div>
  );
}

/* ============================================================================
 * Part 1: グローバル VPC 敷地マップ ＋ CIDR 予約 4 IP・境界拡張図
 * ============================================================================ */
export function VpcSubnetCidrViz() {
  const [example, setExample] = useState(0);
  const choices = ['例1：10.10.0.0/24（右へ /23 拡張可）', '例2：10.10.1.192/26（左と衝突し /25 不可）'] as const;

  const isEx1 = example === 0;
  const insight = isEx1
    ? {
        title: '10.10.0.0/24 は先頭 2 個・末尾 2 個が予約され利用可能 252 個。右が空いていれば /23 へ拡張可',
        body: 'CIDR 境界上、10.10.0.0/24 を含む /23 は 10.10.0.0/23（10.10.0.0〜10.10.1.255）です。右隣の 10.10.1.0/24 が未使用なら稼働中の VM を止めずに拡張できます（縮小や別 CIDR への書き換えは不可）。',
      }
    : {
        title: '10.10.1.192/26 の予約 4 IP は .192/.193/.254/.255。右隣が空いていても /25 へは拡張不可',
        body: 'CIDR の 2 進数境界では 10.10.1.192/25 という範囲は存在せず、10.10.1.192/26 を含む /25 は左側の 10.10.1.128/25 です。左隣の 10.10.1.128/26 が別用途で使用中だと衝突するため、空き領域に新規サブネットを作って移行します。',
      };

  return (
    <div className="w5-viz-root">
      <div className="standalone sheet w5-canvas">
        <div className="w5-controls">
          <ChoiceGroup label="CIDR 予約と拡張の例を切替" choices={choices} value={example} onChange={setExample} />
        </div>
        <svg viewBox="0 0 880 475" className="w5-svg" role="img" aria-label="グローバルVPCとリージョナルサブネット、およびCIDR予約4IPと境界拡張の構造図">
          <ArrowDefs id="w5p1" />

          {/* 上半部：グローバル VPC の論理構造（下段の選択例と完全に整合） */}
          <rect x="20" y="14" width="840" height="210" rx="14" fill={VPC_BG} stroke={GREEN} strokeWidth="1.8" strokeDasharray="7 4" />
          <text x="36" y="37" fontSize="13" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            グローバル VPC（カスタムモード推奨：オンプレ・他 VPC との IP 衝突を回避）
          </text>

          {/* リージョン A（東京）：選択例に合わせたサブネット配置 */}
          <rect x="36" y="50" width="440" height="160" rx="10" fill="#fff" stroke={LINE} strokeWidth="1.4" />
          <text x="50" y="70" fontSize="12" fontWeight="700" fill={INK} fontFamily={SANS}>
            リージョン：asia-northeast1（1 リージョンに複数サブネット可）
          </text>

          {isEx1 ? (
            <>
              {/* 例 1：10.10.0.0/24 が稼働中、10.10.1.0/24 が未使用空き */}
              <rect x="50" y="82" width="204" height="114" rx="8" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.3" />
              <text x="62" y="100" fontSize="11.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
                サブネット 1（全ゾーン横断）
              </text>
              <text x="62" y="116" fontSize="11" fill={INK} fontFamily={MONO}>
                10.10.0.0/24
              </text>
              <rect x="62" y="128" width="84" height="56" rx="6" fill="#fff" stroke={INK} strokeWidth="1.2" />
              <text x="104" y="146" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={SANS}>VM-A</text>
              <text x="104" y="161" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={MONO}>zone-a</text>
              <text x="104" y="175" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={MONO}>10.10.0.5</text>

              <rect x="156" y="128" width="86" height="56" rx="6" fill="#fff" stroke={INK} strokeWidth="1.2" />
              <text x="199" y="146" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={SANS}>VM-B</text>
              <text x="199" y="161" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={MONO}>zone-b</text>
              <text x="199" y="175" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={MONO}>10.10.0.6</text>

              <rect x="268" y="82" width="194" height="114" rx="8" fill="#f7f9f8" stroke={LINE} strokeWidth="1.4" strokeDasharray="6 4" />
              <text x="365" y="112" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={MUTED} fontFamily={SANS}>
                隣接空き領域（未使用）
              </text>
              <text x="365" y="134" textAnchor="middle" fontSize="11.5" fill={MUTED} fontFamily={MONO}>
                10.10.1.0/24
              </text>
              <text x="365" y="162" textAnchor="middle" fontSize="10" fill={GREEN} fontFamily={SANS}>
                → 拡張先に利用可能
              </text>
            </>
          ) : (
            <>
              {/* 例 2：10.10.1.128/26（使用中）と 10.10.1.192/26（拡張対象）が同居 */}
              <rect x="50" y="82" width="198" height="114" rx="8" fill="#f3e8e6" stroke={BAD} strokeWidth="1.3" />
              <text x="62" y="100" fontSize="11.5" fontWeight="700" fill={BAD} fontFamily={SANS}>
                サブネット A（使用中）
              </text>
              <text x="62" y="116" fontSize="11" fill={INK} fontFamily={MONO}>
                10.10.1.128/26
              </text>
              <rect x="62" y="130" width="82" height="54" rx="6" fill="#fff" stroke={INK} strokeWidth="1.2" />
              <text x="103" y="148" textAnchor="middle" fontSize="10" fontWeight="700" fill={INK} fontFamily={SANS}>VM-A</text>
              <text x="103" y="163" textAnchor="middle" fontSize="9" fill={MUTED} fontFamily={MONO}>zone-a</text>
              <text x="103" y="177" textAnchor="middle" fontSize="9" fill={INK} fontFamily={MONO}>10.10.1.132</text>

              <rect x="152" y="130" width="84" height="54" rx="6" fill="#fff" stroke={INK} strokeWidth="1.2" />
              <text x="194" y="148" textAnchor="middle" fontSize="10" fontWeight="700" fill={INK} fontFamily={SANS}>VM-B</text>
              <text x="194" y="163" textAnchor="middle" fontSize="9" fill={MUTED} fontFamily={MONO}>zone-b</text>
              <text x="194" y="177" textAnchor="middle" fontSize="9" fill={INK} fontFamily={MONO}>10.10.1.133</text>

              <rect x="262" y="82" width="200" height="114" rx="8" fill={BLUE_BG} stroke={BLUE} strokeWidth="1.4" />
              <text x="274" y="100" fontSize="11.5" fontWeight="700" fill={BLUE} fontFamily={SANS}>
                サブネット B（拡張対象）
              </text>
              <text x="274" y="116" fontSize="11" fill={INK} fontFamily={MONO}>
                10.10.1.192/26
              </text>
              <rect x="274" y="132" width="176" height="50" rx="6" fill="#fff" stroke={BLUE} strokeWidth="1.2" />
              <text x="362" y="152" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={SANS}>
                Direct VPC 用専用枠
              </text>
              <text x="362" y="170" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={SANS}>
                左の A と境界衝突し /25 不可
              </text>
            </>
          )}

          {/* リージョン B（米国）：10.10.10.0/24（完全非重複） */}
          <rect x="610" y="50" width="234" height="160" rx="10" fill="#fff" stroke={LINE} strokeWidth="1.4" />
          <text x="624" y="70" fontSize="12" fontWeight="700" fill={INK} fontFamily={SANS}>
            リージョン：us-central1
          </text>
          <rect x="624" y="82" width="206" height="114" rx="8" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.3" />
          <text x="636" y="100" fontSize="11.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            米国サブネット
          </text>
          <text x="636" y="116" fontSize="11" fill={INK} fontFamily={MONO}>
            10.10.10.0/24
          </text>
          <rect x="636" y="128" width="60" height="56" rx="6" fill={WARN_BG} stroke={WARN} strokeWidth="1.4" />
          <text x="666" y="150" textAnchor="middle" fontSize="10" fontWeight="700" fill="#705621" fontFamily={SANS}>NIC</text>
          <text x="666" y="165" textAnchor="middle" fontSize="10" fontWeight="700" fill="#705621" fontFamily={SANS}>FW要許可</text>
          <rect x="702" y="128" width="116" height="56" rx="6" fill="#fff" stroke={INK} strokeWidth="1.2" />
          <text x="760" y="146" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={SANS}>VM-US</text>
          <text x="760" y="161" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={MONO}>zone-a</text>
          <text x="760" y="175" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={MONO}>10.10.10.5</text>

          {/* 東京 → 米国 リージョン間直接サブネットルート矢印 */}
          <line x1="476" y1="154" x2="628" y2="154" stroke={GREEN} strokeWidth="2.5" markerEnd="url(#w5p1-green)" />
          <rect x="484" y="112" width="118" height="36" rx="6" fill="#fff" stroke={GREEN} strokeWidth="1.1" />
          <text x="543" y="127" textAnchor="middle" fontSize="10" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            自動サブネットルート
          </text>
          <text x="543" y="141" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={SANS}>
            VPN 不要・内部 IP 直接
          </text>
          <text x="543" y="172" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={SANS}>
            ※ルート＋FW の両方必要
          </text>

          {/* 下半部：CIDR 予約 4 IP と境界拡張バー */}
          <rect x="20" y="242" width="840" height="220" rx="14" fill="#fff" stroke={LINE} strokeWidth="1.4" />
          <text x="36" y="266" fontSize="13" fontWeight="700" fill={INK} fontFamily={SANS}>
            プライマリ IPv4 範囲の予約 4 IP（先頭 2 個・末尾 2 個）と CIDR 境界による拡張可否
          </text>

          {isEx1 ? (
            <g transform="translate(36 286)">
              <text x="0" y="12" fontSize="11.5" fontWeight="700" fill={GREEN} fontFamily={MONO}>
                既存サブネット 1：10.10.0.0/24（256 個）
              </text>
              <text x="430" y="12" fontSize="11.5" fontWeight="700" fill={MUTED} fontFamily={MONO}>
                右隣：10.10.1.0/24（未使用・空き）
              </text>

              <rect x="0" y="22" width="54" height="58" rx="5" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
              <text x="27" y="45" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={BAD} fontFamily={MONO}>.0</text>
              <text x="27" y="61" textAnchor="middle" fontSize="9" fill={INK} fontFamily={SANS}>ネット</text>

              <rect x="56" y="22" width="54" height="58" rx="5" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
              <text x="83" y="45" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={BAD} fontFamily={MONO}>.1</text>
              <text x="83" y="61" textAnchor="middle" fontSize="9" fill={INK} fontFamily={SANS}>GW</text>

              <rect x="114" y="22" width="190" height="58" rx="5" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.5" />
              <text x="209" y="46" textAnchor="middle" fontSize="12" fontWeight="700" fill={GREEN} fontFamily={SANS}>
                利用可能 252 個
              </text>
              <text x="209" y="64" textAnchor="middle" fontSize="10.5" fill={INK} fontFamily={MONO}>
                10.10.0.2 〜 .253
              </text>

              <rect x="308" y="22" width="54" height="58" rx="5" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
              <text x="335" y="45" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={BAD} fontFamily={MONO}>.254</text>
              <text x="335" y="61" textAnchor="middle" fontSize="9" fill={INK} fontFamily={SANS}>予約</text>

              <rect x="364" y="22" width="54" height="58" rx="5" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
              <text x="391" y="45" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={BAD} fontFamily={MONO}>.255</text>
              <text x="391" y="61" textAnchor="middle" fontSize="9" fill={INK} fontFamily={SANS}>BC</text>

              <rect x="430" y="22" width="378" height="58" rx="5" fill="#f7f9f8" stroke={LINE} strokeWidth="1.4" strokeDasharray="6 4" />
              <text x="619" y="48" textAnchor="middle" fontSize="12" fontWeight="700" fill={MUTED} fontFamily={MONO}>
                10.10.1.0 〜 10.10.1.255
              </text>
              <text x="619" y="66" textAnchor="middle" fontSize="10.5" fill={MUTED} fontFamily={SANS}>
                未使用ブロック（256 個）
              </text>

              <path d="M 2 94 L 2 108 L 806 108 L 806 94" fill="none" stroke={GREEN} strokeWidth="2.2" />
              <rect x="190" y="116" width="430" height="40" rx="8" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.4" />
              <text x="405" y="134" textAnchor="middle" fontSize="12" fontWeight="700" fill={GREEN} fontFamily={SANS}>
                ○ 無停止で 10.10.0.0/23（512 個・利用可能 508 個）へ拡張可
              </text>
              <text x="405" y="150" textAnchor="middle" fontSize="10" fill={INK} fontFamily={SANS}>
                ※ 拡張した範囲の「縮小」や別範囲への書き換えは不可
              </text>
            </g>
          ) : (
            <g transform="translate(36 286)">
              <text x="0" y="12" fontSize="11" fontWeight="700" fill={BAD} fontFamily={MONO}>
                左隣 A：10.10.1.128/26（使用中）
              </text>
              <text x="236" y="12" fontSize="11.5" fontWeight="700" fill={BLUE} fontFamily={MONO}>
                対象 B：10.10.1.192/26（64 個）
              </text>
              <text x="606" y="12" fontSize="11" fontWeight="700" fill={MUTED} fontFamily={MONO}>
                右隣：10.10.2.0/26（空き）
              </text>

              <rect x="0" y="22" width="222" height="58" rx="5" fill="#f3e8e6" stroke={BAD} strokeWidth="1.4" />
              <text x="111" y="47" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={BAD} fontFamily={MONO}>
                .128 〜 .191（サブネット A）
              </text>
              <text x="111" y="65" textAnchor="middle" fontSize="10" fill={INK} fontFamily={SANS}>
                すでに利用中
              </text>

              <rect x="236" y="22" width="46" height="58" rx="5" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
              <text x="259" y="45" textAnchor="middle" fontSize="9.8" fontWeight="700" fill={BAD} fontFamily={MONO}>.192</text>
              <text x="259" y="61" textAnchor="middle" fontSize="8.5" fill={INK} fontFamily={SANS}>ネット</text>

              <rect x="284" y="22" width="46" height="58" rx="5" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
              <text x="307" y="45" textAnchor="middle" fontSize="9.8" fontWeight="700" fill={BAD} fontFamily={MONO}>.193</text>
              <text x="307" y="61" textAnchor="middle" fontSize="8.5" fill={INK} fontFamily={SANS}>GW</text>

              <rect x="334" y="22" width="140" height="58" rx="5" fill={BLUE_BG} stroke={BLUE} strokeWidth="1.5" />
              <text x="404" y="45" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={BLUE} fontFamily={SANS}>
                利用可能 60 個
              </text>
              <text x="404" y="63" textAnchor="middle" fontSize="10" fill={INK} fontFamily={MONO}>
                .194 〜 .253
              </text>

              <rect x="478" y="22" width="48" height="58" rx="5" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
              <text x="502" y="45" textAnchor="middle" fontSize="9.8" fontWeight="700" fill={BAD} fontFamily={MONO}>.254</text>
              <text x="502" y="61" textAnchor="middle" fontSize="8.5" fill={INK} fontFamily={SANS}>予約</text>

              <rect x="528" y="22" width="48" height="58" rx="5" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
              <text x="552" y="45" textAnchor="middle" fontSize="9.8" fontWeight="700" fill={BAD} fontFamily={MONO}>.255</text>
              <text x="552" y="61" textAnchor="middle" fontSize="8.5" fill={INK} fontFamily={SANS}>BC</text>

              <rect x="594" y="22" width="214" height="58" rx="5" fill="#f7f9f8" stroke={LINE} strokeWidth="1.4" strokeDasharray="6 4" />
              <text x="701" y="47" textAnchor="middle" fontSize="11" fontWeight="700" fill={MUTED} fontFamily={MONO}>
                10.10.2.0 〜 .63
              </text>
              <text x="701" y="65" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={SANS}>
                空いていても .192/25 は境界違反
              </text>

              <path d="M 2 94 L 2 108 L 576 108 L 576 94" fill="none" stroke={BAD} strokeWidth="2.2" />
              <rect x="56" y="116" width="548" height="40" rx="8" fill={BAD_BG} stroke={BAD} strokeWidth="1.4" />
              <text x="330" y="134" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={BAD} fontFamily={SANS}>
                × 10.10.1.192/26 を含む /25 は左側の 10.10.1.128/25（サブネット A と衝突し拡張不可）
              </text>
              <text x="330" y="150" textAnchor="middle" fontSize="10" fill={INK} fontFamily={SANS}>
                対策：空き領域に新しい /25 や /24 サブネットを作成して移行
              </text>
            </g>
          )}
        </svg>
      </div>
      <Insight title={insight.title}>{insight.body}</Insight>
    </div>
  );
}

/* ============================================================================
 * Part 2: 入れ子最長一致ルート ＋ NIC 境界ステートフル FW 図
 * ============================================================================ */
export function RouteFirewallStatefulViz() {
  const [mode, setMode] = useState(0);
  const modes = [
    '① ルート最長一致（入れ子空間）',
    '② FW：同順位 1000 は DENY 勝ち',
    '③ FW：ステートフル往復 vs 逆方向新規',
  ] as const;

  const insights = [
    {
      title: 'ルート選択は「より狭い範囲（最長一致）」が優先度番号より先に勝つ',
      body: '192.168.10.25 は広い /16（優先度 100）と狭い /24（優先度 500）の両方に含まれますが、狭い /24 の転送先 B が選ばれます。同じプレフィックス長同士のときだけ優先度番号で比べます。',
    },
    {
      title: 'VPC FW は各 VM の NIC で評価：同順位なら DENY が ALLOW に勝つ',
      body: '最長一致はルートの規則であり FW の規則ではありません。同じ通信に適用される優先度 1000 の ALLOW と DENY が並ぶと、送信元範囲の狭さに関係なく DENY が勝ち VM-B の NIC で遮断されます。',
    },
    {
      title: 'ステートフル応答（IP:ポート反転）は自動許可、逆方向の新規接続は同ポートでも遮断',
      body: 'DENY を 1200 に下げると 1000 の ALLOW が勝ちます。追跡中接続の応答（10.10.1.6:8080 → 10.10.1.5:51234）は逆方向ルールの評価を待たずに自動通過しますが、VM-B から VM-A への新規接続（同じ 8080 番宛てでも別コネクション）は VM-A の NIC で止まります。',
    },
  ][mode];

  return (
    <div className="w5-viz-root">
      <div className="standalone sheet w5-canvas">
        <div className="w5-controls">
          <ChoiceGroup label="ルートとFWの仕組みを切替" choices={modes} value={mode} onChange={setMode} />
        </div>
        <svg viewBox="0 0 880 412" className="w5-svg" role="img" aria-label="ルーティングの入れ子最長一致とNIC境界のステートフルファイアウォール評価図">
          <ArrowDefs id="w5p2" />

          {mode === 0 ? (
            /* モード 0：入れ子空間による最長プレフィックス一致 */
            <g>
              <rect x="20" y="14" width="840" height="336" rx="14" fill="#fff" stroke={LINE} strokeWidth="1.4" />
              <text x="36" y="38" fontSize="13" fontWeight="700" fill={INK} fontFamily={SANS}>
                適用可能なカスタム静的ルート（既存サブネットと重複しない社内網宛て）
              </text>

              <rect x="40" y="56" width="480" height="240" rx="12" fill={BLUE_BG} stroke={BLUE} strokeWidth="1.8" />
              <text x="58" y="80" fontSize="12.5" fontWeight="700" fill={BLUE} fontFamily={MONO}>
                ルート X：192.168.0.0/16（広い範囲：65,536 個）
              </text>
              <text x="58" y="98" fontSize="11" fill={INK} fontFamily={SANS}>
                優先度：100（番号は小さい） → 転送先 A
              </text>

              <rect x="70" y="122" width="320" height="152" rx="10" fill={GREEN_BG} stroke={GREEN} strokeWidth="2" />
              <text x="86" y="146" fontSize="12.5" fontWeight="700" fill={GREEN} fontFamily={MONO}>
                ルート Y：192.168.10.0/24（狭い範囲：256 個）
              </text>
              <text x="86" y="164" fontSize="11" fill={INK} fontFamily={SANS}>
                優先度：500（番号は大きい） → 転送先 B
              </text>

              <circle cx="195" cy="214" r="7" fill={GREEN} />
              <rect x="92" y="228" width="218" height="32" rx="6" fill="#fff" stroke={GREEN} strokeWidth="1.3" />
              <text x="201" y="248" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={GREEN} fontFamily={MONO}>
                宛先① 192.168.10.25
              </text>

              <circle cx="455" cy="124" r="7" fill={BLUE} />
              <rect x="402" y="138" width="106" height="44" rx="6" fill="#fff" stroke={BLUE} strokeWidth="1.3" />
              <text x="455" y="156" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={BLUE} fontFamily={MONO}>
                宛先②
              </text>
              <text x="455" y="172" textAnchor="middle" fontSize="10" fontWeight="700" fill={BLUE} fontFamily={MONO}>
                192.168.20.25
              </text>

              <rect x="612" y="80" width="224" height="86" rx="10" fill={BLUE_BG} stroke={BLUE} strokeWidth="1.6" />
              <text x="724" y="106" textAnchor="middle" fontSize="13" fontWeight="700" fill={BLUE} fontFamily={SANS}>
                転送先 A（/16 が採用）
              </text>
              <text x="724" y="128" textAnchor="middle" fontSize="11" fill={INK} fontFamily={MONO}>
                192.168.20.25 は X のみ一致
              </text>
              <text x="724" y="148" textAnchor="middle" fontSize="10" fill={MUTED} fontFamily={SANS}>
                （/24 の範囲外）
              </text>

              <rect x="612" y="198" width="224" height="96" rx="10" fill={GREEN_BG} stroke={GREEN} strokeWidth="2" />
              <text x="724" y="224" textAnchor="middle" fontSize="13" fontWeight="700" fill={GREEN} fontFamily={SANS}>
                転送先 B（/24 が採用）
              </text>
              <text x="724" y="246" textAnchor="middle" fontSize="11" fill={INK} fontFamily={MONO}>
                192.168.10.25 は X・Y 両一致
              </text>
              <text x="724" y="266" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
                最長一致（/24 ＞ /16）が優先度 100 に勝つ
              </text>

              <path d="M 462 124 L 606 124" fill="none" stroke={BLUE} strokeWidth="2.4" markerEnd="url(#w5p2-blue)" />
              <path d="M 202 214 C 340 214, 480 246, 606 246" fill="none" stroke={GREEN} strokeWidth="2.6" markerEnd="url(#w5p2-green)" />

              <rect x="40" y="308" width="796" height="28" rx="6" fill="#f7f9f8" stroke={LINE} strokeWidth="1" />
              <text x="438" y="326" textAnchor="middle" fontSize="11" fill={MUTED} fontFamily={SANS}>
                ※ 通常のサブネットルートはカスタムルートより優先され、既存サブネットの範囲と同じ、またはその内側に収まる静的ルートは作成不可
              </text>
            </g>
          ) : (
            /* モード 1・2：NIC 境界分散評価＋専用回廊を通るステートフル往復 */
            <g>
              <rect x="20" y="14" width="840" height="346" rx="14" fill={VPC_BG} stroke={GREEN} strokeWidth="1.5" strokeDasharray="7 4" />
              <text x="36" y="36" fontSize="12.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
                VPC ファイアウォールは中央の壁ではなく、各 VM の NIC 境界で分散評価される
              </text>

              {/* 左：VM-A と VM-A の NIC 境界 */}
              <rect x="38" y="58" width="234" height="284" rx="10" fill="#fff" stroke={INK} strokeWidth="1.6" />
              <text x="106" y="88" textAnchor="middle" fontSize="13.5" fontWeight="700" fill={INK} fontFamily={SANS}>
                VM-A（送信元）
              </text>
              <text x="106" y="108" textAnchor="middle" fontSize="11" fill={MUTED} fontFamily={MONO}>
                10.10.1.5
              </text>
              <text x="106" y="126" textAnchor="middle" fontSize="10" fill={MUTED} fontFamily={MONO}>
                tag: app
              </text>

              {/* VM-A 右端 NIC ゲート */}
              <rect x="172" y="66" width="92" height="268" rx="8" fill="#f7f9f8" stroke={INK} strokeWidth="1.4" />
              <text x="218" y="88" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={SANS}>
                VM-A NIC
              </text>

              {/* Egress */}
              <rect x="180" y="100" width="76" height="48" rx="5" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.2" />
              <text x="218" y="120" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>Egress</text>
              <text x="218" y="136" textAnchor="middle" fontSize="8.5" fill={INK} fontFamily={MONO}>暗黙Allow</text>

              {/* ステートフル応答（専用回廊 y=236 に対応） */}
              <rect x="180" y="206" width="76" height="58" rx="5" fill={mode === 2 ? GREEN_BG : '#fff'} stroke={mode === 2 ? GREEN : LINE} strokeWidth="1.3" />
              <text x="218" y="224" textAnchor="middle" fontSize="9.2" fontWeight="700" fill={mode === 2 ? GREEN : MUTED} fontFamily={SANS}>
                ステートフル
              </text>
              <text x="218" y="239" textAnchor="middle" fontSize="8.5" fill={INK} fontFamily={SANS}>
                追跡中応答
              </text>
              <text x="218" y="254" textAnchor="middle" fontSize="8.8" fontWeight="700" fill={mode === 2 ? GREEN : MUTED} fontFamily={SANS}>
                {mode === 2 ? '○ 自動許可' : '—'}
              </text>

              {/* Ingress（新規接続遮断 y=300 に対応） */}
              <rect x="180" y="274" width="76" height="52" rx="5" fill={mode === 2 ? BAD_BG : '#fff'} stroke={mode === 2 ? BAD : LINE} strokeWidth="1.4" />
              <text x="218" y="290" textAnchor="middle" fontSize="9.2" fontWeight="700" fill={mode === 2 ? BAD : MUTED} fontFamily={SANS}>
                Ingress
              </text>
              <text x="218" y="304" textAnchor="middle" fontSize="8.2" fill={INK} fontFamily={MONO}>
                暗黙Deny(65535)
              </text>
              <text x="218" y="319" textAnchor="middle" fontSize="8.8" fontWeight="700" fill={mode === 2 ? BAD : MUTED} fontFamily={SANS}>
                {mode === 2 ? '× 新規遮断' : ''}
              </text>

              {/* 右：VM-B と VM-B の NIC 境界 */}
              <rect x="572" y="58" width="270" height="284" rx="10" fill="#fff" stroke={INK} strokeWidth="1.6" />
              <text x="774" y="88" textAnchor="middle" fontSize="13.5" fontWeight="700" fill={INK} fontFamily={SANS}>
                VM-B（宛先）
              </text>
              <text x="774" y="108" textAnchor="middle" fontSize="11" fill={MUTED} fontFamily={MONO}>
                10.10.1.6
              </text>
              <text x="774" y="126" textAnchor="middle" fontSize="10" fill={MUTED} fontFamily={MONO}>
                tag: search
              </text>
              <rect x="722" y="142" width="108" height="98" rx="6" fill={mode === 2 ? GREEN_BG : '#f7f9f8'} stroke={mode === 2 ? GREEN : LINE} strokeWidth="1.3" />
              <text x="776" y="170" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={MONO}>
                :8080 待ち受け
              </text>
              <text x="776" y="194" textAnchor="middle" fontSize="10" fontWeight="700" fill={mode === 2 ? GREEN : BAD} fontFamily={SANS}>
                {mode === 2 ? '○ 到達・応答' : '× 未到達'}
              </text>
              {mode === 2 && (
                <text x="776" y="220" textAnchor="middle" fontSize="9" fill={GREEN} fontFamily={SANS}>
                  応答を反転返却
                </text>
              )}

              {/* VM-B 左端 NIC Ingress 評価表（y=220..260 を応答用の開放回廊にする） */}
              <rect x="580" y="66" width="132" height="268" rx="8" fill="#f7f9f8" stroke={INK} strokeWidth="1.4" />
              <text x="646" y="86" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={SANS}>
                VM-B NIC 評価
              </text>

              {mode === 1 ? (
                <>
                  <rect x="588" y="96" width="116" height="54" rx="6" fill={BAD_BG} stroke={BAD} strokeWidth="1.8" />
                  <text x="646" y="113" textAnchor="middle" fontSize="10" fontWeight="700" fill={BAD} fontFamily={MONO}>
                    優先度 1000 DENY
                  </text>
                  <text x="646" y="128" textAnchor="middle" fontSize="9.2" fill={INK} fontFamily={MONO}>
                    10.10.0.0/16 :8080
                  </text>
                  <text x="646" y="143" textAnchor="middle" fontSize="9.2" fontWeight="700" fill={BAD} fontFamily={SANS}>
                    ★ 同順位で DENY 勝ち
                  </text>

                  <rect x="588" y="158" width="116" height="46" rx="6" fill="#fff" stroke={LINE} strokeWidth="1.2" />
                  <text x="646" y="176" textAnchor="middle" fontSize="9.8" fontWeight="700" fill={MUTED} fontFamily={MONO}>
                    優先度 1000 ALLOW
                  </text>
                  <text x="646" y="193" textAnchor="middle" fontSize="9.2" fill={MUTED} fontFamily={MONO}>
                    src-tag: app :8080
                  </text>
                </>
              ) : (
                <>
                  <rect x="588" y="96" width="116" height="54" rx="6" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.8" />
                  <text x="646" y="113" textAnchor="middle" fontSize="10" fontWeight="700" fill={GREEN} fontFamily={MONO}>
                    優先度 1000 ALLOW
                  </text>
                  <text x="646" y="128" textAnchor="middle" fontSize="9.2" fill={INK} fontFamily={MONO}>
                    src-tag: app :8080
                  </text>
                  <text x="646" y="143" textAnchor="middle" fontSize="9.2" fontWeight="700" fill={GREEN} fontFamily={SANS}>
                    ★ 先勝ち（通過）
                  </text>

                  <rect x="588" y="158" width="116" height="46" rx="6" fill="#fff" stroke={LINE} strokeWidth="1.2" />
                  <text x="646" y="176" textAnchor="middle" fontSize="9.8" fontWeight="700" fill={MUTED} fontFamily={MONO}>
                    優先度 1200 DENY
                  </text>
                  <text x="646" y="193" textAnchor="middle" fontSize="9.2" fill={MUTED} fontFamily={MONO}>
                    10.10.0.0/16 :8080
                  </text>
                </>
              )}

              {/* 開放回廊ラベル（mode 2 で応答破線が通る専用レーン：ルール箱を一切横断しない） */}
              <rect x="588" y="216" width="116" height="38" rx="5" fill={mode === 2 ? GREEN_BG : '#fff'} stroke={mode === 2 ? GREEN : LINE} strokeWidth="1" strokeDasharray="4 2" />
              <text x="646" y="230" textAnchor="middle" fontSize="8.8" fontWeight="700" fill={mode === 2 ? GREEN : MUTED} fontFamily={SANS}>
                {mode === 2 ? '追跡済み応答パス' : '応答パス（未確立）'}
              </text>

              <rect x="588" y="274" width="116" height="52" rx="6" fill="#fff" stroke={LINE} strokeWidth="1.1" />
              <text x="646" y="294" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={MUTED} fontFamily={SANS}>
                Egress（暗黙Allow）
              </text>
              <text x="646" y="312" textAnchor="middle" fontSize="9" fill={MUTED} fontFamily={MONO}>
                優先度 65535
              </text>

              {/* 中央のパケット矢印（全 3 本とも重なりゼロ） */}
              {/* ① 往路 */}
              <line
                x1="264"
                y1="124"
                x2="574"
                y2="124"
                stroke={mode === 1 ? BAD : GREEN}
                strokeWidth="2.6"
                markerEnd={mode === 1 ? 'url(#w5p2-bad)' : 'url(#w5p2-green)'}
              />
              {mode === 2 && (
                <line x1="712" y1="158" x2="720" y2="158" stroke={GREEN} strokeWidth="2.4" markerEnd="url(#w5p2-green)" />
              )}
              <rect x="292" y="88" width="256" height="26" rx="5" fill="#fff" stroke={mode === 1 ? BAD : GREEN} strokeWidth="1.2" />
              <text x="420" y="105" textAnchor="middle" fontSize="10.2" fontWeight="700" fill={mode === 1 ? BAD : GREEN} fontFamily={MONO}>
                新規① 10.10.1.5:51234 → .6:8080
              </text>

              {/* ② ステートフル応答（専用回廊 y=244 を貫通、文字・ルール箱を一切横断しない） */}
              {mode === 2 && (
                <>
                  <line x1="722" y1="244" x2="268" y2="244" stroke={GREEN} strokeWidth="2.3" strokeDasharray="6 3" markerEnd="url(#w5p2-green)" />
                  <rect x="288" y="206" width="268" height="26" rx="5" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.2" />
                  <text x="422" y="223" textAnchor="middle" fontSize="10" fontWeight="700" fill={GREEN} fontFamily={MONO}>
                    応答(反転) .6:8080 → .5:51234 ○
                  </text>

                  {/* ③ 逆方向の新規接続（同じ :8080 宛てでも別コネクションとして遮断 y=300） */}
                  <line x1="578" y1="300" x2="268" y2="300" stroke={BAD} strokeWidth="2.5" markerEnd="url(#w5p2-bad)" />
                  <rect x="288" y="266" width="268" height="26" rx="5" fill={BAD_BG} stroke={BAD} strokeWidth="1.2" />
                  <text x="422" y="283" textAnchor="middle" fontSize="10" fontWeight="700" fill={BAD} fontFamily={MONO}>
                    新規② .6:53000 → .5:8080 ×遮断
                  </text>
                </>
              )}
            </g>
          )}

          {/* 凡例 */}
          <g transform="translate(20 376)">
            <rect x="0" y="4" width="14" height="14" rx="3" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.3" />
            <text x="20" y="16" fontSize="11" fill={INK} fontFamily={SANS}>採用・許可・通過</text>
            <rect x="148" y="4" width="14" height="14" rx="3" fill={BAD_BG} stroke={BAD} strokeWidth="1.3" />
            <text x="168" y="16" fontSize="11" fill={BAD} fontFamily={SANS}>DENY・遮断</text>
            <line x1="274" y1="11" x2="300" y2="11" stroke={GREEN} strokeWidth="2.2" strokeDasharray="6 3" />
            <text x="306" y="16" fontSize="11" fill={INK} fontFamily={SANS}>IP:ポート反転のステートフル応答（逆方向ルール不要）</text>
          </g>
        </svg>
      </div>
      <Insight title={insights.title}>{insights.body}</Insight>
    </div>
  );
}

/* ============================================================================
 * Part 3: 2 台 VM の NAT ポート変換表 ＋ PGA サブネット設定 ＋ 点線コントロールプレーン
 * ============================================================================ */
export function PgaCloudNatViz() {
  const [mode, setMode] = useState(0);
  const modes = [
    '① PGA のみ ON（NAT なし）',
    '② Public NAT 追加（2 台 VM＋PGA 自動 ON）',
    '③ 外部からの新規 Webhook（NAT で遮断）',
  ] as const;

  const isPgaOnly = mode === 0;
  const isNatOn = mode === 1;
  const isInbound = mode === 2;

  const insights = [
    {
      title: 'PGA は独立装置ではなくサブネット設定：NAT なしで Google API だけ届く',
      body: 'サブネットの PGA を ON にすれば、外部 IP なし VM から GCS へ Google 内部網のまま到達できます（既定の default-internet-gateway ルートを使っても Google 網に留まります）。一般外部 SaaS は外部送信元アドレスがないため届きません。',
    },
    {
      title: '2 台 VM が同じ送信元ポート 51234 を使っても、NAT 変換表で別ポートに分けて双方へ応答を戻せる',
      body: 'Cloud Router は設定管理のコントロールプレーン（点線）でありパケット中継箱ではありません。Public NAT を適用すると対象サブネットの PGA は自動有効化され、GCS 向け通信は NAT 変換されず Google 内部網を通ります。',
    },
    {
      title: '外部からの未承諾な新規接続（Webhook 等）は変換表に該当がなく破棄される',
      body: 'NAT が応答を戻せるのは「内→外で作成した対応表」があるからです。外部から 34.84.10.20:443 へ新規接続が来ても宛先 VM が特定できず遮断されます。外部受信にはロードバランサー等の受信入口を使います。',
    },
  ][mode];

  return (
    <div className="w5-viz-root">
      <div className="standalone sheet w5-canvas">
        <div className="w5-controls">
          <ChoiceGroup label="外向き・受信の経路を切替" choices={modes} value={mode} onChange={setMode} />
        </div>
        <svg viewBox="0 0 880 442" className="w5-svg" role="img" aria-label="外部IPなしVM2台からのPrivate Google AccessとCloud NATポート変換表、Cloud Router設定関係の構造図">
          <ArrowDefs id="w5p3" />

          {/* 左：VPC サブネット枠 */}
          <rect x="20" y="66" width="234" height="316" rx="14" fill={VPC_BG} stroke={GREEN} strokeWidth="1.7" strokeDasharray="7 4" />
          <text x="34" y="88" fontSize="12" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            サブネット（10.20.1.0/24）
          </text>
          <rect x="34" y="98" width="206" height="28" rx="6" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.3" />
          <text x="137" y="116" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            {isPgaOnly ? 'サブネット設定：PGA ON' : 'サブネット設定：PGA 自動 ON'}
          </text>

          {/* VM-A */}
          <rect x="36" y="146" width="202" height="94" rx="10" fill="#fff" stroke={INK} strokeWidth="1.5" />
          <text x="137" y="169" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} fontFamily={SANS}>
            VM-A（外部 IP なし）
          </text>
          <text x="137" y="189" textAnchor="middle" fontSize="11.5" fill={INK} fontFamily={MONO}>
            10.20.1.5
          </text>
          <text x="137" y="210" textAnchor="middle" fontSize="10.5" fill={MUTED} fontFamily={MONO}>
            送信元ポート :51234
          </text>

          {/* VM-B */}
          <rect x="36" y="258" width="202" height="94" rx="10" fill="#fff" stroke={INK} strokeWidth="1.5" />
          <text x="137" y="281" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} fontFamily={SANS}>
            VM-B（外部 IP なし）
          </text>
          <text x="137" y="301" textAnchor="middle" fontSize="11.5" fill={INK} fontFamily={MONO}>
            10.20.1.6
          </text>
          <text x="137" y="322" textAnchor="middle" fontSize="10.5" fill={MUTED} fontFamily={MONO}>
            送信元ポート :51234
          </text>

          {/* 上部中央：Cloud Router（コントロールプレーン・点線接続） */}
          <rect
            x="338"
            y="14"
            width="230"
            height="58"
            rx="10"
            fill={isPgaOnly ? '#f4f6f5' : '#fff'}
            stroke={isPgaOnly ? LINE : MUTED}
            strokeWidth="1.5"
            strokeDasharray="5 3"
          />
          <text x="453" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={isPgaOnly ? MUTED : INK} fontFamily={SANS}>
            Cloud Router（コントロールプレーン）
          </text>
          <text x="453" y="55" textAnchor="middle" fontSize="10" fill={MUTED} fontFamily={SANS}>
            {isPgaOnly ? '未作成' : 'NAT 設定を管理（パケットは通過しない）'}
          </text>

          {!isPgaOnly && (
            <>
              <path
                d="M 568 43 H 644 V 256 H 612"
                fill="none"
                stroke={MUTED}
                strokeWidth="1.8"
                strokeDasharray="5 4"
                markerEnd="url(#w5p3-muted)"
              />
              <rect x="556" y="168" width="96" height="22" rx="4" fill="#fff" stroke={LINE} strokeWidth="1" />
              <text x="604" y="183" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={SANS}>
                設定配布（点線）
              </text>
            </>
          )}

          {/* 中央上：Google 内部網経路（PGA は独立装置にしない） */}
          <path d="M 238 176 C 340 176, 560 120, 660 120" fill="none" stroke={GREEN} strokeWidth="2.6" markerEnd="url(#w5p3-green)" />
          <rect x="284" y="84" width="338" height="44" rx="8" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.3" />
          <text x="453" y="102" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            Google 内部網のまま到達（NAT 変換なし）
          </text>
          <text x="453" y="118" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={MONO}>
            10.20.1.5 のまま（default-internet-gateway ルート利用）
          </text>

          {/* 中央下：Public Cloud NAT と 2 台 VM ポート変換表 */}
          <rect
            x="300"
            y="224"
            width="308"
            height="158"
            rx="12"
            fill={isPgaOnly ? '#f5f7f6' : '#fff'}
            stroke={isPgaOnly ? LINE : isInbound ? BAD : BLUE}
            strokeWidth={isPgaOnly ? '1.3' : '1.8'}
            strokeDasharray={isPgaOnly ? '6 4' : undefined}
          />
          <text x="454" y="248" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={isPgaOnly ? MUTED : isInbound ? BAD : BLUE} fontFamily={SANS}>
            {isPgaOnly ? 'Public Cloud NAT（未配置）' : 'Public Cloud NAT（静的外部 IP：34.84.10.20）'}
          </text>
          {isPgaOnly ? (
            <>
              <text x="454" y="294" textAnchor="middle" fontSize="12" fontWeight="700" fill={BAD} fontFamily={SANS}>
                外部送信元アドレスなし
              </text>
              <text x="454" y="318" textAnchor="middle" fontSize="10.5" fill={MUTED} fontFamily={SANS}>
                既定ルートがあっても一般外部へ出られない
              </text>
            </>
          ) : (
            <g transform="translate(314 260)">
              <rect x="0" y="0" width="280" height="24" rx="4" fill={BLUE_BG} />
              <text x="140" y="16" textAnchor="middle" fontSize="10" fontWeight="700" fill={BLUE} fontFamily={SANS}>
                NAT ポート変換表（送信専用：応答のみ逆引き）
              </text>
              <rect x="0" y="28" width="280" height="28" rx="4" fill="#f9fbfa" stroke={LINE} strokeWidth="1" />
              <text x="140" y="46" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={MONO}>
                10.20.1.5:51234 ↔ 34.84.10.20:40001
              </text>
              <rect x="0" y="60" width="280" height="28" rx="4" fill="#f9fbfa" stroke={LINE} strokeWidth="1" />
              <text x="140" y="78" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK} fontFamily={MONO}>
                10.20.1.6:51234 ↔ 34.84.10.20:40002
              </text>
              <text x="140" y="108" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={isInbound ? BAD : MUTED} fontFamily={SANS}>
                {isInbound ? '× 外部→34.84.10.20:443 は表に該当なく破棄' : '応答の宛先ポート :40001 / :40002 で両 VM へ返送'}
              </text>
            </g>
          )}

          {/* 右上：Google API（GCS） */}
          <rect x="668" y="66" width="192" height="94" rx="10" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.6" />
          <text x="764" y="96" textAnchor="middle" fontSize="13" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            Google API
          </text>
          <text x="764" y="116" textAnchor="middle" fontSize="11" fill={INK} fontFamily={MONO}>
            storage.googleapis.com
          </text>
          <text x="764" y="140" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            ○ PGA 経路で到達
          </text>

          {/* 右下：外部 SaaS（一般インターネット） */}
          <rect x="668" y="236" width="192" height="136" rx="10" fill="#fff" stroke={isNatOn ? BLUE : BAD} strokeWidth="1.6" />
          <text x="764" y="264" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} fontFamily={SANS}>
            外部パートナー SaaS
          </text>
          <text x="764" y="284" textAnchor="middle" fontSize="10.5" fill={MUTED} fontFamily={MONO}>
            一般インターネット
          </text>
          <rect x="682" y="298" width="164" height="58" rx="6" fill={isNatOn ? BLUE_BG : BAD_BG} stroke={isNatOn ? BLUE : BAD} strokeWidth="1.2" />
          <text x="764" y="319" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={isNatOn ? BLUE : BAD} fontFamily={SANS}>
            {isPgaOnly ? '× タイムアウト' : isNatOn ? '○ 34.84.10.20 で受信' : '× 新規 Webhook 不可'}
          </text>
          <text x="764" y="339" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={SANS}>
            {isPgaOnly ? 'NAT 不在で到達不可' : isNatOn ? 'IP 許可リスト登録可' : '受信には LB 等が必要'}
          </text>

          {/* VM ↔ NAT ↔ 外部 SaaS の矢印（mode 1 は VM-A と VM-B の両方に往復矢印を描画） */}
          {isPgaOnly && (
            <line x1="238" y1="300" x2="294" y2="300" stroke={BAD} strokeWidth="2.4" markerEnd="url(#w5p3-bad)" />
          )}
          {isNatOn && (
            <>
              {/* 往路（実線） */}
              <line x1="238" y1="204" x2="296" y2="262" stroke={BLUE} strokeWidth="2.2" markerEnd="url(#w5p3-blue)" />
              <line x1="238" y1="306" x2="296" y2="306" stroke={BLUE} strokeWidth="2.2" markerEnd="url(#w5p3-blue)" />
              <line x1="608" y1="292" x2="662" y2="292" stroke={BLUE} strokeWidth="2.5" markerEnd="url(#w5p3-blue)" />
              {/* 復路（破線：外部→NAT、NAT→VM-A と NAT→VM-B の両方） */}
              <line x1="664" y1="322" x2="612" y2="322" stroke={BLUE} strokeWidth="2" strokeDasharray="5 3" markerEnd="url(#w5p3-blue)" />
              <line x1="296" y1="280" x2="242" y2="224" stroke={BLUE} strokeWidth="1.9" strokeDasharray="5 3" markerEnd="url(#w5p3-blue)" />
              <line x1="296" y1="336" x2="242" y2="336" stroke={BLUE} strokeWidth="1.9" strokeDasharray="5 3" markerEnd="url(#w5p3-blue)" />
            </>
          )}
          {isInbound && (
            <>
              <line x1="668" y1="296" x2="614" y2="296" stroke={BAD} strokeWidth="2.8" markerEnd="url(#w5p3-bad)" />
              <rect x="604" y="274" width="8" height="44" rx="2" fill={BAD} />
            </>
          )}

          {/* 凡例 */}
          <g transform="translate(20 406)">
            <line x1="0" y1="11" x2="26" y2="11" stroke={GREEN} strokeWidth="2.4" />
            <text x="32" y="15" fontSize="11" fill={INK} fontFamily={SANS}>PGA（Google 内部網・NAT 非経由）</text>
            <line x1="252" y1="11" x2="278" y2="11" stroke={BLUE} strokeWidth="2.4" />
            <text x="284" y="15" fontSize="11" fill={INK} fontFamily={SANS}>Cloud NAT 変換経路（実線＝往路／破線＝応答）</text>
            <line x1="590" y1="11" x2="616" y2="11" stroke={MUTED} strokeWidth="1.8" strokeDasharray="5 4" />
            <text x="622" y="15" fontSize="11" fill={MUTED} fontFamily={SANS}>コントロールプレーン設定管理</text>
          </g>
        </svg>
      </div>
      <Insight title={insights.title}>{insights.body}</Insight>
    </div>
  );
}

/* ============================================================================
 * Part 4: Cloud Run 非対称 3 接続 × Egress・NAT 切替 × リビジョン境界
 * ============================================================================ */
export function CloudRunAsymmetricVpcViz() {
  const [mode, setMode] = useState(0);
  const modes = [
    '① private-ranges-only（Rev 1 / NAT なし）',
    '② all-traffic へ変更（Rev 2 / NAT なし）',
    '③ Public NAT 追加（Rev 2 のまま回復）',
  ] as const;

  const isPriv = mode === 0;
  const isAllNoNat = mode === 1;
  const isAllWithNat = mode === 2;

  const revLabel = isPriv ? 'rev-001' : 'rev-002';
  const revNote = isPriv
    ? '初期状態'
    : isAllNoNat
      ? 'Egress 変更 → 新リビジョン生成（イメージ同一）'
      : 'VPC 側 NAT 追加 → リビジョン番号は不変';

  const insights = [
    {
      title: '既定の private-ranges-only：接続① は常に不変、接続② は VPC 経由、接続③ は既定経路で直接外へ',
      body: '検索 VM 側の Ingress FW で許可できる送信元は Cloud Run 用サブネットの CIDR（10.50.2.0/26）のみです（Cloud Run のタグや SA は非対応）。固定 IP が不要なら Cloud NAT なしで一般外部 SaaS へ到達できます。',
    },
    {
      title: 'all-traffic へ変えると新リビジョン（rev-002）が作られ、NAT 不在のため接続③ だけが失敗する',
      body: '接続①（利用者→入口）と接続②（→検索 VM）は正常なままですが、一般公開 IP の外部 SaaS 宛ても VPC 経由で送信されるため、Cloud NAT がないと出口で詰まります。イメージ @sha256:a1b2 の再ビルドは起きません。',
    },
    {
      title: 'VPC 側に Public Cloud NAT を追加すると接続③ が固定 IP で回復し、Cloud Run のリビジョンは増えない',
      body: 'VPC 側（NAT・FW・PGA）の変更は Cloud Run の新リビジョンを作りません。接続③ が静的外部 IP 34.84.10.20 で外部 SaaS へ届き、リビジョンは rev-002 のまま維持されます。',
    },
  ][mode];

  return (
    <div className="w5-viz-root">
      <div className="standalone sheet w5-canvas">
        <div className="w5-controls">
          <ChoiceGroup label="Egress と NAT の構成を切替" choices={modes} value={mode} onChange={setMode} />
        </div>
        <svg viewBox="0 0 894 452" className="w5-svg" role="img" aria-label="Cloud Runの受信Ingressと送信Direct VPC Egressの非対称構造とリビジョン境界図">
          <ArrowDefs id="w5p4" />

          {/* 上段：イメージ vs リビジョン境界トラッカー */}
          <rect x="20" y="12" width="840" height="48" rx="10" fill="#fff" stroke={LINE} strokeWidth="1.3" />
          <rect x="34" y="22" width="218" height="28" rx="6" fill="#f3f5f4" stroke={LINE} strokeWidth="1" />
          <text x="143" y="40" textAnchor="middle" fontSize="11" fontWeight="700" fill={INK} fontFamily={MONO}>
            イメージ：@sha256:a1b2（不変）
          </text>
          <rect
            x="266"
            y="22"
            width="136"
            height="28"
            rx="6"
            fill={isAllNoNat ? WARN_BG : GREEN_BG}
            stroke={isAllNoNat ? WARN : GREEN}
            strokeWidth="1.4"
          />
          <text x="334" y="40" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={isAllNoNat ? '#705621' : GREEN} fontFamily={MONO}>
            リビジョン：{revLabel}
          </text>
          <text x="418" y="40" fontSize="11.5" fontWeight="700" fill={isAllNoNat ? '#705621' : GREEN} fontFamily={SANS}>
            {revNote}
          </text>

          {/* 左側：VPC の外（接続① 固定） */}
          <rect x="20" y="74" width="388" height="324" rx="14" fill="#fff" stroke={LINE} strokeWidth="1.3" />
          <text x="34" y="96" fontSize="11.5" fontWeight="700" fill={MUTED} fontFamily={SANS}>
            VPC の外（受信：VPC ファイアウォールは効かない）
          </text>

          {/* 利用者 */}
          <rect x="32" y="150" width="74" height="92" rx="8" fill="#f7f9f8" stroke={INK} strokeWidth="1.4" />
          <text x="69" y="186" textAnchor="middle" fontSize="12" fontWeight="700" fill={INK} fontFamily={SANS}>利用者</text>
          <text x="69" y="206" textAnchor="middle" fontSize="10" fill={MUTED} fontFamily={SANS}>外部/社内</text>

          {/* Google Frontend */}
          <rect x="132" y="138" width="110" height="116" rx="10" fill={BLUE_BG} stroke={BLUE} strokeWidth="1.5" />
          <text x="187" y="159" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={BLUE} fontFamily={SANS}>
            Google Frontend
          </text>
          <rect x="141" y="170" width="92" height="32" rx="5" fill="#fff" stroke={GREEN} strokeWidth="1.2" />
          <text x="187" y="190" textAnchor="middle" fontSize="10" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            ① Ingress 制御
          </text>
          <rect x="141" y="208" width="92" height="34" rx="5" fill="#fff" stroke={GREEN} strokeWidth="1.2" />
          <text x="187" y="229" textAnchor="middle" fontSize="10" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            ② IAM 認証
          </text>

          {/* Cloud Run コンテナ */}
          <rect x="266" y="138" width="132" height="116" rx="10" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.8" />
          <text x="332" y="162" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={INK} fontFamily={SANS}>
            Cloud Run
          </text>
          <text x="332" y="179" textAnchor="middle" fontSize="10.5" fill={MUTED} fontFamily={MONO}>
            manual-api
          </text>
          <rect x="274" y="193" width="116" height="48" rx="6" fill="#fff" stroke={GREEN} strokeWidth="1.2" />
          <text x="332" y="213" textAnchor="middle" fontSize="8.8" fontWeight="700" fill={GREEN} fontFamily={MONO}>
            {isPriv ? 'private-ranges-only' : 'all-traffic'}
          </text>
          <text x="332" y="231" textAnchor="middle" fontSize="9.2" fill={MUTED} fontFamily={MONO}>
            {revLabel}
          </text>

          {/* 接続① 固定矢印 */}
          <line x1="106" y1="184" x2="128" y2="184" stroke={BLUE} strokeWidth="2.3" markerEnd="url(#w5p4-blue)" />
          <line x1="242" y1="184" x2="262" y2="184" stroke={BLUE} strokeWidth="2.3" markerEnd="url(#w5p4-blue)" />
          <line x1="262" y1="214" x2="246" y2="214" stroke={BLUE} strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#w5p4-blue)" />
          <line x1="128" y1="214" x2="110" y2="214" stroke={BLUE} strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#w5p4-blue)" />
          <rect x="32" y="286" width="364" height="38" rx="7" fill={BLUE_BG} stroke={BLUE} strokeWidth="1.1" />
          <text x="214" y="303" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={BLUE} fontFamily={SANS}>
            接続①（受信）：Egress・NAT を変えても位置と経路は不変
          </text>
          <text x="214" y="318" textAnchor="middle" fontSize="9.5" fill={INK} fontFamily={SANS}>
            internal 受信時は同一プロジェクト VPC 等のみ許可（別途 IAM 必須）
          </text>

          {/* 右上：外部 SaaS（VPC 外） */}
          <rect x="694" y="74" width="166" height="92" rx="10" fill="#fff" stroke={isAllNoNat ? BAD : BLUE} strokeWidth="1.6" />
          <text x="777" y="100" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={INK} fontFamily={SANS}>
            外部 SaaS
          </text>
          <text x="777" y="118" textAnchor="middle" fontSize="10" fill={MUTED} fontFamily={MONO}>
            一般公開 IP
          </text>
          <rect x="706" y="128" width="142" height="28" rx="5" fill={isAllNoNat ? BAD_BG : isAllWithNat ? GREEN_BG : BLUE_BG} />
          <text x="777" y="146" textAnchor="middle" fontSize="10" fontWeight="700" fill={isAllNoNat ? BAD : isAllWithNat ? GREEN : BLUE} fontFamily={SANS}>
            {isPriv ? '○ 既定経路で到達' : isAllNoNat ? '× NAT なしで失敗' : '○ 固定 IP で到達'}
          </text>

          {/* 右下：VPC ネットワーク */}
          <rect x="424" y="180" width="436" height="218" rx="14" fill={VPC_BG} stroke={GREEN} strokeWidth="1.7" strokeDasharray="7 4" />
          <text x="440" y="202" fontSize="12" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            VPC ネットワーク（送信：Direct VPC Egress で接続）
          </text>

          {/* 専用サブネット /26 */}
          <rect x="440" y="216" width="146" height="84" rx="8" fill="#fff" stroke={GREEN} strokeWidth="1.4" />
          <text x="513" y="236" textAnchor="middle" fontSize="11" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            専用サブネット
          </text>
          <text x="513" y="254" textAnchor="middle" fontSize="11" fill={INK} fontFamily={MONO}>
            10.50.2.0/26
          </text>
          <text x="513" y="272" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={SANS}>
            一時 IP 貸出（2倍消費）
          </text>
          <text x="513" y="288" textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily={SANS}>
            他サービスと分離推奨
          </text>

          {/* 検索 VM + NIC FW */}
          <rect x="634" y="216" width="212" height="84" rx="8" fill="#fff" stroke={INK} strokeWidth="1.5" />
          <rect x="634" y="216" width="96" height="84" rx="8" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.5" />
          <text x="682" y="236" textAnchor="middle" fontSize="10" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            NIC Ingress FW
          </text>
          <text x="682" y="253" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={INK} fontFamily={MONO}>
            10.50.2.0/26
          </text>
          <text x="682" y="269" textAnchor="middle" fontSize="9" fill={GREEN} fontFamily={SANS}>
            CIDR 許可 ○
          </text>
          <text x="682" y="285" textAnchor="middle" fontSize="8.5" fill={BAD} fontFamily={SANS}>
            タグ/SA 指定不可
          </text>

          <text x="788" y="246" textAnchor="middle" fontSize="12" fontWeight="700" fill={INK} fontFamily={SANS}>
            検索 VM
          </text>
          <text x="788" y="264" textAnchor="middle" fontSize="10" fill={MUTED} fontFamily={MONO}>
            10.50.1.10:8080
          </text>
          <text x="788" y="284" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            ○ 接続② 常に到達
          </text>

          {/* Public Cloud NAT 枠（VPC 下部：状態ごとに矛盾のない説明） */}
          <rect
            x="440"
            y="316"
            width="406"
            height="68"
            rx="8"
            fill={isAllWithNat ? '#fff' : '#f4f6f5'}
            stroke={isAllWithNat ? GREEN : isAllNoNat ? BAD : LINE}
            strokeWidth={isAllWithNat ? '1.8' : '1.3'}
            strokeDasharray={isAllWithNat ? undefined : '5 4'}
          />
          <text
            x="643"
            y="341"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="700"
            fill={isAllWithNat ? GREEN : isAllNoNat ? BAD : MUTED}
            fontFamily={SANS}
          >
            {isAllWithNat
              ? 'Public Cloud NAT（静的外部 IP：34.84.10.20）稼働中'
              : isAllNoNat
                ? '× Public Cloud NAT 未配置（all-traffic の一般外部宛てが出られない）'
                : 'Public Cloud NAT：不要（private-ranges-only は既定経路で直接外へ）'}
          </text>
          <text x="643" y="365" textAnchor="middle" fontSize="9.2" fill={isAllNoNat ? BAD : MUTED} fontFamily={SANS}>
            {isAllWithNat
              ? '10.50.2.0/26 を対象に含めることで接続③ が固定 IP で外部 SaaS へ到達'
              : isAllNoNat
                ? '一般外部は NAT 等が必要（Google API 向けもサブネット PGA ON が必要）'
                : '固定送信元 IP 要件がない場合、NAT なしで一般外部 SaaS へ到達可'}
          </text>

          {/* 接続②（mode 0）または 接続②③（mode 1・2）を専用サブネットへ投入し、そこから分岐 */}
          <path d="M 398 224 C 414 224, 418 258, 436 258" fill="none" stroke={GREEN} strokeWidth="2.6" markerEnd="url(#w5p4-green)" />
          {!isPriv && (
            <rect x="336" y="258" width="60" height="20" rx="4" fill={GREEN_BG} stroke={GREEN} strokeWidth="1" />
          )}
          {!isPriv && (
            <text x="366" y="272" textAnchor="middle" fontSize="9.2" fontWeight="700" fill={GREEN} fontFamily={SANS}>
              接続②③
            </text>
          )}
          <line x1="586" y1="258" x2="628" y2="258" stroke={GREEN} strokeWidth="2.6" markerEnd="url(#w5p4-green)" />
          <text x="608" y="248" textAnchor="middle" fontSize="10" fontWeight="700" fill={GREEN} fontFamily={SANS}>
            接続②
          </text>

          {/* 接続③ 矢印（状態別：all-traffic 時は必ず専用サブネット下部から NAT 側へ分岐） */}
          {isPriv && (
            <>
              <path d="M 398 158 C 460 116, 560 116, 688 116" fill="none" stroke={BLUE} strokeWidth="2.5" markerEnd="url(#w5p4-blue)" />
              <rect x="444" y="84" width="232" height="24" rx="5" fill={BLUE_BG} stroke={BLUE} strokeWidth="1.1" />
              <text x="560" y="100" textAnchor="middle" fontSize="10" fontWeight="700" fill={BLUE} fontFamily={SANS}>
                接続③：Google 既定経路（VPC 非経由）
              </text>
            </>
          )}
          {isAllNoNat && (
            <>
              <line x1="513" y1="300" x2="513" y2="313" stroke={BAD} strokeWidth="2.6" markerEnd="url(#w5p4-bad)" />
              <rect x="524" y="301" width="68" height="19" rx="4" fill={BAD_BG} stroke={BAD} strokeWidth="1.1" />
              <text x="558" y="314" textAnchor="middle" fontSize="9.2" fontWeight="700" fill={BAD} fontFamily={SANS}>
                接続③ 遮断
              </text>
            </>
          )}
          {isAllWithNat && (
            <>
              <line x1="513" y1="300" x2="513" y2="313" stroke={GREEN} strokeWidth="2.6" markerEnd="url(#w5p4-green)" />
              <text x="546" y="312" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={GREEN} fontFamily={SANS}>
                接続③
              </text>
              <path d="M 846 348 H 870 V 126 H 864" fill="none" stroke={GREEN} strokeWidth="2.5" markerEnd="url(#w5p4-green)" />
              <rect x="434" y="114" width="248" height="28" rx="6" fill={GREEN_BG} stroke={GREEN} strokeWidth="1.2" />
              <text x="558" y="132" textAnchor="middle" fontSize="10" fontWeight="700" fill={GREEN} fontFamily={SANS}>
                接続③：VPC → NAT（34.84.10.20）→ 外部
              </text>
            </>
          )}

          {/* 凡例 */}
          <g transform="translate(20 416)">
            <line x1="0" y1="11" x2="26" y2="11" stroke={BLUE} strokeWidth="2.4" />
            <text x="32" y="15" fontSize="11" fill={INK} fontFamily={SANS}>接続①（受信・固定）／既定外部経路</text>
            <line x1="262" y1="11" x2="288" y2="11" stroke={GREEN} strokeWidth="2.4" />
            <text x="294" y="15" fontSize="11" fill={INK} fontFamily={SANS}>接続②・③（VPC 経由通過）</text>
            <line x1="484" y1="11" x2="510" y2="11" stroke={BAD} strokeWidth="2.4" />
            <text x="516" y="15" fontSize="11" fill={BAD} fontFamily={SANS}>NAT 不在による出口遮断</text>
          </g>
        </svg>
      </div>
      <Insight title={insights.title}>{insights.body}</Insight>
    </div>
  );
}
