import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { LESSON_KEY_TERM_IDS } from '../../data/glossary';
import {
  Analogy, Art, ChoiceGroup, CodeBlock, Comparison, Disclosure, Insight,
  ResourceTree, StageStrip, TermLink, type ArtName, type Step,
} from '../ui';

type Scope = {
  owner: '自分管理' | 'Google 管理' | '外部';
  art: ArtName;
  title: string;
  role: string;
};
type Relation = { from: string; to: string; action: string };
type Scenario = { label: string; steps: Step[]; title: string; detail: string };

function ScopeMap({ label, scopes, relations }: {
  label: string;
  scopes: Scope[];
  relations: Relation[];
}) {
  return (
    <section aria-label={label} className="week3-scope-map">
      <ul className="week3-scopes" role="list">
        {scopes.map(({ title, owner, art, role }) => (
          <li className="week3-scope" key={title} data-owner={owner}>
            <Art name={art} />
            <div>
              <span className="week3-owner">{owner}</span>
              <h3>{title}</h3>
              <p>{role}</p>
            </div>
          </li>
        ))}
      </ul>
      <ul className="week3-relations" role="list" aria-label="サービス間の連携">
        {relations.map(({ from, to, action }) => (
          <li key={action}>
            <span>{from}</span>
            <ArrowRight size={16} aria-label="から" role="img" />
            <span>{to}</span>
            <strong>{action}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ScenarioDiagram({ label, scenarios, initial = 0 }: {
  label: string;
  scenarios: Scenario[];
  initial?: number;
}) {
  const [selected, select] = useState(initial);
  const scenario = scenarios[selected];
  return (
    <>
      <ChoiceGroup label={label} choices={scenarios.map((entry) => entry.label)} value={selected} onChange={select} />
      <StageStrip label={scenario.label} steps={scenario.steps} />
      <Insight title={scenario.title}>{scenario.detail}</Insight>
    </>
  );
}

const overviewScopes: Scope[] = [
  { owner: '自分管理', art: 'server', title: '同期受付 API（Cloud Run）', role: '依頼を受け、固定タスク名でキューに登録して 202 を返す' },
  { owner: 'Google 管理', art: 'queue', title: 'Cloud Tasks ／ Cloud Scheduler', role: '流量制御・再試行・定期起動（どちらも At-Least-Once）' },
  { owner: '自分管理', art: 'job', title: '非同期ワーカー ／ 夜間ジョブ', role: 'リース・配信意図・完了証跡で二重処理を防ぎ、索引を生成・検証' },
  { owner: 'Google 管理', art: 'bucket', title: 'Cloud Storage ／ Firestore', role: '大きなファイル本体（GCS）と、軽量な参照先・処理状態（Firestore）' },
];
const overviewRelations: Relation[] = [
  { from: '同期受付 API', to: 'Cloud Tasks', action: '個別の依頼をキューに入れる' },
  { from: 'Cloud Tasks', to: '非同期ワーカー', action: 'HTTP で配信し、失敗時は再試行する' },
  { from: 'Cloud Scheduler', to: '夜間ジョブ', action: '予定時刻に起動を依頼する' },
  { from: '夜間ジョブ', to: 'Cloud Storage ／ Firestore', action: '索引を保管し、検証後に参照先を更新する' },
  { from: '非同期ワーカー', to: 'Firestore', action: '処理状態と完了記録を読み書きする' },
];
const hierarchies = [
  { title: 'Cloud Storage', path: 'バケット ＞ オブジェクト名 ＞ 世代（generation）', change: '中身を書き換えると新しい generation。メタデータ更新では metageneration が増える' },
  { title: 'Firestore', path: 'データベース ＞ コレクション ＞ ドキュメント（最大 1 MiB）＞ サブコレクション', change: 'コレクションとドキュメントが交互に並ぶ' },
  { title: 'Cloud Tasks', path: 'ロケーション ＞ キュー ＞ タスク', change: '流量と再試行の既定設定はキュー。個別の依頼内容と予約時刻はタスク' },
  { title: 'Cloud Scheduler', path: 'ロケーション ＞ ジョブ ＞ 起動の試行', change: 'cron 式・タイムゾーン・宛先はジョブに設定する' },
];

export function Week3OverviewMap() {
  return (
    <div className="week3-diagram">
      <h2>役割分担と管理主体（4 つの層）</h2>
      <ScopeMap label="4 層の役割と管理主体" scopes={overviewScopes} relations={overviewRelations} />
      <h2>リソースの階層構造（親と子の関係）</h2>
      <div className="week3-hierarchies">
        {hierarchies.map(({ title, path, change }) => (
          <section key={title}>
            <h3>{title}</h3>
            <p>{path}</p>
            <p>{change}</p>
          </section>
        ))}
      </div>
      <Insight title="役割の境界と「2 回届く前提」を最初に押さえる">
        大きな検索ファイルは Cloud Storage が持ち、現在の参照先と処理状態は Firestore が持ちます。Cloud Tasks は依頼ごとの配信を、Cloud Scheduler は予定時刻の起動を受け持ちます。どちらの経路も同じ依頼が再び届く場合に備えます。
      </Insight>
      <Analogy>受付窓口（同期 API）・整理箱（Cloud Tasks）・目覚まし時計（Cloud Scheduler）・作業室（ワーカー）・大倉庫（Cloud Storage）・現在地台帳（Firestore）を分担すると、1 か所の遅延や再試行で全体が壊れるリスクを抑えられます。</Analogy>
      <h2>今週の前提になる用語</h2>
      <ul className="term-list" role="list">
        {LESSON_KEY_TERM_IDS['w03-p0'].map((id) => <li key={id}><TermLink id={id} /></li>)}
      </ul>
    </div>
  );
}

const storageScenarios: Scenario[] = [
  {
    label: '直接上書き（版管理 OFF）',
    steps: [
      { art: 'bucket', label: 'current/index.json', note: '同じ名前へ上書き' },
      { art: 'documents', label: '破損ファイル混入', note: '名前だけでは旧版に戻れない', result: 'stop' },
      { art: 'server', label: '検索 API', note: '新本文＋旧索引で不整合', result: 'stop' },
    ],
    title: '直接上書きは旧版消失と途中読み込みの不整合を招く',
    detail: 'オブジェクトバージョニングを有効にせず同じパスを上書きすると、複数ファイルの更新途中で新旧のデータが混ざります。Soft Delete が有効な場合、退避された旧版は復元操作を行わないと読み出せません。',
  },
  {
    label: 'Object Versioning ON＋ライフサイクル',
    steps: [
      { art: 'bucket', label: 'manual.json の現行版', note: '#1002（live）', result: 'pass' },
      { art: 'backup', label: '旧版を自動保持', note: '#1001（noncurrent）', result: 'pass' },
      { art: 'policy', label: 'ライフサイクル管理', note: '新しい世代が 3 つあれば削除対象', result: 'pass' },
    ],
    title: '世代（generation）で過去版を守り、ライフサイクルで保管費を抑える',
    detail: '世代を指定せず上書き・削除すると旧版は非現行版として残ります。非現行版にも保管料がかかるため、numNewerVersions などで必要な履歴を残す方針を決めます。',
  },
  {
    label: '不変スナップショット＋ポインタ切替（推奨）',
    steps: [
      { art: 'documents', label: 'snapshots/r03/', note: '全ファイルと manifest を書き込む', result: 'pass' },
      { art: 'evaluation', label: '公開前検証', note: '件数・チェックサム・検索を確認', result: 'pass' },
      { art: 'document-db', label: 'Firestore ポインタ', note: '参照先を r02 から r03 へ更新', result: 'pass' },
      { art: 'server', label: '検索 API', note: 'すべて読み込んでから参照を切り替える', result: 'pass' },
    ],
    title: '版ごとの新しい保存先へ書き切り、検証に合格してから参照先だけを切り替える',
    detail: '書き込み・検証・公開を分けると、途中で失敗しても検索 API は稼働中の旧版 r02 を読み続けられます。切り戻すときは、保持している旧版を参照先に戻し、読み込み完了を確認します。',
  },
];
const lifecycle = { rule: [{ action: { type: 'Delete' }, condition: { isLive: false, numNewerVersions: 3 } }] };
const snapshotFiles = {
  snapshotId: 'r03',
  files: [
    { path: 'snapshots/r03/chunks.jsonl', generation: '1760000000000001', sha256: '<実ファイルの SHA-256>' },
    { path: 'snapshots/r03/index.json', generation: '1760000000000002', sha256: '<実ファイルの SHA-256>' },
  ],
};
const json = (value: object) => JSON.stringify(value, null, 2);

export function StorageVersioningViz() {
  return (
    <div className="week3-diagram">
      <h2>スナップショットの保管・公開パターン</h2>
      <ScenarioDiagram label="スナップショットの保管・公開パターン" scenarios={storageScenarios} initial={2} />
      <Disclosure title="設定例（ライフサイクル JSON とマニフェスト）">
        <h3>ライフサイクル設定</h3>
        <CodeBlock text={json(lifecycle)} />
        <h3>マニフェストの抜粋</h3>
        <CodeBlock text={json(snapshotFiles)} />
      </Disclosure>
      <h2>似た 2 語の対比：Soft Delete vs Object Versioning</h2>
      <Comparison label="Soft Delete と Object Versioning"
        items={[
          { id: 'soft-delete', title: <TermLink id="soft-delete-vs-versioning">Soft Delete</TermLink>, art: 'backup',
            data: { initial: '新規バケットで有効。既定 7 日、設定範囲 7〜90 日、0 で無効化', read: '復元後に読み出せる', use: '誤削除や誤上書きからの復旧', cost: '保持期間中の保管料' } },
          { id: 'versioning', title: <TermLink id="object-versioning">Object Versioning</TermLink>, art: 'bucket',
            data: { initial: '既定は無効。ライフサイクルで保持する世代数・日数を制御', read: '世代を指定すると保管中の非現行版を直接読み出せる', use: '複数世代の履歴管理と切り戻し', cost: '非現行版も現行時と同じ保管料率' } },
        ]}
        axes={[
          { label: '既定値と設定', value: (d) => d.initial },
          { label: '過去版の読み出し', value: (d) => d.read },
          { label: '用途', value: (d) => d.use },
          { label: '課金', value: (d) => d.cost },
        ]}
      />
      <Analogy>営業中の書棚で品名表と価格表を 1 冊ずつ差し替えるのではなく、別室で 3 冊セットを検品してから案内板だけ切り替えます。</Analogy>
    </div>
  );
}

const pointerScenarios: Scenario[] = [
  {
    label: '① 安全な手順（GCS → 検証 → ポインタ）',
    steps: storageScenarios[2].steps,
    title: '読み取れることを確かめてから Firestore の参照先を更新する',
    detail: '読み手は 1 回の検索の途中で版が混ざらないよう、読み込み済みのスナップショットを使います。新しい版は別領域へ読み込み、整合性と検索動作を確認してから切り替えます。',
  },
  {
    label: '② 順番逆転（ポインタ先行更新）',
    steps: [
      { art: 'document-db', label: 'Firestore ポインタ', note: '先に r03 へ更新', result: 'stop' },
      { art: 'bucket', label: 'snapshots/r03/', note: 'まだ一部のファイルしかない', result: 'wait' },
      { art: 'server', label: '検索 API', note: '404 またはチェックサム不一致', result: 'stop' },
    ],
    title: '参照の切り替えが先だと、検索 API は未完成の版を読みに行く',
    detail: 'ポインタ用ドキュメントの更新自体は原子的でも、Cloud Storage 側のファイルが揃っていることまでは保証しません。',
  },
  {
    label: '③ ロード失敗時の安全退避',
    steps: [
      { art: 'document-db', label: 'Firestore ポインタ', note: 'r03 が公開済み', result: 'pass' },
      { art: 'server', label: '検索 API', note: 'r03 の読み込みに失敗', result: 'stop' },
      { art: 'backup', label: 'ロード済みの r02', note: '読み取りを継続し、失敗をログへ', result: 'pass' },
    ],
    title: '読み込み失敗時は、正常に動いていた版を使い続ける',
    detail: 'API が r02 をすでに読み込んでいる例です。新しく起動したインスタンスにも旧版への戻り先を用意するなら、検証済みの前版を別に記録します。',
  },
];

export function FirestorePointerViz() {
  return (
    <div className="week3-diagram">
      <h2>Cloud Storage と Firestore の役割分担</h2>
      <Comparison label="Cloud Storage と Firestore の役割分担"
        items={[
          { id: 'storage', art: 'bucket', title: <TermLink id="cloud-storage">Cloud Storage</TermLink>,
            data: { kind: 'PDF・画像・数十 MB の検索スナップショット本体', limit: '大容量オブジェクト向け。本文を更新する場合はオブジェクトを置換', use: '書き換えないファイルの保管・版管理・大容量保存' } },
          { id: 'firestore', art: 'document-db', title: <TermLink id="firestore-document-model">Firestore Native mode</TermLink>,
            data: { kind: '最新版ポインタ・処理状態・排他リース・軽量メタデータ', limit: '1 ドキュメント最大 1 MiB・同一ドキュメントへの高頻度更新は競合に注意', use: '強一貫性・複数ドキュメントをまとめられるトランザクション・TTL による自動削除' } },
        ]}
        axes={[
          { label: '得意なデータ', value: (d) => d.kind },
          { label: '上限と制約', value: (d) => d.limit },
          { label: '一貫性と用途', value: (d) => d.use },
        ]}
      />
      <h2>手順を飛ばすと何が壊れる？スナップショット公開 3 パターン</h2>
      <ScenarioDiagram label="スナップショット公開の順序" scenarios={pointerScenarios} />
      <Disclosure title="Firestore のポインタ用ドキュメント例：pointers/active_snapshot">
        <CodeBlock text={json({
          snapshotId: 'r03', gcsPrefix: 'gs://manual-docs/snapshots/r03/',
          manifestGeneration: '1760000000000003', checksum: '<マニフェストの SHA-256>',
          publishedAt: '2026-12-01T17:00:00Z',
        })} />
      </Disclosure>
      <h2>階層構造：コレクションとドキュメントは交互に並ぶ</h2>
      <ResourceTree label="Firestore の親子関係"
        items={[{ id: 'database', label: 'データベース (default)', children: [
          { id: 'collection', label: 'コレクション pointers', children: [
            { id: 'document', label: 'ドキュメント active_snapshot', children: [
              { id: 'fields', label: 'フィールド（snapshotId など）' },
              { id: 'subcollection', label: 'サブコレクション（必要な場合）' },
            ] },
          ] },
        ] }]}
        annotation={(item) => item.id === 'document' ? '最大 1 MiB' : null}
      />
      <Analogy>Cloud Storage が店舗本体、Firestore は駅前の案内地図です。店舗の工事（GCS 書き込みと検証）が終わる前に地図だけ新住所へ書き換えると、お客さんは工事現場に案内されてしまいます（アプリで言えば 404 エラーになる状況です）。</Analogy>
    </div>
  );
}

const taskScopes: Scope[] = [
  { owner: '自分管理', art: 'server', title: '同期受付 API', role: '依頼 #42 を登録する' },
  { owner: 'Google 管理', art: 'queue', title: 'Cloud Tasks キュー', role: '配信の間隔と同時数を調整する' },
  { owner: '自分管理', art: 'job', title: '非同期ワーカー', role: '処理を行い、完了を応答する' },
  { owner: 'Google 管理', art: 'document-db', title: 'Firestore 状態台帳', role: 'リース・配信意図・完了証跡を持つ' },
  { owner: '外部', art: 'portal', title: '外部通知先', role: '通知を受け付け、結果を返す' },
];
const taskRelations: Relation[] = [
  { from: '同期受付 API', to: 'Cloud Tasks キュー', action: 'タスク名を指定して登録する' },
  { from: 'Cloud Tasks キュー', to: '非同期ワーカー', action: 'HTTP で配信し、2xx を待つ' },
  { from: '非同期ワーカー', to: 'Firestore 状態台帳', action: 'リースと完了記録を読み書きする' },
  { from: '非同期ワーカー', to: '外部通知先', action: '外部通知を送り、成否が不明なら履歴を照合する' },
];
const taskScenarios: Scenario[] = [
  {
    label: '① 対策なし（単純実行）',
    steps: [
      { art: 'queue', label: 'Cloud Tasks', note: '依頼 #42 を配信' },
      { art: 'server', label: '初回ワーカー', note: '通知送信済み・応答タイムアウト', result: 'wait' },
      { art: 'queue', label: '自動再試行', note: '2xx が届かず再配信', result: 'wait' },
      { art: 'server', label: '2 回目のワーカー', note: '確認せず送信して二重通知', result: 'stop' },
    ],
    title: '応答が消えても、送信済みの通知は消えない',
    detail: 'キューが知っているのは 2xx が届かなかったことです。外部通知が成功したかは、ワーカーが外部側の記録と照合します。',
  },
  {
    label: '② タスク名固定のみ（誤解しやすい例）',
    steps: [
      { art: 'server', label: '同期受付 API', note: '同名タスクの二重登録は 409 で抑止', result: 'pass' },
      { art: 'queue', label: 'Cloud Tasks', note: '登録済みの 1 件を配信' },
      { art: 'server', label: '初回ワーカー', note: '送信成功後に応答タイムアウト', result: 'wait' },
      { art: 'server', label: '再配信を受けたワーカー', note: 'もう一度送って二重通知', result: 'stop' },
    ],
    title: '登録が 1 件でも、そのタスクの配信は複数回起こり得る',
    detail: '依頼 ID から一意に決まるタスク名が効くのはキューへ登録するときです。再配信されても二重通知にならないように、受け手が依頼 ID で結果を照合します。',
  },
  {
    label: '③ 固定タスク名＋リース・意図・証跡（推奨）',
    steps: [
      { art: 'server', label: '同期受付 API', note: 'タスク登録を確認して 202', result: 'pass' },
      { art: 'queue', label: 'Cloud Tasks', note: 'OIDC 付きで流量を制御して配信', result: 'pass' },
      { art: 'document-db', label: 'ワーカーと Firestore', note: 'リース取得 → 意図を記録 → 送信 → 証跡を記録', result: 'pass' },
      { art: 'server', label: '再配信を受けたワーカー', note: '証跡または外部履歴で送信済みを確認して 200', result: 'pass' },
    ],
    title: 'すでに送った記録があれば、その結果を再利用する',
    detail: '初回の処理結果と完了証跡を保存しておき、再配信時はまず証跡を確認します。配信意図だけ残っている場合は外部の送信履歴を照合し、成否を確認できなければ安易な再送を保留します。',
  },
];

export function CloudTasksIdempotencyViz() {
  return (
    <div className="week3-diagram">
      <h2>役割の境界と成否不明のタイムアウト：なぜ二重通知が起きるか</h2>
      <ScopeMap label="非同期処理の管理主体" scopes={taskScopes} relations={taskRelations} />
      <h2>依頼 #42 が再配信されたとき</h2>
      <ScenarioDiagram label="再試行時のワーカー対策" scenarios={taskScenarios} />
      <Disclosure title="状態ドキュメントの例（リース・配信意図・完了証跡）">
        <CodeBlock text={json({
          requestId: 'req-0042',
          lease: { owner: 'worker-a', expiresAt: '2026-12-01T00:01:00Z' },
          deliveryIntent: { deliveryId: 'notify-req-0042', resultPath: 'gs://manual-docs/results/req-0042.json' },
          deliveryReceipt: { providerMessageId: 'msg-0042', recordedAt: '2026-12-01T00:00:42Z' },
        })} />
      </Disclosure>
      <h2>似た 2 語の対比：Cloud Tasks vs Pub/Sub</h2>
      <Comparison label="Cloud Tasks と Pub/Sub"
        items={[
          { id: 'tasks', art: 'queue', title: <TermLink id="cloud-tasks">Cloud Tasks</TermLink>,
            data: { direction: '1 件の依頼を特定の処理先へ', destination: '登録時またはキュー設定で宛先を指定', pacing: 'キューごとの流量制御・最大 30 日先の予約', duplicate: 'タスク名で二重登録を抑止。配信は重複し得る', use: '流量を抑えて個別の業務処理を依頼' } },
          { id: 'pubsub', art: 'topic', title: <TermLink id="pubsub">Pub/Sub</TermLink>,
            data: { direction: '出来事をトピックに発行し、購読先へ配る', destination: '発行側は個々の購読先を知らなくてよい', pacing: '購読側で流量を調整。個別の日時予約は用途外', duplicate: '通常は At-Least-Once 前提。受け手側の重複対策（冪等性）と分けて設計する', use: '複数のシステムに同じ出来事を伝える' } },
        ]}
        axes={[
          { label: '通信の形', value: (d) => d.direction },
          { label: '宛先の知識', value: (d) => d.destination },
          { label: '流量制御と予約', value: (d) => d.pacing },
          { label: '重複抑止', value: (d) => d.duplicate },
          { label: '代表的な用途', value: (d) => d.use },
        ]}
      />
      <Analogy>ネット銀行で振込ボタンを押した直後に画面が固まったとき、最初の振込が成功していれば、送金履歴を確認せずもう一度押すと二重振込になります。受付の重複チェック（タスク名）に加え、実行側の台帳（配信意図と完了証跡）と履歴の確認が必要です。</Analogy>
    </div>
  );
}

const scheduleStart: Step = { art: 'scheduler', label: 'Cloud Scheduler', note: '0 2 * * *（Asia/Tokyo）', result: 'pass' };
const schedulerScenarios: Scenario[] = [
  {
    label: '① 非公開 Cloud Run サービス',
    steps: [
      scheduleStart,
      { art: 'badge', label: 'OIDC トークン', note: 'audience はサービス URL', result: 'pass' },
      { art: 'server', label: 'Cloud Run サービス', note: 'HTTP 試行の期限は既定 3 分', result: 'pass' },
      { art: 'document-db', label: '状態更新', note: '軽量点検を完了', result: 'pass' },
    ],
    title: 'サービスに軽い処理を頼み、HTTP の応答を待つ',
    detail: '起動用サービスアカウントの ID トークンを送り、サービス側で Invoker 権限を確認します。',
  },
  {
    label: '② Cloud Run ジョブ起動 API',
    steps: [
      scheduleStart,
      { art: 'key', label: 'OAuth アクセストークン', note: '宛先は run.googleapis.com', result: 'pass' },
      { art: 'job', label: 'Cloud Run ジョブ :run', note: '受付は Operation、本処理はジョブで 20 分', result: 'pass' },
      { art: 'bucket', label: 'Cloud Storage と Firestore', note: '新スナップショット公開', result: 'pass' },
    ],
    title: '起動を受け付けた時点で Scheduler の HTTP 試行が終わる',
    detail: 'ジョブの完了は実行履歴で確認します。前回のジョブ本体が動いていれば、次回の実行と重なる場合があります。',
  },
  {
    label: '③ 定時トリガー → Cloud Tasks 展開',
    steps: [
      scheduleStart,
      { art: 'job', label: '起動先ジョブ／API', note: '対象一覧を読み込む', result: 'pass' },
      { art: 'queue', label: 'Cloud Tasks へ登録', note: '固定タスク名で登録し流量を制御', result: 'pass' },
      { art: 'server', label: '非同期ワーカー', note: '個別配信を冪等に行う', result: 'pass' },
    ],
    title: '定時起動は 1 回でも、そこから個別の依頼を複数展開できる',
    detail: '定期起動を Scheduler に任せ、宛先ごとの依頼を Tasks に渡すと、下流が受け取れるペースで処理できます。',
  },
];

const setupOrder = [
  'API を有効化する',
  'サービスアカウントを作り、必要な権限を付ける',
  'Cloud Storage とライフサイクルを設定する',
  'Firestore と必要な TTL を設定する',
  'Cloud Tasks のキューを作る',
  'Cloud Scheduler の定期起動を設定する',
];

export function SchedulerIntegrationViz() {
  return (
    <div className="week3-diagram">
      <h2>宛先で変わる認証トークンと、処理が終わるタイミング</h2>
      <ScenarioDiagram label="定期起動の宛先" scenarios={schedulerScenarios} />
      <Disclosure title="設定例（Cloud Scheduler の HTTP ジョブ）">
        <CodeBlock text={json({
          schedule: '0 2 * * *', timeZone: 'Asia/Tokyo', attemptDeadline: '180s',
          httpTarget: {
            uri: 'https://example.run.app/internal/trigger', httpMethod: 'POST',
            oidcToken: { serviceAccountEmail: 'scheduler-caller@example.iam.gserviceaccount.com', audience: 'https://example.run.app' },
          },
          retryConfig: { retryCount: 0, maxRetryDuration: '0s' },
        })} />
      </Disclosure>
      <h2>似た 2 語の対比：Cloud Scheduler vs Cloud Tasks</h2>
      <Comparison label="Cloud Scheduler と Cloud Tasks"
        items={[
          { id: 'scheduler', art: 'scheduler', title: <TermLink id="cloud-scheduler">Cloud Scheduler</TermLink>,
            data: { trigger: 'cron とタイムゾーンで決めた時刻', repeat: '同じスケジュールを繰り返す', limit: 'HTTP 試行は既定 3 分。設定範囲は 15 秒〜30 分', duplicate: '同じ予定枠の要求が複数回届く場合に備える' } },
          { id: 'tasks', art: 'queue', title: <TermLink id="cloud-tasks">Cloud Tasks</TermLink>,
            data: { trigger: 'アプリから個別の依頼を登録', repeat: '個別に配信する。失敗時は設定に沿って再試行', limit: '最大 30 日先まで予約できる。HTTP 試行は既定 10 分', duplicate: '同じ依頼が再配信された場合に備える' } },
        ]}
        axes={[
          { label: '起動のきっかけ', value: (d) => d.trigger },
          { label: '繰り返し実行', value: (d) => d.repeat },
          { label: '時間・予約の制約', value: (d) => d.limit },
          { label: '共通の前提', value: (d) => d.duplicate },
        ]}
      />
      <h2>壊れないためのインフラ構築順（依存関係の根元から）</h2>
      <ol className="week3-setup">
        {setupOrder.map((entry) => <li key={entry}>{entry}</li>)}
      </ol>
      <Analogy>商品棚やレジ台帳や鍵が揃う前に自動ドアの定時タイマーだけ動かすと、お客さんが来ても店は対応できません。依存関係の根元から順に整えて最後にタイマーを入れます。</Analogy>
    </div>
  );
}
