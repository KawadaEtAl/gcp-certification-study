import { useId, useState, type ReactNode } from 'react';
import { Art, ChoiceGroup, Disclosure, GuidedText, type ArtName } from '../ui';
import './week5Patterns.css';

/* ============================================================================
 * 共通の空間言語
 *   白い道 = 経路 / VM の縁のれんが = VPC ファイアウォールの許可
 *   色付きの部屋 = ポートの待ち受け / 封筒 = パケット
 * 縦長の図は幅 358 の座標で描き、390px の画面でほぼ等倍になる。
 * ========================================================================== */
const INK = '#192925';
const MINT = '#87e3ab';
const GREEN = '#136843';
const BAD = '#993d2e';
const PALE = '#a9c3b4';
const BLUSH = '#e9cfc9';

type Tone = 'ink' | 'muted' | 'green' | 'bad' | 'white';
const textFill: Record<Tone, string> = {
  ink: 'var(--ink)',
  muted: 'var(--muted)',
  green: 'var(--green)',
  bad: 'var(--bad)',
  white: '#fff',
};

function T({
  x,
  y,
  s = 14,
  tone = 'ink',
  b = false,
  m = false,
  a = 'start',
  children,
}: {
  x: number;
  y: number;
  s?: number;
  tone?: Tone;
  b?: boolean;
  m?: boolean;
  a?: 'start' | 'middle' | 'end';
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={s}
      fill={textFill[tone]}
      fontWeight={b ? 700 : 500}
      textAnchor={a}
      className={m ? 'w5-mono' : undefined}
    >
      {children}
    </text>
  );
}

function Pic({ name, x, y, w }: { name: ArtName; x: number; y: number; w: number }) {
  return (
    <svg x={x} y={y} width={w} height={(w * 196) / 240} viewBox="0 0 240 196" className="w5-pic">
      <Art name={name} />
    </svg>
  );
}

type RoadSpec = { d: string; w?: number; off?: boolean };
/* 縁取りを先に全部描き、白い面を重ねる。分岐の継ぎ目に線が残らない。 */
function Roads({ roads }: { roads: RoadSpec[] }) {
  const sorted = [...roads].sort((p, q) => Number(q.off ?? false) - Number(p.off ?? false));
  return (
    <g fill="none" strokeLinejoin="miter">
      {sorted.map((r) => (
        <path key={'e' + r.d} d={r.d} stroke={r.off ? PALE : INK} strokeWidth={(r.w ?? 28) + 3} />
      ))}
      {sorted.map((r) => (
        <path key={'f' + r.d} d={r.d} stroke="#fff" strokeWidth={r.w ?? 28} />
      ))}
    </g>
  );
}

function Flow({
  d,
  tone = 'green',
  dashed = false,
  head = true,
  w = 4,
}: {
  d: string;
  tone?: 'ink' | 'green' | 'bad' | 'muted';
  dashed?: boolean;
  head?: boolean;
  w?: number;
}) {
  const id = useId();
  const color = { ink: INK, green: GREEN, bad: BAD, muted: '#6f8278' }[tone];
  return (
    <g>
      {head && (
        <defs>
          <marker id={id} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0 0L10 5L0 10Z" fill={color} />
          </marker>
        </defs>
      )}
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={w}
        strokeLinejoin="round"
        strokeDasharray={dashed ? '7 5' : undefined}
        markerEnd={head ? `url(#${id})` : undefined}
      />
    </g>
  );
}

function Stop({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="12.5" fill={BAD} stroke="#fff" strokeWidth="2.5" />
      <path d="M-4.6-4.6L4.6 4.6M4.6-4.6L-4.6 4.6" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}
function Pass({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="12.5" fill={GREEN} stroke="#fff" strokeWidth="2.5" />
      <path
        d="M-5.4 .4L-1.6 4.4L5.6-4"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/* 縦に進む道と交わる門。cx は開口部の中心、y は上端。 */
type GateState = 'open' | 'shut' | 'idle';
function Gate({
  cx,
  y,
  state,
  open = 30,
  tail = 24,
}: {
  cx: number;
  y: number;
  state: GateState;
  open?: number;
  tail?: number;
}) {
  const h = 24;
  const l = cx - open / 2;
  const r = cx + open / 2;
  const edge = state === 'idle' ? PALE : INK;
  const jamb = state === 'open' ? MINT : '#fff';
  return (
    <g stroke={edge} strokeWidth="1.6" fill="#fff">
      <rect x={l} y={y - 1} width={open} height={h + 2} stroke="none" />
      <rect x={l - 46} y={y} width="24" height={h} />
      <rect x={l - 22} y={y} width="22" height={h} fill={jamb} />
      <rect x={r} y={y} width="22" height={h} fill={jamb} />
      <rect x={r + 22} y={y} width={tail} height={h} />
      <path d={`M${l - 46} ${y + h / 2}h24M${r + 22} ${y + h / 2}h${tail}`} fill="none" />
      {state === 'shut' && <rect x={l} y={y} width={open} height={h} fill={BLUSH} />}
    </g>
  );
}

function Chip({
  x,
  y,
  w,
  h = 26,
  s = 14,
  kind = 'ip',
  children,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  s?: number;
  kind?: 'ip' | 'port' | 'plain' | 'bad';
  children: ReactNode;
}) {
  const look = {
    ip: { fill: INK, stroke: INK, tone: 'white' as Tone },
    port: { fill: MINT, stroke: INK, tone: 'ink' as Tone },
    plain: { fill: '#fff', stroke: '#8b9a91', tone: 'muted' as Tone },
    bad: { fill: '#fff', stroke: BAD, tone: 'bad' as Tone },
  }[kind];
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="6" fill={look.fill} stroke={look.stroke} strokeWidth="1.3" />
      <T x={x + w / 2} y={y + h / 2 + s * 0.36} s={s} m b={kind !== 'plain'} a="middle" tone={look.tone}>
        {children}
      </T>
    </g>
  );
}

function Letter({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
      <rect x="-17" y="-11.5" width="34" height="23" rx="3" fill="#fff" />
      <path d="M-16-9.5L0 2L16-9.5" fill="none" />
    </g>
  );
}

function VpcArea({ x, y, w, h, label = 'VPC' }: { x: number; y: number; w: number; h: number; label?: string }) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="14"
        fill="#dcefe3"
        stroke={GREEN}
        strokeWidth="1.8"
        strokeDasharray="6 5"
      />
      <T x={x + 14} y={y + 23} s={14} b>
        {label}
      </T>
    </g>
  );
}

function Panel({
  x,
  y,
  w,
  h,
  tone = 'ink',
  dashed = false,
  fill = '#fff',
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  tone?: 'ink' | 'pale' | 'green' | 'bad';
  dashed?: boolean;
  fill?: string;
}) {
  const stroke = { ink: INK, pale: PALE, green: GREEN, bad: BAD }[tone];
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx="8"
      fill={fill}
      stroke={stroke}
      strokeWidth="1.7"
      strokeDasharray={dashed ? '6 5' : undefined}
    />
  );
}

/* --- 枠組み ------------------------------------------------------------- */
function Lead({ children }: { children: string }) {
  return (
    <div className="w5-lead">
      {children.split('\n').map((line) => (
        <p key={line}>
          <GuidedText text={line} />
        </p>
      ))}
    </div>
  );
}

function Pick({
  label,
  choices,
  state,
}: {
  label: string;
  choices: readonly string[];
  state: readonly [number, (i: number) => void];
}) {
  return (
    <div className="w5-pick">
      <span aria-hidden="true">{label}</span>
      <ChoiceGroup label={label} choices={choices} value={state[0]} onChange={state[1]} />
    </div>
  );
}

function Fig({
  title,
  controls,
  note,
  wide = false,
  bare = false,
  children,
}: {
  title: string;
  controls?: ReactNode;
  note: string;
  wide?: boolean;
  bare?: boolean;
  children: ReactNode;
}) {
  return (
    <figure className={'w5-fig' + (wide ? ' is-wide' : '')}>
      <div className="w5-ask">
        <h2>{title.replace(/(Cloud|検索) /g, '$1\u00a0').replace(/ (?=[ぁ-ん])/g, '\u00a0')}</h2>
        {controls}
      </div>
      <div className={'w5-canvas' + (bare ? '' : ' figure sheet')}>{children}</div>
      <figcaption aria-live={controls ? 'polite' : undefined}>
        <GuidedText text={note} />
      </figcaption>
    </figure>
  );
}

function Map({
  h,
  desc,
  w = 358,
  only,
  children,
}: {
  h: number;
  desc: string;
  w?: number;
  only?: 'wide' | 'narrow';
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={desc}
      className={'w5-map' + (only ? ' only-' + only : '')}
    >
      {children}
    </svg>
  );
}

function Verdict({ ok, children }: { ok: boolean | null; children: ReactNode }) {
  return (
    <span className={'w5-verdict ' + (ok === null ? 'none' : ok ? 'ok' : 'no')}>
      <span aria-hidden="true">{ok === null ? '－' : ok ? '✓' : '✕'}</span> {children}
    </span>
  );
}

/* ============================================================================
 * Part 0  2 つの接続、止まる 3 か所、通信の 4 段階
 * ========================================================================== */
function Magnifier({ x, y }: { x: number; y: number }) {
  return (
    <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
      <circle cx={x} cy={y} r="10" fill="#fff" />
      <path d={`M${x + 7} ${y + 7}l9 9`} />
    </g>
  );
}
function Num({ x, y, n, green = false, r = 13 }: { x: number; y: number; n: number; green?: boolean; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={green ? GREEN : INK} />
      <T x={x} y={y + 5} s={14.5} b tone="white" a="middle">
        {n}
      </T>
    </g>
  );
}

function ConnectionMapWide() {
  return (
    <Map
      only="wide"
      w={888}
      h={456}
      desc="接続 1 は利用者から入口を通って Cloud Run で終わる。接続 2 は Cloud Run から始まり、宛先 10.50.1.10 の 8080 番へ向かう。経路を進み、検索 VM の縁の許可を通り、8080 番で待ち受ける検索アプリに届く。"
    >
      <g fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 68v-10H336v10" />
        <path d="M352 68v-10H874v10" stroke={GREEN} />
      </g>
      <Num x={30} y={32} n={1} />
      <T x={52} y={38} s={17} b>
        入口の接続
      </T>
      <Num x={366} y={32} n={2} green />
      <T x={388} y={38} s={17} b>
        社内の接続
      </T>

      <VpcArea x={410} y={82} w={466} h={362} />
      <T x={458} y={105} s={13.5} tone="muted">
        社内ネットワーク
      </T>

      <Roads roads={[{ d: 'M500 262V352', w: 16, off: true }, { d: 'M340 262H617' }]} />
      <Pic name="vm" x={454} y={330} w={92} />
      <T x={500} y={420} s={13} tone="muted" a="middle">
        別の VM
      </T>
      <T x={500} y={437} s={12.5} m tone="muted" a="middle">
        10.50.1.20
      </T>

      <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
        <path d="M618 124l12-12H864l-12 12Z" fill="#fff" />
        <path d="M852 124l12-12V414l-12 12Z" fill="#cad9d1" />
        <rect x="618" y="124" width="234" height="302" fill="#fff" />
      </g>
      <Pic name="vm" x={624} y={130} w={76} />
      <T x={706} y={152} s={17} b>
        検索 VM
      </T>
      <Chip x={706} y={161} w={108} h={28} s={15}>
        10.50.1.10
      </Chip>

      <rect x="676" y="208" width="164" height="106" rx="10" fill="#edf6f0" stroke={INK} strokeWidth="2" />
      <rect x="668" y="240" width="16" height="44" rx="3" fill={MINT} stroke={INK} strokeWidth="2" />
      <Chip x={692} y={217} w={52} s={15} kind="port">
        8080
      </Chip>
      <T x={751} y={236} s={15} b>
        検索アプリ
      </T>
      <Magnifier x={715} y={274} />
      <T x={751} y={272} s={15} b>
        待ち受け
      </T>
      <T x={751} y={293} s={14.5} b tone="green">
        ✓ あり
      </T>
      <path d="M646 272V372H664" fill="none" stroke={PALE} strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
      <rect x="676" y="342" width="164" height="58" rx="10" fill="#f7f9f7" stroke="#8b9a91" strokeWidth="1.6" />
      <rect x="668" y="354" width="16" height="34" rx="3" fill="#fff" stroke="#8b9a91" strokeWidth="1.6" />
      <Chip x={692} y={358} w={36} s={15} kind="plain">
        22
      </Chip>
      <T x={738} y={377} s={14} tone="muted">
        遠隔操作 SSH
      </T>

      <g fill="#fff" stroke={INK} strokeWidth="1.8">
        <rect x="592" y="210" width="26" height="18" />
        <rect x="592" y="228" width="26" height="18" fill={MINT} />
        <rect x="592" y="278" width="26" height="18" fill={MINT} />
        <rect x="592" y="296" width="26" height="18" />
        <path d="M605 210v18M605 296v18" fill="none" />
      </g>
      <T x={610} y={336} s={15} b a="end">
        許可
      </T>
      <T x={610} y={356} s={14.5} b tone="green" a="end">
        ✓ 8080
      </T>

      <Flow d="M112 262H140" tone="ink" />
      <Flow d="M212 262H242" tone="ink" />
      <Pic name="portal" x={4} y={210} w={124} />
      <Pic name="gateway" x={128} y={216} w={104} />
      <Flow d="M356 262H656" w={4.8} />
      <Pic name="server" x={226} y={190} w={158} />

      <path d="M448 216V250" stroke={INK} strokeWidth="1.6" strokeDasharray="3 4" fill="none" />
      <Letter x={448} y={262} />
      <T x={424} y={146} s={14.5} b>
        宛先
      </T>
      <T x={477} y={176} s={13} tone="muted" a="middle">
        どの機器
      </T>
      <T x={564} y={176} s={13} tone="muted" a="middle">
        どのアプリ
      </T>
      <Chip x={424} y={184} w={106} h={29} s={15}>
        10.50.1.10
      </Chip>
      <Chip x={537} y={184} w={54} h={29} s={15} kind="port">
        8080
      </Chip>
      <T x={516} y={300} s={15} b>
        経路
      </T>
      <T x={516} y={320} s={14.5} b tone="green">
        ✓ あり
      </T>

      <rect x="146" y="184" width="68" height="27" rx="13.5" fill="#fff" stroke={GREEN} strokeWidth="1.6" />
      <T x={180} y={203} s={14.5} b tone="green" a="middle">
        IAM ✓
      </T>
      <T x={66} y={344} s={16} b a="middle">
        利用者
      </T>
      <T x={180} y={344} s={16} b a="middle">
        入口
      </T>
      <T x={180} y={364} s={13} tone="muted" a="middle">
        Google Frontend
      </T>
      <T x={304} y={344} s={16} b a="middle">
        Cloud Run
      </T>
      <g>
        <rect x="246" y="372" width="74" height="26" rx="6" fill="#fff" stroke={INK} strokeWidth="1.4" />
        <T x={283} y={390} s={13} a="middle">
          1 の受け手
        </T>
        <rect x="326" y="372" width="74" height="26" rx="6" fill="#fff" stroke={GREEN} strokeWidth="1.4" />
        <T x={363} y={390} s={13} b tone="green" a="middle">
          2 の送り手
        </T>
      </g>
    </Map>
  );
}

function ConnectionMapNarrow() {
  return (
    <Map
      only="narrow"
      h={786}
      desc="接続 1 は利用者から入口を通って Cloud Run で終わる。接続 2 は Cloud Run から下へ始まり、経路、検索 VM の縁の許可、8080 番の待ち受けを順に通って検索アプリに届く。"
    >
      <Num x={26} y={26} n={1} r={12} />
      <T x={46} y={32} s={16} b>
        入口の接続
      </T>
      <VpcArea x={8} y={250} w={342} h={526} />
      <T x={62} y={273} s={13} tone="muted">
        社内ネットワーク
      </T>
      <Roads roads={[{ d: 'M92 432H280', w: 11, off: true }, { d: 'M290 150V472', w: 28 }]} />
      <Pic name="vm" x={18} y={384} w={82} />
      <T x={104} y={399} s={13} tone="muted">
        別の VM
      </T>
      <Chip x={104} y={404} w={86} h={21} s={12.5} kind="plain">
        10.50.1.20
      </Chip>

      <rect x="20" y="496" width="318" height="264" rx="4" fill="#fff" stroke={INK} strokeWidth="2" />
      <Pic name="vm" x={28} y={504} w={72} />
      <T x={106} y={526} s={16} b>
        検索 VM
      </T>
      <Chip x={106} y={535} w={108} s={15}>
        10.50.1.10
      </Chip>
      <Gate cx={290} y={472} state="open" tail={11} />
      <T x={218} y={490} s={14.5} b tone="green" a="end">
        <tspan fill="var(--ink)">許可</tspan>
        <tspan dx="8">✓ 8080</tspan>
      </T>

      <rect x="36" y="578" width="214" height="98" rx="10" fill="#edf6f0" stroke={INK} strokeWidth="1.8" />
      <rect x="242" y="606" width="16" height="42" rx="3" fill={MINT} stroke={INK} strokeWidth="1.8" />
      <Chip x={48} y={589} w={52} h={25} s={15} kind="port">
        8080
      </Chip>
      <T x={110} y={607} s={15} b>
        検索アプリ
      </T>
      <Magnifier x={70} y={640} />
      <T x={110} y={640} s={15} b>
        待ち受け
      </T>
      <T x={110} y={661} s={14} b tone="green">
        ✓ あり
      </T>
      <path d="M290 640V717H264" fill="none" stroke={PALE} strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
      <rect x="36" y="692" width="214" height="50" rx="10" fill="#f7f9f7" stroke="#8b9a91" strokeWidth="1.4" />
      <rect x="242" y="701" width="16" height="32" rx="3" fill="#fff" stroke="#8b9a91" strokeWidth="1.4" />
      <Chip x={48} y={704} w={38} h={25} s={15} kind="plain">
        22
      </Chip>
      <T x={110} y={722} s={14} tone="muted">
        遠隔操作 SSH
      </T>

      <Flow d="M290 160V627H270" w={4.5} />
      <Flow d="M102 130H128" tone="ink" w={3.4} />
      <Flow d="M192 130H232" tone="ink" w={3.4} />
      <Pic name="portal" x={4} y={87} w={104} />
      <Pic name="gateway" x={112} y={92} w={96} />
      <Pic name="server" x={229} y={75} w={128} />
      <T x={56} y={66} s={15} b a="middle">
        利用者
      </T>
      <T x={160} y={66} s={15} b a="middle">
        入口
      </T>
      <T x={290} y={66} s={15} b a="middle">
        Cloud Run
      </T>
      <rect x="130" y="172" width="60" height="24" rx="12" fill="#fff" stroke={GREEN} strokeWidth="1.5" />
      <T x={160} y={189} s={13.5} b tone="green" a="middle">
        IAM ✓
      </T>
      <T x={160} y={213} s={12.5} tone="muted" a="middle">
        Google Frontend
      </T>
      <Num x={26} y={230} n={2} green r={12} />
      <T x={46} y={236} s={16} b>
        社内の接続
      </T>

      <T x={24} y={308} s={14} b>
        宛先
      </T>
      <Chip x={24} y={316} w={108} h={28} s={15}>
        10.50.1.10
      </Chip>
      <Chip x={137} y={316} w={52} h={28} s={15} kind="port">
        8080
      </Chip>
      <T x={78} y={361} s={12.5} tone="muted" a="middle">
        どの機器
      </T>
      <T x={163} y={361} s={12.5} tone="muted" a="middle">
        どのアプリ
      </T>
      <path d="M191 330H271" stroke={INK} strokeWidth="1.5" strokeDasharray="3 4" fill="none" />
      <Letter x={290} y={330} />
      <T x={266} y={385} s={15} b a="end">
        経路
      </T>
      <T x={266} y={405} s={14} b tone="green" a="end">
        ✓ あり
      </T>
    </Map>
  );
}

type LaneKind = 'route' | 'allow' | 'listen';
const lanes: { kind: LaneKind; name: string; back: string; code: string }[] = [
  { kind: 'route', name: '経路がない', back: '応答なし', code: 'timeout' },
  { kind: 'allow', name: '許可がない', back: '応答なし', code: 'timeout' },
  { kind: 'listen', name: '待ち受けがない', back: 'すぐ断られる', code: 'connection refused' },
];
/* 1 行分の道。cy は道の中心、x0 から順に Cloud Run・道・門・部屋を置く。 */
function Lane({
  kind,
  cy,
  x0,
  gate,
  room,
  roomW,
  half,
}: {
  kind: LaneKind;
  cy: number;
  x0: number;
  gate: number;
  room: number;
  roomW: number;
  half: number;
}) {
  const noRoute = kind === 'route';
  const noAllow = kind === 'allow';
  const noListen = kind === 'listen';
  const mid = (x0 + gate) / 2;
  const zig = half / 2;
  return (
    <g>
      {noRoute ? (
        <>
          <path
            d={`M${x0} ${cy - half}H${mid - 18}l-7 ${zig} 7 ${zig}-7 ${zig} 7 ${zig}H${x0}Z`}
            fill="#fff"
            stroke={INK}
            strokeWidth="1.5"
          />
          <path
            d={`M${mid + 18} ${cy - half}H${gate}V${cy + half}H${mid + 18}l7 ${-zig}-7 ${-zig} 7 ${-zig}Z`}
            fill="#fff"
            stroke={PALE}
            strokeWidth="1.5"
          />
        </>
      ) : (
        <rect x={x0} y={cy - half} width={gate - x0} height={half * 2} fill="#fff" stroke={INK} strokeWidth="1.5" />
      )}
      <g fill={noListen ? MINT : '#fff'} stroke={noRoute ? PALE : INK} strokeWidth="1.5">
        <rect x={gate} y={cy - half - 16} width="24" height="16" />
        {noAllow && <rect x={gate} y={cy - half} width="24" height={half * 2} fill={BLUSH} />}
        <rect x={gate} y={cy + half} width="24" height="16" />
      </g>
      <rect
        x={room}
        y={cy - half - 9}
        width={roomW}
        height={half * 2 + 18}
        rx="8"
        fill="#fff"
        stroke={noListen ? BAD : PALE}
        strokeWidth="1.6"
        strokeDasharray={noListen ? '6 5' : undefined}
      />
      <rect
        x={room - 7}
        y={cy - 14}
        width="14"
        height="28"
        rx="3"
        fill={noListen ? BLUSH : '#fff'}
        stroke={noListen ? BAD : PALE}
        strokeWidth="1.5"
      />
      {!noListen && (
        <T x={room + roomW / 2 + 3} y={cy + 5} s={14} m tone="muted" a="middle">
          8080
        </T>
      )}
      {noRoute && <Flow d={`M${x0} ${cy}H${mid - 16}`} head={false} />}
      {noAllow && <Flow d={`M${x0} ${cy}H${gate - 4}`} head={false} />}
      {noListen && (
        <>
          <Flow d={`M${x0} ${cy - 7}H${room - 18}`} w={3.5} />
          <Flow d={`M${room - 11} ${cy + 8}H${x0 + 24}`} w={3.1} tone="bad" />
        </>
      )}
      <Stop x={noRoute ? mid : noAllow ? gate + 12 : room + roomW / 2 + 3} y={cy} />
    </g>
  );
}

function FailureLanes() {
  const desc =
    '経路がないときと許可がないときは返事がなく、タイムアウトになる。待ち受けがないときは検索 VM まで届き、connection refused がすぐ返る。';
  return (
    <>
      <Map only="wide" w={888} h={318} desc={desc}>
        <T x={325} y={20} b a="middle">
          経路
        </T>
        <T x={468} y={20} b a="middle">
          許可
        </T>
        <T x={600} y={20} b a="middle">
          待ち受け
        </T>
        <T x={690} y={20} b>
          Cloud Run に返る反応
        </T>
        {lanes.map((l, i) => (
          <g key={l.kind} transform={`translate(0 ${32 + i * 96})`}>
            <rect x="1" y="1" width="886" height="84" rx="14" fill="#edf6f0" stroke="#dae3dd" />
            <T x={20} y={49} s={16} b>
              {l.name}
            </T>
            <Lane kind={l.kind} cy={43} x0={200} gate={456} room={562} roomW={80} half={17} />
            <Pic name="server" x={136} y={9} w={84} />
            <path d="M668 15V71" stroke="#c3d3c9" strokeWidth="1.5" />
            <T x={690} y={39} s={16} b tone="bad">
              {l.back}
            </T>
            <T x={690} y={61} s={13.5} m tone="muted">
              {l.code}
            </T>
          </g>
        ))}
      </Map>
      <Map only="narrow" h={448} desc={desc}>
        {lanes.map((l, i) => (
          <g key={l.kind} transform={`translate(0 ${i * 152})`}>
            <rect x="1" y="1" width="356" height="138" rx="12" fill="#edf6f0" stroke="#dae3dd" />
            <T x={14} y={27} s={15.5} b>
              {l.name}
            </T>
            <T x={344} y={27} s={15} b tone="bad" a="end">
              {l.back}
            </T>
            <T x={344} y={45} s={12.5} m tone="muted" a="end">
              {l.code}
            </T>
            <Lane kind={l.kind} cy={82} x0={56} gate={176} room={262} roomW={74} half={16} />
            <Pic name="server" x={4} y={56} w={64} />
            <T x={116} y={131} s={13} b a="middle" tone={i === 0 ? 'bad' : 'green'}>
              {i === 0 ? '経路' : '✓ 経路'}
            </T>
            <T x={188} y={131} s={13} b={i > 0} a="middle" tone={i === 0 ? 'muted' : i === 1 ? 'bad' : 'green'}>
              {i === 2 ? '✓ 許可' : '許可'}
            </T>
            <T x={299} y={131} s={13} b={i === 2} a="middle" tone={i === 2 ? 'bad' : 'muted'}>
              待ち受け
            </T>
          </g>
        ))}
      </Map>
    </>
  );
}

const stageHeads: { name: string; art: ArtName; what: string }[] = [
  { name: 'DNS', art: 'dns', what: '名前を IP に' },
  { name: 'TCP', art: 'interconnect', what: 'IP とポートへ接続' },
  { name: 'TLS', art: 'vpn', what: '暗号化' },
  { name: 'HTTP', art: 'session', what: '依頼と応答' },
];
type Step = 'ok' | 'no' | 'none';
const stageRows: { seen: string; sub: string; steps: Step[] }[] = [
  { seen: 'timeout', sub: '応答なし', steps: ['ok', 'no', 'none', 'none'] },
  { seen: 'connection refused', sub: 'すぐ断られる', steps: ['ok', 'no', 'none', 'none'] },
  { seen: '403 / 404', sub: 'エラー応答が届く', steps: ['ok', 'ok', 'ok', 'no'] },
  { seen: '200', sub: '結果が届く', steps: ['ok', 'ok', 'ok', 'ok'] },
];
function StageTable() {
  const word = { ok: '通過', no: '止まる', none: '未到達' };
  return (
    <table className="w5-stages">
      <thead>
        <tr>
          <th scope="col">見えた反応</th>
          {stageHeads.map((h) => (
            <th scope="col" key={h.name}>
              <Art name={h.art} />
              <b>{h.name}</b>
              <small>{h.what}</small>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {stageRows.map((r) => (
          <tr key={r.seen}>
            <th scope="row">
              <code>{r.seen}</code>
              <small>{r.sub}</small>
            </th>
            {r.steps.map((s, i) => (
              <td key={i} className={'is-' + s}>
                <i aria-hidden="true">{{ ok: '✓', no: '✕', none: '－' }[s]}</i>
                <span>{i === 3 && s === 'no' ? 'エラー応答' : word[s]}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Week5ConnectionMapViz() {
  return (
    <div className="w5">
      <Lead>
        {
          '利用者のリクエストは、Cloud Run に届いたところで 1 本目の接続として一区切りになります。社内の **検索 VM**（検索アプリを動かす社内専用の仮想マシン）へ問い合わせるときは、Cloud Run 自身がクライアントになって 2 本目の接続を新しく張ります。入口の IAM が通っていても、この 2 本目が届くとは限りません。\n宛先には 2 つの情報を組み合わせて指定します。**IP アドレス** が「どの機器か」、**ポート番号** が「その機器の中でどのアプリか」を表します。なお、サブネットは IP アドレスを割り当てる区画の単位であり、アプリの区別には使いません（Part 1）。'
        }
      </Lead>
      <Fig
        wide
        title="Cloud Run から検索 VM へ、どこを通って届く？"
        note="2 本目の接続は、経路（ルート）、許可（VM ごとの VPC ファイアウォール）、待ち受け（アプリのポート）の 3 つが揃って初めて成立します。ファイアウォールも待ち受けもポート番号ごとに異なるため、`22` 番の SSH が通っていても `8080` 番が通るとは限りません。"
      >
        <ConnectionMapWide />
        <ConnectionMapNarrow />
      </Fig>
      <Fig
        wide
        bare
        title="2 本目の接続は、3 か所のどこかで止まる"
        note="`connection refused` がすぐ返るなら、経路もファイアウォールも抜けて検索 VM の OS まで届いています。一方、経路不足とファイアウォール遮断はどちらも応答なしの `timeout` になるため、反応だけでは区別できません。接続②の失敗は Cloud Run の `stdout` に記録され、利用者には `502` や `504` として返ります。ルートとファイアウォールの判定手順は Part 2 で確かめます。"
      >
        <FailureLanes />
      </Fig>
      <div className="w5-predict">
        <p>
          <b>先に予測してみる</b>
          <GuidedText text="Cloud Run の設定で、宛先を `10.50.1.10:8081` と書き間違えました。3 か所のどこで止まり、Cloud Run にはどんな反応が返るでしょうか。" />
        </p>
        <Disclosure title="答えを確かめる">
          <p>
            <GuidedText text="**許可（VPC ファイアウォール）** で止まり、`timeout` になります。IP アドレスは正しいので経路はありますが、許可されているのは `8080` 番だけです。もし `8081` 番も許可されていれば VM の OS まで届き、待ち受けアプリがないため `connection refused` に変わります。" />
          </p>
        </Disclosure>
      </div>
      <Lead>
        {
          '`https://…` を呼ぶ 1 本の接続の中では、**DNS → TCP → TLS → HTTP** の 4 段階が順に進みます。前の段階が終わらないと次は始まらないため、見えた反応から「どこまで進んだか」を逆算できます。'
        }
      </Lead>
      <Fig
        wide
        title="見えた反応から、どの段階まで進んだと分かる？"
        note="HTTP ステータスが 1 つでも返っていれば、その接続の DNS・TCP・TLS までは成功しています。調査対象は経路やファイアウォールではなく、入口の IAM やアプリ側です。なお、検索 VM への接続は IP アドレス直指定の `http://` なので、DNS と TLS を経ずに TCP から始まります。"
      >
        <StageTable />
      </Fig>
    </div>
  );
}

/* ============================================================================
 * Part 1  グローバル VPC、/N の境界、予約 4 IP と拡張
 * ========================================================================== */
function VpcScopeFig() {
  const mode = useState(0);
  const auto = mode[0] === 1;
  const regions = [
    { x: 18, name: '東京', cidr: auto ? '10.146.0.0/20' : '10.50.1.0/26', vm: 0, clash: false },
    { x: 202, name: '米国', cidr: auto ? '10.128.0.0/20' : '10.50.9.0/26', vm: 1, clash: auto },
  ];
  const X = (n: number) => 24 + (310 * n) / 256;
  return (
    <Fig
      title="東京と米国の VM を、社内網と重複せずにつなぐには？"
      controls={<Pick label="VPC の作り方" choices={['カスタムモード', '自動モード']} state={mode} />}
      note={
        auto
          ? '自動モードでは全リージョンへ `10.128.0.0/9` からサブネットが自動割り当てされます。社内網の `10.128.0.0/16` はその範囲に含まれており、米国サブネット（`10.128.0.0/20`）と IP 帯が衝突します。両側に同じ IP が存在すると、宛先を一意に決められません。'
          : 'VPC はグローバルに 1 つ、サブネットはリージョン単位、VM はゾーン単位のリソースです。同一 VPC 内ならサブネットルートが自動作成されるため、東京と米国も VPN なしで直接通信できます（宛先 VM のファイアウォール許可は別途必要です）。カスタムモードで IP 帯を計画すれば、将来の社内網接続とも衝突しません。'
      }
    >
      <Map
        h={484}
        desc={
          auto
            ? '自動モードでは東京に 10.146.0.0/20、米国に 10.128.0.0/20 が配られ、米国の範囲がオンプレミスの 10.128.0.0/16 と重なる。'
            : 'カスタムモードでは東京に 10.50.1.0/26、米国に 10.50.9.0/26 を割り当て、オンプレミスの 10.128.0.0/16 と重ならない。東京と米国の VM は VPC 内の道で直接つながる。'
        }
      >
        <VpcArea x={8} y={8} w={342} h={262} label="VPC（グローバル）" />
        {regions.map((r) => (
          <g key={r.name}>
            <Panel x={r.x} y={42} w={138} h={192} tone="pale" fill="#f7fbf8" />
            <T x={r.x + 69} y={62} s={14} b a="middle">
              {r.name}リージョン
            </T>
            <T x={r.x + 69} y={81} s={12.5} tone="muted" a="middle">
              ゾーン
            </T>
            {['a', 'b', 'c'].map((z, i) => (
              <g key={z}>
                <T x={r.x + 23 + 46 * i} y={98} s={12.5} tone="muted" a="middle">
                  {z}
                </T>
              </g>
            ))}
          </g>
        ))}
        <Roads roads={[{ d: 'M148 166H210', w: 22 }]} />
        {regions.map((r) => (
          <g key={r.name}>
            <rect
              x={r.x + 6}
              y={104}
              width={126}
              height={112}
              rx="8"
              fill={r.clash ? '#fbeae5' : '#fff'}
              stroke={r.clash ? BAD : GREEN}
              strokeWidth="1.8"
            />
            <path
              d={`M${r.x + 46} 106V186M${r.x + 92} 106V186`}
              stroke={PALE}
              strokeWidth="1.3"
              strokeDasharray="3 4"
            />
            <Pic name="vm" x={r.x + (r.vm ? 46 : 5)} y={122} w={46} />
            <T x={r.x + 69} y={188} s={12.5} tone="muted" a="middle">
              サブネット
            </T>
            <T x={r.x + 69} y={205} s={12.5} m b a="middle" tone={r.clash ? 'bad' : 'ink'}>
              {r.cidr}
            </T>
          </g>
        ))}
        <Flow d="M176 166H194" w={3.6} />
        <Flow d="M182 166H164" w={3.6} />
        <T x={179} y={256} s={13.5} b tone="green" a="middle">
          ✓ VPN なしで直接
        </T>

        <path d="M179 270V312" stroke={auto ? BAD : GREEN} strokeWidth="3" strokeDasharray="6 5" />
        {auto ? <Stop x={179} y={292} /> : <Pass x={179} y={292} />}
        <T x={200} y={297} s={12.5} tone={auto ? 'bad' : 'muted'} b={auto}>
          {auto ? '接続予定（重複）' : '接続予定（重複なし）'}
        </T>
        <Panel x={38} y={312} w={282} h={62} tone={auto ? 'bad' : 'ink'} />
        <Pic name="datacenter" x={44} y={314} w={70} />
        <T x={122} y={338} s={14.5} b>
          オンプレミスの社内網
        </T>
        <T x={122} y={359} s={13} m tone={auto ? 'bad' : 'ink'} b>
          10.128.0.0/16
        </T>

        <T x={24} y={402} s={13} b>
          VPC 範囲：
          <tspan className="w5-mono" fontWeight="700" fill={auto ? 'var(--bad)' : 'var(--green)'}>
            {auto ? '10.128.0.0/9' : '10.50.0.0/16'}
          </tspan>
        </T>
        <rect x="24" y="409" width="310" height="14" rx="3" fill="#fff" stroke={PALE} />
        <rect x={X(auto ? 128 : 50)} y="409" width={auto ? 155 : 4} height="14" fill={auto ? '#79cb98' : GREEN} />
        <rect x="24" y="428" width="310" height="14" rx="3" fill="#fff" stroke={PALE} />
        <rect x={X(128)} y="428" width="4" height="14" fill={INK} />
        {auto && <rect x={X(128) - 4} y="405" width="12" height="41" rx="3" fill="none" stroke={BAD} strokeWidth="2.4" />}
        <T x={24} y={462} s={12.5} m tone="muted">
          10.0
        </T>
        <T x={X(128) + 2} y={462} s={12.5} b a="middle" tone={auto ? 'bad' : 'ink'}>
          {auto ? '✕ 社内網と重なる' : '社内網'}
        </T>
        <T x={334} y={462} s={12.5} m tone="muted" a="end">
          10.255
        </T>
      </Map>
    </Fig>
  );
}

const pct = (n: number, all = 256) => (n / all) * 100 + '%';
function BitsRow({ host, name, prefix }: { host: number; name: string; prefix: number }) {
  const bits = host.toString(2).padStart(8, '0').split('');
  const fixed = prefix - 24;
  return (
    <div className="w5-bits" role="img" aria-label={`${name} 10.50.1.${host}。最後の数は 2 進数で ${bits.join('')}。先頭 ${prefix} ビットが固定`}>
      <span className="w5-bits-name">
        <b>{name}</b>
        <code>10.50.1.{host}</code>
      </span>
      <span className="w5-bits-row" aria-hidden="true">
        {['10', '50', '1'].map((o) => (
          <i key={o} className="octet">
            {o}
          </i>
        ))}
        {bits.map((b, i) => (
          <i key={i} className={i < fixed ? 'fixed' : 'free'}>
            {b}
          </i>
        ))}
      </span>
    </div>
  );
}
function CidrSplitFig() {
  const sel = useState(0);
  const prefix = 24 + sel[0];
  const size = 2 ** (32 - prefix);
  const same = Math.floor(10 / size) === Math.floor(70 / size);
  return (
    <Fig
      wide
      title="10.50.1. までが同じなら、必ず同じサブネット？"
      controls={<Pick label="固定する長さ" choices={['/24', '/25', '/26']} state={sel} />}
      note={
        same
          ? prefix === 24
            ? '`/24` は先頭 24 ビット、つまり `10.50.1.` までを固定します。ドット区切りと境界が一致するのは `/8`・`/16`・`/24` のときだけで、残り 8 ビットで 256 個の IP を割り当てます。'
            : '`/25` は第 4 オクテットの先頭 1 ビットまで固定します。区画は `.0〜.127` と `.128〜.255` の 2 つ（各 128 個）に分かれ、`.10` と `.70` は先頭ビットが同じ `0` なので、まだ同じサブネットです。'
          : '`/26` は第 4 オクテットの先頭 2 ビットまで固定します。`.10` は `00`、`.70` は `01` で始まるため、`10.50.1.` まで同じでも別サブネットになります。`10.50.1.10` は 1 台の IP アドレス、`10.50.1.0/26` は `.0〜.63` の 64 個の範囲です。'
      }
    >
      <div className="w5-cidr">
        <div className="w5-bits-pair">
          <BitsRow host={10} name="検索 VM" prefix={prefix} />
          <BitsRow host={70} name="別の VM" prefix={prefix} />
          <p className="w5-key">
            <span>
              <i className="fixed" /> 固定 {prefix} ビット
            </span>
            <span>
              <i className="free" /> 可変 {32 - prefix} ビット ＝ {size} 個
            </span>
          </p>
          <p className="w5-result">
            {same ? '＝ 同じ区画' : '≠ 別の区画'}
          </p>
        </div>
        <div className="w5-line">
          <div className="w5-pins" aria-hidden="true">
            {[10, 70].map((n) => (
              <span key={n} style={{ left: pct(n) }}>
                .{n}
              </span>
            ))}
          </div>
          {[24, 25, 26].map((p) => {
            const w = 2 ** (32 - p);
            return (
              <div key={p} className={'w5-line-row' + (p === prefix ? ' on' : '')}>
                <b>/{p}</b>
                <div>
                  {Array.from({ length: 256 / w }, (_, i) => {
                    const hit = p === prefix && [10, 70].some((n) => Math.floor(n / w) === i);
                    return (
                      <span key={i} className={hit ? 'hit' : undefined}>
                        .{i * w}〜.{(i + 1) * w - 1}
                      </span>
                    );
                  })}
                  {[10, 70].map((n) => (
                    <i key={n} style={{ left: pct(n) }} aria-hidden="true" />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Fig>
  );
}

function ExpandFig() {
  const sel = useState(0);
  const small = sel[0] === 1;
  const v = small
    ? {
        segs: [
          { name: '10.10.1.128/26', state: '使用中', kind: 'used' },
          { name: '10.10.1.192/26', state: '広げたい', kind: 'mine' },
          { name: '10.10.2.0/26', state: '空き', kind: 'free' },
        ],
        after: '10.10.1.128/25',
        cells: ['.192', '.193', '.194〜.253', '.254', '.255'],
        usable: 60,
      }
    : {
        segs: [
          { name: '10.10.0.0/24', state: '広げたい', kind: 'mine' },
          { name: '10.10.1.0/24', state: '空き', kind: 'free' },
          { name: '10.10.2.0/24', state: '空き', kind: 'free' },
        ],
        after: '10.10.0.0/23',
        cells: ['.0', '.1', '.2〜.253', '.254', '.255'],
        usable: 252,
      };
  const roles = [['ネット', 'ワーク'], ['ゲート', 'ウェイ'], [`使える ${v.usable} 個`], ['Google ', '予約'], ['ブロード', 'キャスト']];
  return (
    <Fig
      wide
      title="サブネットを 1 段階広げると、どの範囲になる？"
      controls={
        <Pick
          label="広げる対象"
          choices={['10.10.0.0/24 を /23 へ', '10.10.1.192/26 を /25 へ']}
          state={sel}
        />
      }
      note={
        small
          ? '`/25` の境界は `.0` か `.128` 始まりに限られます。`.192` を含む `/25` は左側の `10.10.1.128/25` になるため、右側が空いていても使用中の左隣と重複して拡張できません。空き領域に広いサブネットを新設して移行します。'
          : '`/23` は 512 個単位の境界で、第 3 オクテットが偶数の位置から始まります。`10.10.0.0/24` は偶数側なので空いている右隣を取り込んで無停止で拡張できます（ただし一度広げた範囲の縮小はできません）。'
      }
    >
      <div className="w5-expand">
        <p className="w5-rowname">いまの並び</p>
        <div className="w5-segs">
          {v.segs.map((s) => (
            <span key={s.name} className={s.kind}>
              <code>{s.name}</code>
              <b>{s.state}</b>
            </span>
          ))}
        </div>
        <p className="w5-rowname">広げた後の区画</p>
        <div className={'w5-after' + (small ? ' bad' : '')}>
          <span>
            <code>{v.after}</code>
            <Verdict ok={!small}>{small ? '使用中と重なる' : '空きだけを取り込む'}</Verdict>
          </span>
        </div>
        <p className="w5-rowname">
          <code>{small ? '10.10.1.192/26' : '10.10.0.0/24'}</code> の中身
        </p>
        <ol className="w5-reserve">
          {v.cells.map((c, i) => (
            <li key={c} className={i === 2 ? 'use' : undefined}>
              <code>{c}</code>
              <span>
                {roles[i][0]}
                <wbr />
                {roles[i][1]}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Fig>
  );
}

export function VpcSubnetCidrViz() {
  return (
    <div className="w5">
      <Lead>
        {
          'Part 0 の検索 VM が置かれていた「社内ネットワーク」が **VPC** です。その中の IP アドレスは、リージョンごとに切った **サブネット** から割り当てられます。VPC 自体はグローバルリソースなので、東京と米国を 1 つの VPC に収められます。\nIP 帯を決めるときに避けたいのは、後から接続する相手とのアドレス衝突です。オンプレミスの社内網が `10.128.0.0/16` を使っている前提で見比べます。'
        }
      </Lead>
      <VpcScopeFig />
      <Lead>
        {
          'CIDR 表記の `/N` は、「32 ビットのうち先頭 N ビットを固定する」という意味です。IPv4 の 4 つの数値（オクテット）は各 8 ビットなので、`/24` ならちょうど 3 つ目のドットで切れますが、`/25` や `/26` では第 4 オクテットの途中で切れます。'
        }
      </Lead>
      <CidrSplitFig />
      <Lead>
        {
          'この 2 進数の境界は、あとからサブネットを拡張するときの条件にそのまま影響します。また、どのサイズでも **先頭 2 個と末尾 2 個の計 4 個** は Google Cloud が予約するため、VM には割り当てられません。'
        }
      </Lead>
      <ExpandFig />
    </div>
  );
}

/* ============================================================================
 * Part 2  ルートの選択、VM の縁の門、IAP の 4 つの関門
 * ========================================================================== */
function RouteFig() {
  const sel = useState(0);
  const narrow = sel[0] === 0;
  const dest = narrow ? '192.168.10.25' : '192.168.20.25';
  const win = narrow ? 1 : 0;
  const routes = [
    { to: 'A', net: '192.168.0.0', len: '/16', pri: 100, why: narrow ? '範囲が広い' : '番号が小さい' },
    { to: 'B', net: '192.168.10.0', len: '/24', pri: 500, why: narrow ? '一番狭い' : '範囲外' },
    { to: 'C', net: '192.168.0.0', len: '/16', pri: 200, why: narrow ? '範囲が広い' : '番号が大きい' },
  ];
  const cx = (i: number) => 62 + 117 * i;
  const branch = (i: number) => (i === 1 ? 'M179 106V376' : `M179 144H${cx(i)}V376`);
  return (
    <Fig
      title="宛先が複数のルートに一致するとき、どの経路が選ばれる？"
      controls={<Pick label="宛先" choices={['192.168.10.25', '192.168.20.25']} state={sel} />}
      note={
        narrow
          ? '3 本とも宛先を含みますが、同種のカスタムルートではまず範囲が最も狭い `/24` が選ばれます（最長プレフィックス一致）。優先度 `500` は 3 本の中で最も低いものの、プレフィックス長の時点で B に決まるため優先度は比べません（なお、既存サブネット宛てはサブネットルートが最優先です）。'
          : '`192.168.20.25` は `/24` の範囲外なので、`/16` の 2 本が残ります。プレフィックス長が同じときに初めて優先度を比べ、番号の小さい `100`（経路 A）を選びます。'
      }
    >
      <Map
        h={470}
        desc={`宛先 ${dest} の封筒が分岐に着く。ルート A は 192.168.0.0/16 優先度 100、B は 192.168.10.0/24 優先度 500、C は 192.168.0.0/16 優先度 200。選ばれるのは ${routes[win].to}。`}
      >
        <Roads
          roads={[0, 1, 2].map((i) => ({ d: branch(i), w: 24, off: i !== win }))}
        />
        <Flow d={win === 1 ? 'M179 112V366' : `M179 112V144H${cx(win)}V366`} />
        <Pic name="vm" x={134} y={0} w={90} />
        <Letter x={179} y={96} />
        <T x={204} y={92} s={12.5} tone="muted">
          宛先
        </T>
        <T x={204} y={109} s={13} m b>
          {dest}
        </T>
        {routes.map((r, i) => {
          const on = i === win;
          const out = r.why === '範囲外';
          return (
            <g key={r.to}>
              <Panel x={cx(i) - 54} y={184} w={108} h={104} tone={on ? 'green' : 'pale'} />
              <T x={cx(i)} y={205} s={12.5} m a="middle" tone={on ? 'ink' : 'muted'}>
                {r.net}
              </T>
              <T x={cx(i)} y={236} s={24} m b a="middle" tone={on ? 'green' : 'muted'}>
                {r.len}
              </T>
              <path d={`M${cx(i) - 42} 248h84`} stroke="#dae3dd" />
              <T x={cx(i)} y={273} s={13.5} a="middle" tone={on ? 'ink' : 'muted'}>
                優先度 {r.pri}
              </T>
              <rect x={cx(i) - 54} y={302} width="108" height="28" rx="14" fill={on ? GREEN : '#fff'} stroke={on ? GREEN : PALE} />
              <T x={cx(i)} y={321} s={13} b a="middle" tone={on ? 'white' : 'muted'}>
                {(on ? '✓ ' : out ? '✕ ' : '') + r.why}
              </T>
              <rect x={cx(i) - 44} y={376} width="88" height="36" rx="8" fill={on ? MINT : '#fff'} stroke={on ? INK : PALE} strokeWidth="1.6" />
              <T x={cx(i)} y={399} s={14.5} b a="middle" tone={on ? 'ink' : 'muted'}>
                経路 {r.to}
              </T>
            </g>
          );
        })}
        <g>
          {['範囲に入る', '狭い方', '優先度が小さい方'].map((s, i) => {
            const used = narrow ? i <= 1 : true;
            const decide = narrow ? i === 1 : i === 2;
            const w = [92, 78, 130][i];
            const x = [12, 120, 214][i];
            return (
              <g key={s}>
                <rect x={x} y="432" width={w} height="27" rx="6" fill={decide ? INK : '#fff'} stroke={used ? INK : PALE} strokeWidth="1.3" strokeDasharray={used ? undefined : '4 4'} />
                <T x={x + w / 2} y={450} s={12.5} b={decide} a="middle" tone={decide ? 'white' : used ? 'ink' : 'muted'}>
                  {s}
                </T>
                {i > 0 && (
                  <T x={x - 8} y={450} s={13} a="middle" tone="muted">
                    ›
                  </T>
                )}
              </g>
            );
          })}
        </g>
      </Map>
    </Fig>
  );
}

function RuleList({
  owner,
  rules,
  live,
}: {
  owner: string;
  live: boolean;
  rules: { pri: number; act: '許可' | '拒否'; from: string; port: string; win?: boolean; badge?: string }[];
}) {
  return (
    <table className={'w5-rules' + (live ? ' live' : '')}>
      <caption>{owner} の受信ルール（Ingress FW）</caption>
      <thead>
        <tr>
          <th scope="col">優先度</th>
          <th scope="col">判定</th>
          <th scope="col">送信元</th>
          <th scope="col">宛先ポート</th>
        </tr>
      </thead>
      <tbody>
        {rules.map((r) => (
          <tr key={r.act + r.from} className={r.win ? (r.act === '許可' ? 'win ok' : 'win no') : undefined}>
            <td>
              <code>{r.pri}</code>
            </td>
            <td>
              <b>{r.act}</b>
              {r.win && <em>{r.badge ?? '採用'}</em>}
            </td>
            <td>{r.from}</td>
            <td>{r.port}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function FirewallFig() {
  const sel = useState(0);
  const s = sel[0];
  const tie = s === 0;
  const pass = s === 1;
  const reverse = s === 2;
  return (
    <Fig
      title="許可と拒否が両方一致するとき、通信は通る？"
      controls={
        <Pick
          label="条件"
          choices={['拒否も 1000 番', '拒否を 1200 番に', '1200 番のまま、B から新規']}
          state={sel}
        />
      }
      note={
        tie
          ? 'ファイアウォールは送信元範囲の狭さではなく、優先度番号が小さいルールを先に採用します。同じ番号なら **拒否（DENY）が許可（ALLOW）より優先されます**。パケットは VM-B の NIC で静かに破棄されるため、VM-A には応答がなく `timeout` になります。'
          : pass
            ? '優先度番号の小さい許可（`1000`）が採用されて VM-B に届きます。応答パケットは VM-A の受信ルールに許可がなくても戻れます。ファイアウォールが許可済みの接続状態を記憶しているためで、これを **ステートフル** と呼びます。'
            : '同じ 2 台の間でも、VM-B から新しく始めた接続は応答パケットではありません。VM-A の NIC で新規受信として審査され、許可ルールがないため暗黙の拒否（優先度 `65535`）で遮断されます。'
      }
    >
      <Map
        h={376}
        desc={
          tie
            ? 'VM-A から VM-B の 8080 番への新しい接続が、VM-B の縁の門で止まる。'
            : pass
              ? 'VM-A から VM-B の 8080 番へ届き、返事が VM-A の門を許可ルールなしで通って戻る。'
              : 'VM-B から VM-A の 8080 番への新しい接続が、VM-A の縁の門で止まる。'
        }
      >
        <VpcArea x={8} y={8} w={342} h={360} />
        <Roads roads={[{ d: 'M179 106V270', w: 60 }]} />
        <Panel x={24} y={38} w={310} h={66} />
        <Pic name="vm" x={30} y={40} w={74} />
        <T x={112} y={64} s={16} b>
          VM-A
        </T>
        <Chip x={112} y={71} w={88} h={24} s={13}>
          10.10.1.5
        </Chip>
        <Chip x={208} y={71} w={74} h={24} s={12.5} kind="plain">
          tag: app
        </Chip>
        <Gate cx={179} y={104} open={62} state={reverse ? 'shut' : pass ? 'open' : 'idle'} />
        <Gate cx={179} y={248} open={62} state={tie ? 'shut' : pass ? 'open' : 'idle'} />
        <Panel x={24} y={272} w={310} h={86} />
        <Pic name="vm" x={28} y={276} w={62} />
        <T x={40} y={346} s={16} b>
          VM-B
        </T>
        <Chip x={236} y={286} w={88} h={24} s={13}>
          10.10.1.6
        </Chip>
        <Chip x={230} y={318} w={98} h={24} s={12.5} kind="plain">
          tag: search
        </Chip>
        <rect x="132" y="298" width="94" height="52" rx="8" fill={pass ? '#edf6f0' : '#fff'} stroke={pass ? INK : PALE} strokeWidth="1.7" />
        <T x={179} y={319} s={13} a="middle" tone={pass ? 'ink' : 'muted'}>
          アプリ
        </T>
        <T x={179} y={339} s={14.5} m b a="middle" tone={pass ? 'ink' : 'muted'}>
          8080
        </T>

        {tie && (
          <>
            <Flow d="M179 106V244" head={false} />
            <Letter x={179} y={176} />
            <Stop x={179} y={260} />
            <T x={218} y={172} s={13.5} b>
              新しい接続
            </T>
            <T x={218} y={191} s={13} m tone="muted">
              → 8080
            </T>
            <T x={90} y={239} s={14} b tone="bad" a="middle">
              ✕ FW で破棄
            </T>
          </>
        )}
        {pass && (
          <>
            <Flow d="M164 106V288" w={3.8} />
            <Flow d="M195 297V116" w={3.6} tone="ink" dashed />
            <T x={139} y={166} s={13.5} b a="end" tone="green">
              送信
            </T>
            <T x={139} y={185} s={13} m tone="muted" a="end">
              → 8080
            </T>
            <T x={220} y={166} s={13.5} b>
              応答
            </T>
            <T x={220} y={185} s={13} tone="muted">
              ルールなしで通る
            </T>
          </>
        )}
        {reverse && (
          <>
            <Flow d="M179 270V132" head={false} />
            <Letter x={179} y={194} />
            <Stop x={179} y={116} />
            <T x={218} y={190} s={13.5} b>
              新しい接続
            </T>
            <T x={218} y={209} s={13} m tone="muted">
              → 8080
            </T>
            <T x={90} y={146} s={14} b tone="bad" a="middle">
              ✕ FW で破棄
            </T>
          </>
        )}
      </Map>
      <div className="w5-rulesets">
        <RuleList
          owner="VM-A"
          live={reverse}
          rules={[{ pri: 65535, act: '拒否', from: 'すべて', port: 'すべて', win: reverse }]}
        />
        <RuleList
          owner="VM-B"
          live={!reverse}
          rules={[
            { pri: 1000, act: '許可', from: 'tag: app', port: '8080', win: pass },
            { pri: tie ? 1000 : 1200, act: '拒否', from: '10.10.0.0/16', port: '8080', win: tie, badge: '同順位優先' },
            { pri: 65535, act: '拒否', from: 'すべて', port: 'すべて' },
          ]}
        />
      </div>
    </Fig>
  );
}

function IdentityLabels() {
  return (
    <Fig
      wide
      title="FW ルールで VM を指定する目印は、どちらが書き換えにくい？"
      note="どちらも送信元やターゲットの VM を識別する目印ですが、ネットワークタグは VM の編集権限があれば稼働中のまま付け替えられます。本番で厳格に統制したい場合は、変更に VM 停止と `actAs` 権限が関わるサービスアカウントが安全です（1 つのルール内でタグと SA は併用できません）。"
    >
      <div className="w5-marks">
        <section>
          <svg viewBox="0 0 120 98" aria-hidden="true">
            <path d="M22 50L54 18H98a6 6 0 0 1 6 6V76a6 6 0 0 1-6 6H54Z" fill="#fff" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M22 50L54 18V82Z" fill={MINT} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="42" cy="50" r="5" fill="#fff" stroke={INK} strokeWidth="2.4" />
            <path d="M64 42h30M64 58h20" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          </svg>
          <h3>ネットワークタグ</h3>
          <code>app</code>
          <dl>
            <div>
              <dt>変更に必要な権限</dt>
              <dd>VM の編集</dd>
            </div>
            <div>
              <dt>変更時の VM 停止</dt>
              <dd>不要</dd>
            </div>
          </dl>
        </section>
        <section>
          <Art name="badge" />
          <h3>サービスアカウント</h3>
          <code>sa-app</code>
          <dl>
            <div>
              <dt>変更に必要な権限</dt>
              <dd>
                VM の編集＋<code>actAs</code>
              </dd>
            </div>
            <div>
              <dt>変更時の VM 停止</dt>
              <dd>必要</dd>
            </div>
          </dl>
        </section>
      </div>
    </Fig>
  );
}

function IapFig() {
  const sel = useState(0);
  const cut = sel[0]; // 0: 揃う 1: IAM 2: FW 3: sshd 4: OS Login
  const reached = (n: number) => cut === 0 || cut > n;
  const state = (n: number): 'ok' | 'no' | 'none' => (cut === n ? 'no' : reached(n) ? 'ok' : 'none');
  const tone = (n: number): Tone => ({ ok: 'green', no: 'bad', none: 'muted' })[state(n)] as Tone;
  const mark = (n: number) => ({ ok: '✓ ', no: '✕ ', none: '' })[state(n)];
  const reply = [
    ['✓ ログインできる', 'プロンプトが出る'],
    ['✕ IAP に断られる', '4033'],
    ['✕ VM につながらない', '4003'],
    ['✕ VM につながらない', '4003'],
    ['✕ ログインを断られる', 'Permission denied'],
  ][cut];
  const notes = [
    'パブリック IP も踏み台 VM も置かずに SSH できます。4 条件はそれぞれ役割が異なり、1 つを強めても他の代わりにはなりません。VM にサービスアカウントが付いている場合は、操作者にその SA への `actAs` 権限も必要です。',
    '最初の審査は **IAM** です。`roles/iap.tunnelResourceAccessor` がないと、VPC へ入る前に IAP で拒否（`4033`）されます。ファイアウォールを開けても通りません。',
    'VM の NIC から見た送信元は手元の PC ではなく、IAP の範囲 `35.235.240.0/20` です。ここから `tcp:22` を許可する Ingress ルールが必須で、IAM 権限があってもファイアウォールは迂回できません。',
    'ファイアウォールは通過していますが、VM 内の `22` 番ポートで `sshd` が待ち受けていません。IAP からは FW 遮断時と同じエラーコード `4003` が返るため、FW と合わせて VM 側の待ち受けも切り分けます。',
    '`sshd` までは到達し、最後の OS ログイン認証で止まっています。OS Login 構成なら `roles/compute.osLogin` などのロールと `enable-oslogin=TRUE` を確認します。',
  ];
  return (
    <Fig
      title="外部 IP のない VM へ、手元の PC からどう入る？"
      controls={
        <Pick
          label="欠けているもの"
          choices={['なし', 'IAM のロール', 'FW の許可', 'sshd の起動', 'OS Login のロール']}
          state={sel}
        />
      }
      note={notes[cut]}
    >
      <Map
        h={516}
        desc={`運用者の PC から IAP を通り、VM の縁の門、22 番の sshd、OS Login の順に進む。手元に返る反応は「${reply[0]} ${reply[1]}」。`}
      >
        <VpcArea x={8} y={150} w={342} h={272} />
        <Roads roads={[{ d: 'M268 96V232', off: cut === 1 }]} />
        <Pic name="laptop" x={4} y={14} w={118} />
        <T x={62} y={124} s={14.5} b a="middle">
          運用者の PC
        </T>
        <Flow d={cut === 1 ? 'M112 66H196' : 'M112 66H212'} tone="ink" head={cut !== 1} />
        <Pic name="guardrail" x={214} y={12} w={108} />
        <T x={316} y={34} s={15} b>
          IAP
        </T>
        <T x={160} y={34} s={13} b a="middle" tone={tone(1)}>
          {mark(1)}1 IAM
        </T>
        {cut === 1 && <Stop x={210} y={66} />}

        <T x={246} y={188} s={12.5} m tone="muted" a="end">
          35.235.240.0/20
        </T>
        <T x={246} y={172} s={12.5} tone="muted" a="end">
          送信元
        </T>
        <T x={196} y={226} s={13} b a="end" tone={tone(2)}>
          {mark(2)}2 FW の許可（tcp:22）
        </T>
        <Gate cx={268} y={232} state={state(2) === 'ok' ? 'open' : state(2) === 'no' ? 'shut' : 'idle'} />
        <Panel x={22} y={256} w={314} h={152} />
        <Pic name="vm" x={26} y={260} w={64} />
        <T x={94} y={282} s={15} b>
          検索 VM
        </T>
        <T x={94} y={300} s={12.5} tone="muted">
          外部 IP なし
        </T>

        <Panel x={36} y={318} w={190} h={78} tone={state(3) === 'no' ? 'bad' : state(3) === 'none' ? 'pale' : 'ink'} dashed={state(3) === 'no'} fill={state(3) === 'ok' ? '#edf6f0' : '#fff'} />
        <Chip x={46} y={326} w={36} h={25} s={14} kind={state(3) === 'ok' ? 'port' : 'plain'}>
          22
        </Chip>
        <T x={92} y={344} s={13.5} b tone={tone(3)}>
          {mark(3)}3 sshd が待つ
        </T>
        <T x={92} y={378} s={13.5} b tone={tone(4)}>
          {mark(4)}4 本人確認
        </T>
        <Pic name="key" x={40} y={354} w={46} />

        {cut !== 1 && (
          <Flow
            d={cut === 2 ? 'M268 94V230' : cut === 3 ? 'M268 94V344H238' : 'M268 94V344H240'}
            head={cut !== 2 && cut !== 3}
          />
        )}
        {cut === 2 && <Stop x={268} y={244} />}
        {cut === 3 && <Stop x={226} y={344} />}
        {cut === 4 && <Stop x={206} y={373} />}

        <T x={14} y={450} s={13} tone="muted">
          手元に返る反応
        </T>
        <Panel x={12} y={458} w={334} h={46} tone={cut === 0 ? 'green' : 'bad'} />
        <T x={26} y={487} s={14.5} b tone={cut === 0 ? 'green' : 'bad'}>
          {reply[0]}
        </T>
        <T x={334} y={487} s={13} m={cut !== 0} tone="muted" a="end">
          {reply[1]}
        </T>
      </Map>
    </Fig>
  );
}

export function RouteFirewallStatefulViz() {
  return (
    <div className="w5">
      <Lead>
        {
          'Part 0 では、経路不足もファイアウォール遮断も同じ `timeout` でした。この単元では、経路を決める **ルート** と、VM の NIC ごとに通信の可否を決める **VPC ファイアウォール** を順に確認します。2 つは優先の決め方がまったく異なります。\nまずルートです。社内網へ向かうカスタム静的ルートが 3 本あり、同じ宛先に複数一致する場面を見ます。'
        }
      </Lead>
      <RouteFig />
      <Lead>
        {
          '次は VPC ファイアウォールです。ネットワークの中央に 1 台だけ置かれるのではなく、**各 VM のネットワークインターフェース（NIC）ごと** に働きます。カスタムルールを作らなくても、受信は全拒否・送信は全許可という 2 つの暗黙ルールが最初から入っています（優先度 `65535`）。\nまた、一度許可された接続の応答パケットは逆方向ルールなしで自動的に戻る **ステートフル** な仕組みです。条件を切り替えて、同じ優先度のときの優先順位と応答・新規接続の違いを確かめます。'
        }
      </Lead>
      <FirewallFig />
      <IdentityLabels />
      <Lead>
        {
          '最後は、運用者が検索 VM へ管理ログインする **SSH** です。Part 0 の図で灰色だった `22` 番ポートに向かいます。VM に外部 IP を付けずに済むよう、Google の中継窓口である **IAP** を通ります。'
        }
      </Lead>
      <IapFig />
    </div>
  );
}

/* ============================================================================
 * Part 3  戻り先と変換表、PGA と Cloud NAT、片付けの順番
 * ========================================================================== */
function NatFig() {
  const sel = useState(0);
  const s = sel[0];
  const none = s === 0;
  const out = s === 1;
  const inbound = s === 2;
  return (
    <Fig
      title="外部 IP のない VM へ、応答はどう戻る？"
      controls={<Pick label="条件" choices={['Cloud NAT なし', 'Cloud NAT あり', 'NAT あり、外から新規']} state={sel} />}
      note={
        none
          ? '止まる理由は IAM 権限でも DNS でもありません。送信元 IP が社内限定のプライベート IP（`10.20.1.5`）のままでは外部から応答を返せないため、外部 IP も NAT もない VM のパケットはインターネットへ出られません。'
          : out
            ? '**Cloud NAT** は送信元を外部 IP（`34.84.10.20`）へ書き換え、どの VM のどのポートかを変換表に記録します。2 台の VM が同じ送信元ポート `51234` を使っても、外側に別ポート（`40001`・`40002`）を割り振るため応答を迷わず戻せます。'
            : '外部から新規に届くリクエスト（**Webhook** など）は、NAT の変換表に対応する行がありません。どの VM に渡すべきか決まらないため破棄されます。外部からの新規受信には、ロードバランサーなどの受信入口が別途必要です。'
      }
    >
      <Map
        h={546}
        desc={
          none
            ? 'VM の封筒は差出人が 10.20.1.5 のままで、VPC の境界で止まる。'
            : out
              ? '2 台の VM の差出人が 34.84.10.20 の 40001 番と 40002 番に書き換わり、返事は変換表を逆にたどって戻る。'
              : '外部サービスから 34.84.10.20 の 443 番へ届いた新しい依頼は、変換表に行がなく止まる。'
        }
      >
        <VpcArea x={8} y={8} w={342} h={322} />
        <Roads
          roads={[
            { d: 'M94 124V206', off: inbound },
            { d: 'M264 124V206', off: inbound || none },
            { d: 'M179 318V448', off: none },
          ]}
        />
        {[
          { x: 24, n: 'VM-1', ip: '10.20.1.5' },
          { x: 194, n: 'VM-2', ip: '10.20.1.6' },
        ].map((v) => (
          <g key={v.n}>
            <Panel x={v.x} y={40} w={140} h={88} />
            <Pic name="vm" x={v.x + 4} y={42} w={60} />
            <T x={v.x + 68} y={66} s={14.5} b>
              {v.n}
            </T>
            <T x={v.x + 68} y={84} s={12.5} tone="muted">
              外部 IP なし
            </T>
            <Chip x={v.x + 7} y={96} w={126} h={24} s={12.5}>
              {v.ip}:51234
            </Chip>
          </g>
        ))}

        {none ? (
          <>
            <Panel x={24} y={206} w={310} h={112} tone="pale" dashed fill="#edf6f0" />
            <T x={248} y={258} s={13.5} tone="muted" a="middle">
              変換表なし
            </T>
            <Flow d="M94 130V262H179V314" head={false} />
            <Letter x={132} y={262} />
            <Stop x={179} y={330} />
            <T x={206} y={356} s={14} b tone="bad">
              ✕ 外へ出られない
            </T>
            <T x={16} y={398} s={13} tone="muted">
              送信元
            </T>
            <Chip x={64} y={381} w={90} h={24} s={13} kind="bad">
              10.20.1.5
            </Chip>
            <T x={206} y={386} s={13.5} b>
              プライベート IP
            </T>
            <T x={206} y={405} s={13} tone="muted">
              戻り先なし
            </T>
          </>
        ) : (
          <>
            <Panel x={18} y={206} w={322} h={112} />
            <T x={30} y={226} s={13.5} b>
              Cloud NAT の変換表
            </T>
            {[
              ['10.20.1.5:51234', '40001'],
              ['10.20.1.6:51234', '40002'],
            ].map(([a, p], i) => (
              <g key={p}>
                <T x={30} y={252 + i * 25} s={12.5} m tone={inbound ? 'muted' : 'ink'}>
                  {a}
                </T>
                <T x={168} y={252 + i * 25} s={14} b a="middle" tone={inbound ? 'muted' : 'green'}>
                  ⇄
                </T>
                <T x={196} y={252 + i * 25} s={12.5} m tone={inbound ? 'muted' : 'ink'}>
                  34.84.10.20:
                  <tspan fontWeight="700">{p}</tspan>
                </T>
              </g>
            ))}
            {inbound && (
              <>
                <T x={30} y={304} s={13} b tone="bad">
                  ✕ 該当する行なし
                </T>
                <T x={196} y={304} s={12.5} m b tone="bad">
                  34.84.10.20:443
                </T>
              </>
            )}
          </>
        )}
        {out && (
          <>
            <Flow d="M88 130V198" w={3.6} />
            <Flow d="M101 206V138" w={3.2} tone="ink" dashed />
            <Flow d="M258 130V198" w={3.6} />
            <Flow d="M271 206V138" w={3.2} tone="ink" dashed />
            <Flow d="M173 322V436" w={3.6} />
            <Flow d="M186 446V330" w={3.2} tone="ink" dashed />
            <T x={156} y={362} s={13} tone="muted" a="end">
              送信元
            </T>
            <T x={156} y={380} s={13} m b a="end">
              34.84.10.20
            </T>
            <T x={206} y={362} s={13} tone="muted">
              応答の宛先
            </T>
            <T x={206} y={380} s={13} m b>
              34.84.10.20
            </T>
            <T x={156} y={408} s={13} b tone="green" a="end">
              送信
            </T>
            <T x={206} y={408} s={13} b>
              応答
            </T>
          </>
        )}
        {inbound && (
          <>
            <Flow d="M179 446V350" tone="ink" head={false} />
            <Letter x={179} y={398} />
            <Stop x={179} y={330} />
            <T x={206} y={394} s={13} tone="muted">
              新規接続の宛先
            </T>
            <T x={206} y={412} s={13} m b>
              34.84.10.20:443
            </T>
          </>
        )}
        <Panel x={64} y={448} w={230} h={82} tone={none ? 'pale' : 'ink'} />
        <Pic name="datacenter" x={72} y={452} w={84} />
        <T x={164} y={484} s={15} b tone={none ? 'muted' : 'ink'}>
          外部サービス
        </T>
        <T x={164} y={505} s={13} b={!none} tone={none ? 'muted' : out ? 'green' : 'ink'}>
          {none ? '未到達' : out ? '✓ 届く' : '送る側'}
        </T>
      </Map>
    </Fig>
  );
}

function PgaNatFig() {
  const pga = useState(0);
  const nat = useState(0);
  const pgaOn = pga[0] === 1;
  const natOn = nat[0] === 1;
  const live = pgaOn || natOn;
  const note = natOn
    ? pgaOn
      ? 'Cloud Storage へは PGA 経由、外部サービスへは Cloud NAT 経由で届きます。なお Cloud Router は NAT 設定を配布するコントロールプレーンであり、パケット自体は通過しません。サブネットの PGA 設定も ON なので、後から NAT を削除しても Cloud Storage 通信は維持されます。'
      : 'サブネットの PGA 設定は OFF のままでも、Public Cloud NAT が稼働している間は実効上 PGA が自動で有効になります。Cloud Storage 宛ては NAT で変換されず Google 内部網を通りますが、NAT を削除すると自動有効分も一緒に消えます（Cloud Router は設定配布のみで、パケット自体は通りません）。'
    : pgaOn
      ? '宛先が Cloud Storage や BigQuery などの Google API だけなら、サブネットの **PGA**（Private Google Access）を ON にするだけで届きます。Cloud NAT は不要で、一般インターネットへの不要な出口を開かずに済みます。'
      : '外部 IP がなく PGA も NAT もないため、どちらの宛先にも届きません。Cloud Storage は VPC の外側にある Google API なので、IAM ロールが揃っていても通信経路が成立しません。';
  return (
    <Fig
      title="Cloud Storage と外部サービス、必要な出口は同じ？"
      controls={
        <>
          <Pick label="サブネットの PGA" choices={['OFF', 'ON']} state={pga} />
          <Pick label="Cloud NAT" choices={['なし', 'あり']} state={nat} />
        </>
      }
      note={note}
    >
      <Map
        h={508}
        desc={`PGA の設定は ${pgaOn ? 'ON' : 'OFF'}、Cloud NAT は${natOn ? 'あり' : 'なし'}。Cloud Storage には${live ? '届く' : '届かない'}。外部サービスには${natOn ? '届く' : '届かない'}。`}
      >
        <VpcArea x={8} y={8} w={342} h={318} />
        <Roads
          roads={[
            { d: 'M88 166V420', off: !live },
            { d: 'M262 166V420', off: !natOn },
          ]}
        />
        <Panel x={22} y={38} w={314} h={130} tone="green" fill="#f7fbf8" />
        <T x={34} y={58} s={13} tone="muted">
          サブネット
        </T>
        <T x={110} y={58} s={12.5} m tone="muted">
          10.20.1.0/24
        </T>
        <Pic name="vm" x={28} y={64} w={76} />
        <T x={30} y={146} s={12.5} m b>
          10.20.1.5
        </T>
        <T x={114} y={88} s={13.5}>
          PGA の設定
        </T>
        <T x={324} y={88} s={14} b a="end" tone={pgaOn ? 'green' : 'muted'}>
          {pgaOn ? 'ON' : 'OFF'}
        </T>
        <path d="M114 98H324" stroke="#dae3dd" />
        <T x={114} y={118} s={13.5}>
          実際に有効な PGA
        </T>
        <T x={324} y={118} s={14} b a="end" tone={live ? 'green' : 'muted'}>
          {live ? 'ON' : 'OFF'}
        </T>
        {natOn && !pgaOn && (
          <T x={324} y={140} s={12.5} b a="end" tone="green">
            NAT がある間だけ自動
          </T>
        )}

        <Panel x={196} y={206} w={132} h={62} tone={natOn ? 'ink' : 'pale'} dashed={!natOn} fill={natOn ? '#fff' : '#edf6f0'} />
        <T x={262} y={230} s={14} b a="middle" tone={natOn ? 'ink' : 'muted'}>
          Cloud NAT
        </T>
        <T x={262} y={251} s={12.5} m={natOn} a="middle" tone={natOn ? 'ink' : 'muted'}>
          {natOn ? '34.84.10.20' : 'なし'}
        </T>
        <g opacity={natOn ? 1 : 0.4}>
          <Pic name="router" x={116} y={226} w={58} />
          <path d="M170 246L194 238" stroke={INK} strokeWidth="2" strokeDasharray="4 4" />
        </g>
        <T x={148} y={291} s={12.5} b a="middle" tone={natOn ? 'ink' : 'muted'}>
          Cloud Router
        </T>
        <T x={148} y={308} s={12.5} tone="muted" a="middle">
          設定を配る
        </T>

        {live ? <Flow d="M88 172V408" /> : <Flow d="M88 172V310" head={false} />}
        {!live && <Stop x={88} y={326} />}
        {natOn ? (
          <>
            <Flow d="M262 172V196" />
            <Flow d="M262 272V408" />
          </>
        ) : (
          <>
            <Flow d="M262 172V190" head={false} />
            <Stop x={262} y={206} />
          </>
        )}
        {live && (
          <>
            <T x={110} y={360} s={13} tone="muted">
              Google の中
            </T>
            <T x={110} y={378} s={13} b tone="green">
              変換しない
            </T>
          </>
        )}
        {natOn && (
          <T x={282} y={378} s={13} b tone="green">
            変換後
          </T>
        )}

        {[
          { x: 16, art: 'bucket' as ArtName, n: 'Cloud', n2: 'Storage', ok: live },
          { x: 188, art: 'datacenter' as ArtName, n: '外部', n2: 'サービス', ok: natOn },
        ].map((d) => (
          <g key={d.n}>
            <Panel x={d.x} y={420} w={154} h={76} tone={d.ok ? 'green' : 'bad'} />
            <Pic name={d.art} x={d.x + 2} y={430} w={68} />
            <T x={d.x + 72} y={444} s={14} b>
              {d.n}
            </T>
            <T x={d.x + 72} y={462} s={14} b>
              {d.n2}
            </T>
            <T x={d.x + 72} y={484} s={13.5} b tone={d.ok ? 'green' : 'bad'}>
              {d.ok ? '✓ 届く' : '✕ 届かない'}
            </T>
          </g>
        ))}
      </Map>
    </Fig>
  );
}

function CleanupFig() {
  const sel = useState(0);
  const good = sel[0] === 0;
  const rows = good
    ? [
        { op: 'いま', gcs: true, ext: true, ip: '使用中', cost: true },
        { op: 'PGA を ON', gcs: true, ext: true, ip: '使用中', cost: true },
        { op: 'NAT を削除', gcs: true, ext: false, ip: '未使用', cost: true },
        { op: '静的 IP を解放', gcs: true, ext: false, ip: 'なし', cost: false },
      ]
    : [
        { op: 'いま', gcs: true, ext: true, ip: '使用中', cost: true },
        { op: 'NAT を削除', gcs: false, ext: false, ip: '未使用', cost: true },
        { op: 'PGA を ON', gcs: true, ext: false, ip: '未使用', cost: true },
        { op: '静的 IP を解放', gcs: true, ext: false, ip: 'なし', cost: false },
      ];
  return (
    <Fig
      wide
      title="NAT を削除しても、Cloud Storage を止めない手順は？"
      controls={<Pick label="最初にすること" choices={['PGA を ON', 'NAT を削除']} state={sel} />}
      note={
        good
          ? '先にサブネットの PGA 設定を明示的に ON にしておけば、NAT を削除して自動 PGA が消えても Cloud Storage は止まりません。また、手動予約した静的外部 IP は NAT 削除後も未使用のまま残り課金が続くため、最後に必ず解放します。'
          : '先に NAT を削除すると自動有効だった PGA も切れ、PGA を明示的に ON にするまで Cloud Storage が止まります。また、手動予約した静的外部 IP は解放するまで課金が続きます。'
      }
    >
      <table className="w5-clean">
        <caption>前提：PGA OFF ／ NAT 静的 IP（手動予約）</caption>
        <thead>
          <tr>
            <th scope="col">操作</th>
            <th scope="col">Cloud Storage</th>
            <th scope="col">外部サービス</th>
            <th scope="col">静的 IP</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.op}>
              <th scope="row">
                {i > 0 && <i>{i}</i>}
                {r.op}
              </th>
              <td className={r.gcs ? undefined : 'hot'}>
                <Verdict ok={r.gcs}>{r.gcs ? '届く' : '止まる'}</Verdict>
              </td>
              <td>
                <Verdict ok={r.ext ? true : null}>{r.ext ? '届く' : '届かない'}</Verdict>
              </td>
              <td>
                <span>{r.ip}</span>
                <small className={r.cost ? 'cost' : undefined}>{r.cost ? '課金あり' : '課金なし'}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Fig>
  );
}

export function PgaCloudNatViz() {
  return (
    <div className="w5">
      <Lead>
        {
          'Part 2 の VM には外部 IP がありません。それでも全宛先向けのデフォルトルート `0.0.0.0/0` は最初から存在し、送信ファイアウォールも許可されています。経路も許可もあるのに外部サービスへ届かないのは、**応答を戻せる外部 IP** がないからです。パケットの送信元 IP に注目して見比べます。'
        }
      </Lead>
      <NatFig />
      <Lead>
        {
          '宛先が Google API だけなら、サブネット単位の設定である **PGA**（Private Google Access）で Google 内部網のまま届きます。なお、Public Cloud NAT が稼働している間は実効上 PGA が自動で有効になり、Cloud Router は NAT 設定を配布するだけでパケット自体は通過しません。PGA と Cloud NAT の組み合わせを切り替えて、届く先の変化を確かめます。'
        }
      </Lead>
      <PgaNatFig />
      <CleanupFig />
    </div>
  );
}

/* ============================================================================
 * Part 4  Cloud Run の受信と送信、リビジョン、IP の必要数
 * ========================================================================== */
function InboundFig() {
  const from = useState(0);
  const ing = useState(0);
  const role = useState(0);
  const vpc = from[0] === 1;
  const internal = ing[0] === 1;
  const invoker = role[0] === 0;
  const ingOk = !internal || vpc;
  const ok = ingOk && invoker;
  const code = !ingOk ? '404' : !invoker ? '403' : '200';
  const cx = vpc ? 264 : 82;
  return (
    <Fig
      title="Cloud Run への依頼は、どこで審査される？"
      controls={
        <>
          <Pick label="呼び出し元" choices={['外部の利用者', '同プロジェクト VPC の VM']} state={from} />
          <Pick label="ingress の設定" choices={['all', 'internal']} state={ing} />
          <Pick label="Invoker のロール" choices={['あり', 'なし']} state={role} />
        </>
      }
      note={
        !ingOk
          ? '`internal` は同一プロジェクトの VPC など内部経路からのリクエストだけを許可します。外部からの呼び出しは IAM 判定より前に入口で拒否（`404` 等）され、コンテナが起動しないため `stdout` には 1 件も残りません。'
          : !invoker
            ? '**Ingress** は「どの経路から来たか」、**IAM** は「誰が呼んだか」を審査します。経路が許可されても `roles/run.invoker` がなければ `403` で止まります。'
            : vpc
              ? '同一 VPC の VM から呼ぶときも、VPC 内部から直接コンテナへ届くのではなく入口の Google Frontend を経由します。外部 IP のない VM からは、サブネットの PGA が有効になっている必要があります（Part 3）。'
              : 'Cloud Run の受信は入口の 2 段階（Ingress と IAM）で決まります。VPC ファイアウォールは VM の NIC で評価される仕組みであり、Cloud Run の受信には適用されません。'
      }
    >
      <Map
        h={512}
        desc={`${vpc ? '同じ VPC の VM' : '外部の利用者'}からの依頼。ingress は ${internal ? 'internal' : 'all'}、Invoker は${invoker ? 'あり' : 'なし'}。応答は ${code}、アプリの stdout は${ok ? '記録あり' : '0 件'}。`}
      >
        <VpcArea x={186} y={8} w={164} h={132} />
        <Roads
          roads={[
            { d: `M${vpc ? 82 : 264} 116V166H179`, w: 22, off: true },
            { d: `M${cx} 116V166H179V214`, w: 22 },
            { d: 'M179 316V374', w: 22, off: !ok },
          ]}
        />
        <Pic name="portal" x={20} y={24} w={124} />
        <T x={82} y={22} s={14.5} b a="middle" tone={vpc ? 'muted' : 'ink'}>
          外部の利用者
        </T>
        <Pic name="vm" x={214} y={32} w={100} />
        <T x={340} y={31} s={12} b a="end" tone={vpc ? 'ink' : 'muted'}>
          同プロジェクト VM
        </T>
        <T x={338} y={128} s={12.5} tone="muted" a="end">
          PGA ON
        </T>
        <Flow d={`M${cx} 118V166H179V206`} tone="ink" />

        <Panel x={20} y={214} w={318} h={102} />
        <T x={34} y={236} s={14.5} b>
          入口
        </T>
        <T x={72} y={236} s={13} tone="muted">
          Google Frontend
        </T>
        <g>
          <Panel x={34} y={248} w={134} h={56} tone={ingOk ? 'green' : 'bad'} fill={ingOk ? '#edf6f0' : '#fbeae5'} />
          <T x={101} y={271} s={14} b a="middle" tone={ingOk ? 'green' : 'bad'}>
            {ingOk ? '✓' : '✕'} Ingress
          </T>
          <T x={101} y={291} s={12.5} m a="middle" tone="muted">
            {internal ? 'internal' : 'all'}
          </T>
          {ingOk && (
            <T x={179} y={282} s={18} b a="middle" tone="muted">
              ›
            </T>
          )}
          <Panel
            x={190}
            y={248}
            w={134}
            h={56}
            tone={!ingOk ? 'pale' : invoker ? 'green' : 'bad'}
            fill={!ingOk ? '#fff' : invoker ? '#edf6f0' : '#fbeae5'}
          />
          <T x={257} y={271} s={14} b a="middle" tone={!ingOk ? 'muted' : invoker ? 'green' : 'bad'}>
            {!ingOk ? '－' : invoker ? '✓' : '✕'} IAM
          </T>
          <T x={257} y={291} s={12.5} a="middle" tone="muted">
            {!ingOk ? '未到達' : invoker ? 'Invoker あり' : 'Invoker なし'}
          </T>
        </g>
        {ok ? <Flow d="M179 320V344" /> : <Stop x={179} y={ingOk ? 336 : 276} />}
        <Pic name="server" x={116} y={350} w={126} />
        <T x={250} y={398} s={15} b tone={ok ? 'ink' : 'muted'}>
          Cloud Run
        </T>
        <T x={250} y={418} s={12.5} tone="muted">
          VPC の外
        </T>

        <Panel x={12} y={458} w={162} h={44} tone={ok ? 'green' : 'bad'} />
        <T x={24} y={485} s={13} tone="muted">
          応答
        </T>
        <T x={162} y={487} s={17} m b a="end" tone={ok ? 'green' : 'bad'}>
          {code}
        </T>
        <Panel x={184} y={458} w={162} h={44} tone="pale" />
        <T x={196} y={485} s={12.5} m tone="muted">
          stdout
        </T>
        <T x={334} y={485} s={14} b a="end" tone={ok ? 'ink' : 'muted'}>
          {ok ? '記録あり' : '0 件'}
        </T>
      </Map>
    </Fig>
  );
}

const revName = (n: number) => 'rev-' + String(n).padStart(3, '0');
function OutboundFig() {
  const [egress, setEgress] = useState(0);
  const [rev, setRev] = useState(1);
  const nat = useState(0);
  const all = egress === 1;
  const natOn = nat[0] === 1;
  const extOk = !all || natOn;
  const change = (i: number) => {
    if (i === egress) return;
    setEgress(i);
    setRev(rev + 1);
  };
  return (
    <Fig
      title="Cloud Run から出る依頼は、どこを通って出ていく？"
      controls={
        <>
          <Pick label="vpc-egress の設定" choices={['private-ranges-only', 'all-traffic']} state={[egress, change]} />
          <Pick label="VPC の Cloud NAT" choices={['なし', 'あり']} state={nat} />
        </>
      }
      note={
        !all
          ? natOn
            ? '`private-ranges-only` では外部サービス宛てが VPC に入らないため、Cloud NAT を置いていても NAT の固定 IP は使われません。固定送信元 IP が必要なら `all-traffic` と Public Cloud NAT の両方を揃えます。'
            : 'VPC に入るのは `10.x` などのプライベート IP 宛てだけです。外部サービス宛ては VPC を通らず Google の既定経路から直接出るため、送信元 IP は固定されません。'
          : natOn
            ? '全送信が VPC に入り、外部サービスには Cloud NAT の固定 IP で届きます。NAT は VPC 側の構成なので、追加・削除しても Cloud Run のリビジョンは増えません。'
            : '外部サービス宛ても VPC に入りますが、Cloud Run が借りた IP はプライベート IP なので、Part 3 の VM と同じく NAT なしでは外へ出られません。検索 VM 宛ては引き続き届きます。Cloud Storage などの Google API 宛ても VPC 経由になるため、NAT を置かない構成では接続サブネットの PGA を ON にしておきます。'
      }
    >
      <Map
        h={582}
        desc={`vpc-egress は ${all ? 'all-traffic' : 'private-ranges-only'}、Cloud NAT は${natOn ? 'あり' : 'なし'}。検索 VM には専用サブネット 10.50.2.0/26 から届く。外部サービスには${extOk ? '届く' : '届かない'}。リビジョンは ${revName(rev)}。`}
      >
        <Panel x={96} y={8} w={254} h={92} />
        <Pic name="server" x={98} y={12} w={96} />
        <T x={200} y={34} s={15.5} b>
          Cloud Run
        </T>
        <Chip x={200} y={42} w={74} h={23} s={13} kind="port">
          {revName(rev)}
        </Chip>
        <T x={200} y={86} s={12.5} m tone="muted">
          @sha256:a1b2
        </T>

        <VpcArea x={92} y={140} w={258} h={322} />
        <Roads
          roads={[
            { d: 'M96 62H46V494', w: 22, off: all },
            { d: 'M232 100V176', w: 22 },
            { d: 'M298 214V288', w: 22 },
            { d: 'M142 214V494', w: 22, off: !all || !natOn },
          ]}
        />
        <Panel x={106} y={174} w={230} h={44} tone="green" />
        <T x={118} y={193} s={12.5} tone="muted">
          Cloud Run 専用サブネット
        </T>
        <T x={118} y={210} s={13} m b>
          10.50.2.0/26
        </T>

        <T x={276} y={256} s={13} b tone="green" a="end">
          ✓ 送信元
        </T>
        <T x={276} y={273} s={12.5} m a="end">
          10.50.2.0/26
        </T>
        <Gate cx={298} y={288} state="open" tail={4} />
        <Panel x={196} y={312} w={146} h={118} />
        <Pic name="vm" x={204} y={314} w={54} />
        <T x={204} y={369} s={13.5} b>
          検索 VM
        </T>
        <T x={204} y={385} s={12} m tone="muted">
          10.50.1.10
        </T>
        <Panel x={206} y={392} w={126} h={30} fill="#edf6f0" />
        <T x={216} y={412} s={13} m b>
          8080
        </T>
        <T x={324} y={412} s={13} b tone="green" a="end">
          ✓ 届く
        </T>

        <Flow d="M232 104V166" />
        <Flow d="M298 222V386" />

        <Panel x={102} y={388} w={82} h={56} tone={natOn ? 'ink' : 'pale'} dashed={!natOn} fill={natOn ? '#fff' : '#edf6f0'} />
        <T x={143} y={417} s={12.5} b a="middle" tone={natOn ? 'ink' : 'muted'}>
          Cloud NAT
        </T>
        <T x={143} y={434} s={12.5} a="middle" tone="muted">
          {natOn ? '固定 IP' : 'なし'}
        </T>
        {all &&
          (natOn ? (
            <>
              <Flow d="M142 222V378" />
              <Flow d="M142 446V484" />
            </>
          ) : (
            <>
              <Flow d="M142 222V372" head={false} />
              <Stop x={142} y={386} />
            </>
          ))}
        {!all && <Flow d="M94 62H46V484" />}

        <Panel x={12} y={494} w={334} h={76} tone={extOk ? 'green' : 'bad'} />
        <Pic name="datacenter" x={16} y={500} w={78} />
        <T x={104} y={526} s={15} b>
          外部サービス
        </T>
        <T x={334} y={526} s={14} b a="end" tone={extOk ? 'green' : 'bad'}>
          {extOk ? '✓ 届く' : '✕ 届かない'}
        </T>
        <T x={104} y={552} s={13} tone="muted">
          見える送信元
        </T>
        <T x={334} y={552} s={13} m={all && natOn} b={all && natOn} a="end" tone={all && natOn ? 'ink' : 'muted'}>
          {!all ? '固定されない' : natOn ? '34.84.20.30' : '－'}
        </T>
      </Map>
    </Fig>
  );
}

function RevisionFig() {
  const groups: { place: string; items: string[]; more: boolean }[] = [
    { place: 'リビジョンの設定', items: ['vpc-egress', '接続先サブネット', '環境変数'], more: true },
    { place: 'サービスの設定', items: ['ingress', 'IAM', 'トラフィック配分'], more: false },
    { place: 'VPC 側の設定', items: ['ファイアウォール', 'Cloud NAT', 'PGA'], more: false },
  ];
  return (
    <Fig
      wide
      title="ネットワークの設定を変えると、リビジョンは増える？"
      note="リビジョンが増えるのは、`vpc-egress` や接続先サブネットなどリビジョンテンプレートの設定を変えたときだけです。いずれもコンテナイメージは `@sha256:a1b2` のままで再ビルドは要りません。障害の前後でリビジョンが増えていなければ、サービス設定（Ingress・IAM）か VPC 側の変更を優先して調べます。"
    >
      <div className="w5-revs">
        {groups.map((g) => (
          <section key={g.place} className={g.more ? 'more' : undefined}>
            <h3>{g.place}</h3>
            <ul>
              {g.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
            <p>
              <code>rev-001</code>
              {g.more && (
                <>
                  <span aria-hidden="true">→</span>
                  <code className="new">rev-002</code>
                </>
              )}
            </p>
            <b>{g.more ? '増える' : '増えない'}</b>
          </section>
        ))}
      </div>
    </Fig>
  );
}

function CapacityFig() {
  const load = useState(0);
  const size = useState(0);
  const roll = load[0] === 1;
  const total = size[0] === 0 ? 64 : 128;
  const usable = total - 4;
  const oldIp = 24;
  const newIp = roll ? 36 : 0;
  const need = oldIp + newIp;
  const left = usable - need;
  const kind = (i: number) => {
    if (i < 2 || i >= total - 2) return 'keep';
    const n = i - 2;
    return n < oldIp ? 'old' : n < need ? 'new' : 'free';
  };
  return (
    <Fig
      wide
      title="リビジョン切替の間も、/26 の IP 数は足りる？"
      controls={
        <>
          <Pick label="動いている台数" choices={['12 台', '旧 12 台＋新 18 台']} state={load} />
          <Pick label="サブネット" choices={['/26', '/25']} state={size} />
        </>
      }
      note={
        roll
          ? left === 0
            ? '旧リビジョンはスケールダウン後も最大 20 分間 IP を保持します。その間は旧・新の合計台数×2 で消費するため、`(12＋18)×2＝60` 個で `/26` の利用可能 60 個がぴったり埋まり余力がありません。さらに Cloud Run は `/28`（16 個）単位で確保するため、端数によってより早く枯渇するリスクがあります。'
            : '`/25` なら切替中の 60 個を使っても 64 個の余力が残ります。Direct VPC Egress のサブネットサイズは、定常台数ではなくリビジョン切替時に旧・新が重なる同時台数で設計します。'
          : 'Direct VPC Egress は定常時でも 1 台につき 2 個の IP を消費します。12 台なら 24 個で普段は余裕があります。`/26` は `/28`（16 個）ブロックが 4 つ、`/25` は 8 つです。'
      }
    >
      <div className="w5-cap">
        <p className="w5-rowname">
          <code>{size[0] === 0 ? '/26' : '/25'}</code>（計 {total} IP ＝ <code>/28</code> × {total / 16}）
        </p>
        <div
          className="w5-blocks"
          role="img"
          aria-label={`${total} 個のうち予約 4 個、旧版 ${oldIp} 個、新版 ${newIp} 個、余り ${left} 個`}
        >
          {Array.from({ length: total / 16 }, (_, b) => (
            <div key={b}>
              <span>/28</span>
              <div>
                {Array.from({ length: 16 }, (_, c) => (
                  <i key={c} className={kind(b * 16 + c)} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="w5-key">
          <span>
            <i className="old" /> {roll ? '旧 12 台（24 IP）' : '12 台（24 IP）'}
          </span>
          {roll && (
            <span>
              <i className="new" /> 新 18 台（36 IP）
            </span>
          )}
          <span>
            <i className="free" /> 余り（{left} IP）
          </span>
          <span>
            <i className="keep" /> 予約 4 IP
          </span>
        </p>
        <dl className="w5-sum">
          <div>
            <dt>必要</dt>
            <dd>
              <small>{roll ? '(12＋18)×2' : '12×2'}</small>
              {need}
            </dd>
          </div>
          <div>
            <dt>使える</dt>
            <dd>
              <small>{total}−4</small>
              {usable}
            </dd>
          </div>
          <div className={left === 0 ? 'bad' : 'ok'}>
            <dt>余り</dt>
            <dd>
              <small>{left === 0 ? '✕ 余裕なし' : '✓ 余裕あり'}</small>
              {left}
            </dd>
          </div>
        </dl>
      </div>
    </Fig>
  );
}

export function CloudRunAsymmetricVpcViz() {
  return (
    <div className="w5">
      <Lead>
        {
          'Part 0 の 2 本の接続へ戻ります。Cloud Run は VPC の内部ではなく、**VPC の外側** に配置されます。そのため、受信（1 本目）と送信（2 本目）で通る仕組みが異なります。\nまず受信側です。**Ingress** という語は Part 2 のファイアウォールの「受信」にも出てきましたが、ここでは Cloud Run の入口設定を指します。'
        }
      </Lead>
      <InboundFig />
      <Lead>
        {
          '次は送信側です。**Direct VPC Egress** を使うと、Cloud Run は専用サブネットから一時的なプライベート IP を借りて VPC に入ります。宛先である検索 VM の Ingress ファイアウォールでは Cloud Run のタグやサービスアカウントを送信元に指定できないため、このサブネットの CIDR で許可します。\n設定を切り替えながら、通信経路と一緒に **リビジョン番号** の変化も確かめてください。'
        }
      </Lead>
      <OutboundFig />
      <RevisionFig />
      <Lead>
        {
          '最後に、専用サブネットの IP 容量です。借りられる IP が枯渇すると新規インスタンスを増やせなくなります。Part 1 で確認した予約 4 IP を差し引いて計算します。'
        }
      </Lead>
      <CapacityFig />
    </div>
  );
}
