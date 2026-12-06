import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { LESSON_KEY_TERM_IDS } from '../../data/glossary';
import { AUTH_FOUNDATION_FILL_ITEMS, WEEK04_LESSONS } from '../../data/week04';
import {
  Analogy,
  Art,
  ChoiceGroup,
  CodeBlock,
  Comparison,
  Disclosure,
  FillInBlankQuiz,
  GuidedText,
  IdentityFlowList,
  Insight,
  SemanticTable,
  StageStrip,
  TermLink,
  type ArtName,
  type Step,
} from '../ui';

type Scope = {
  owner: '自分管理' | 'Google 管理';
  art: ArtName;
  title: string;
  role: string;
};
type Relation = { from: string; to: string; action: string };
type Scenario = { label: string; steps: Step[]; title: string; detail: string };

const byId = (id: string) => WEEK04_LESSONS.find((l) => l.id === id);

function ScopeMap({
  label,
  scopes,
  relations,
}: {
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
              <p>
                <GuidedText text={role} links={false} />
              </p>
            </div>
          </li>
        ))}
      </ul>
      <ul className="week3-relations" role="list" aria-label="サービス間の連携">
        {relations.map(({ from, to, action }) => (
          <li key={from + to + action}>
            <span>{from}</span>
            <ArrowRight size={16} aria-label="から" role="img" />
            <span>{to}</span>
            <strong>
              <GuidedText text={action} links={false} />
            </strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ScenarioDiagram({
  label,
  scenarios,
  initial = 0,
}: {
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
      <Insight title={<GuidedText text={scenario.title} links={false} />}>
        <GuidedText text={scenario.detail} />
      </Insight>
    </>
  );
}

const w4Scopes: Scope[] = [
  {
    owner: 'Google 管理',
    art: 'build',
    title: 'Cloud Build（CI パイプライン）',
    role: '専用ビルド SA でテスト・Docker ビルドを実行し、Artifact Registry へ登録する',
  },
  {
    owner: 'Google 管理',
    art: 'registry',
    title: 'Artifact Registry（イメージ倉庫）',
    role: '不変の `@sha256:` ダイジェストでコンテナイメージを保管する',
  },
  {
    owner: '自分管理',
    art: 'server',
    title: 'Cloud Run（0% タグ検証・段階配信）',
    role: '実行時 SA で稼働し、構造化 JSON ログを `stdout` へ出力。異常時は旧版へ即切り戻す',
  },
  {
    owner: 'Google 管理',
    art: 'metrics',
    title: 'Cloud Logging ／ Cloud Monitoring',
    role: 'メトリクスで症状（5xx 率・p95）を検知し、ログ（`requests`・`stdout`・監査）で原因を特定する',
  },
];

const w4Relations: Relation[] = [
  { from: 'ソースコード', to: 'Cloud Build', action: 'テスト通過後にイメージをビルドする' },
  { from: 'Cloud Build', to: 'Artifact Registry', action: '専用ビルド SA が OAuth（ADC 自動）で push し `@sha256` を確定' },
  { from: 'Cloud Run', to: 'Artifact Registry', action: 'Cloud Run サービスエージェントが起動前にイメージを pull' },
  { from: 'Cloud Run', to: 'Cloud Logging / Monitoring', action: '入口ログ・構造化 `stdout`・システムメトリクスを自動収集' },
  { from: '運用者', to: 'Cloud Run', action: '異常検知時は旧リビジョン 100% へ切り戻し、3 点観測で復旧確認' },
];

const w4Hierarchies = [
  {
    title: 'Cloud Build',
    path: 'プロジェクト ＞ ロケーション ＞ トリガー ／ ビルド実行 ＞ ステップ',
    change: '同一ビルド内のステップは `/workspace` を共有。専用 SA 指定時は `options.logging` を明示する',
  },
  {
    title: 'Cloud Logging',
    path: 'プロジェクト ＞ Log Router（シンク・除外）＞ ログバケット ＞ ログエントリ',
    change: '`_Required` は 400 日固定・無料・除外不可。`_Default` は既定 30 日（1〜3650 日変更可）',
  },
  {
    title: 'Cloud Monitoring',
    path: 'メトリクススコープ ＞ 指標（Metric × Resource × Label）＞ アラートポリシー',
    change: 'ラベルは低カーディナリティに絞り、持続時間（Duration）で誤報を抑える',
  },
  {
    title: 'リリース検証と復旧',
    path: '`@sha256:` ＞ 0%＋`--tag` ＞ カナリア 10% ＞ 切り戻し＋3 点復旧観測',
    change: 'コマンド成功ではなく「5xx 率低下・直近エラー停止・200 疎通」で復旧を確定する',
  },
];

export function Week4AuthAndOverviewMap() {
  const flows = byId('w04-p0')?.identityFlows ?? [];
  return (
    <div className="week3-diagram">
      <h2>第4週に入る前の 1 枚整理：認証・ID 基盤の 3 つの軸（W1〜W3 統合）</h2>
      <SemanticTable
        caption="第1〜3週を貫く認証・ID 基盤の 3 軸対比表"
        headers={['整理する軸', 'パターン A', 'パターン B', '判断の目安']}
        rows={[
          [
            '① 名札の管理者',
            'ユーザー管理 SA（自作 SA：`NAME@PROJECT.iam.gserviceaccount.com`）',
            'Google 管理サービスエージェント（`service-NUMBER@gcp-sa-...` / `@serverless-robot-prod`）',
            '実行・ビルド・起動に割り当てる名札は自作 SA。pull やシンク転送など基盤の裏方処理はサービスエージェント。',
          ],
          [
            '② トークンの付き方',
            'ADC（アプリコード内の SDK がメタデータサーバー等から自動取得）',
            'マネージドサービス設定（Scheduler / Tasks 側で起動用 SA とトークン種別を明示指定）',
            'ADC は「トークン不要」ではなく「自動取得」。コードを書かない基盤では設定欄で明示する。',
          ],
          [
            '③ トークンの種類',
            'OIDC ID トークン（`aud` 宛先付きの身分証）',
            'OAuth アクセストークン（Google API 窓口の入館証）',
            '自作の非公開 Cloud Run サービス（`*.run.app`）は OIDC、Google Cloud API（`*.googleapis.com`）は OAuth。',
          ],
        ]}
      />
      <IdentityFlowList items={flows} heading="代表的な 4 連携の「主体とトークン」（定型 2 行）" />
      <FillInBlankQuiz
        storageKey="w04-p0-auth-foundation"
        items={AUTH_FOUNDATION_FILL_ITEMS}
        title="認証・ID 基盤の穴埋めチェック（6 問）"
        intro="第4週の Cloud Build・Logging・Monitoring へ進む前に、第1〜3週の土台が迷わず選べるか 6 問で確認します。"
      />

      <h2>第4週の全体マップ：作る・見る・守って戻す（4 つの層）</h2>
      <ScopeMap label="第4週 4 層の役割と管理主体" scopes={w4Scopes} relations={w4Relations} />
      <h2>第4週 4 領域の階層構造（親と子の関係）</h2>
      <div className="week3-hierarchies">
        {w4Hierarchies.map(({ title, path, change }) => (
          <section key={title}>
            <h3>{title}</h3>
            <p>
              <GuidedText text={path} links={false} />
            </p>
            <p>
              <GuidedText text={change} links={false} />
            </p>
          </section>
        ))}
      </div>
      <Analogy>
        第1〜3週で建てた店舗に対して、第4週は「設計図から安全に商品を検品・出荷する工場（Cloud Build）」「受付記録と店内日報を残す監視カメラ（Cloud Logging）」「異常を自動検知する計器盤（Cloud Monitoring）」「トラブル時の避難・復旧手順（リリース検証）」を揃える総仕上げです。
      </Analogy>
      <h2>今週の前提になる用語</h2>
      <ul className="term-list" role="list">
        {LESSON_KEY_TERM_IDS['w04-p0'].map((id) => (
          <li key={id}>
            <TermLink id={id} />
          </li>
        ))}
      </ul>
    </div>
  );
}

const buildScenarios: Scenario[] = [
  {
    label: '① 推奨：専用ビルド SA ＋ テスト先頭 ＋ @sha256',
    steps: [
      { art: 'repository', label: 'ソースコード', note: 'cloudbuild.yaml とアプリ', result: 'pass' },
      { art: 'evaluation', label: 'Step 1：テスト', note: 'py_compile / pytest 合格', result: 'pass' },
      { art: 'build', label: 'Step 2：ビルド', note: '専用 SA・CLOUD_LOGGING_ONLY', result: 'pass' },
      { art: 'registry', label: 'Artifact Registry', note: 'AR 書込のみ許可・@sha256 確定', result: 'pass' },
    ],
    title: 'テスト合格後だけ倉庫へ納品し、不変ダイジェストを次段へ渡す',
    detail:
      '専用ビルド SA には `roles/artifactregistry.writer` と `roles/logging.logWriter` だけを付与します。本番データ権限を一切持たせないため安全です。',
  },
  {
    label: '② 詰まり例 1：専用 SA で options.logging を省略',
    steps: [
      { art: 'laptop', label: 'gcloud builds submit', note: '--service-account を指定', result: 'pass' },
      { art: 'policy', label: 'ビルド開始前チェック', note: 'ログ出力先が未設定で即拒否', result: 'stop' },
      { art: 'build', label: 'ステップ実行', note: '開始前に停止（未到達）', result: 'unreached' },
    ],
    title: '専用ビルド SA は Google 管理の既定ログバケットを使えない',
    detail:
      '`--service-account` を使うときは、`cloudbuild.yaml` に `options.logging: CLOUD_LOGGING_ONLY`（またはユーザー所有ログバケット設定）と `roles/logging.logWriter` を必ずセットにします。',
  },
  {
    label: '③ 詰まり例 2：Step 1 のテストが失敗',
    steps: [
      { art: 'repository', label: 'ソースコード', note: '構文エラーやテスト失敗を含む', result: 'pass' },
      { art: 'evaluation', label: 'Step 1：テスト', note: '終了コード 1 で失敗', result: 'stop' },
      { art: 'registry', label: 'Artifact Registry', note: '壊れたイメージは登録されない', result: 'unreached' },
    ],
    title: 'テストステップをビルドより前に置けば、壊れたイメージの混入を防げる',
    detail:
      'Cloud Build は途中のステップが非ゼロ終了した瞬間に後続ステップと `images:` の push を中止します。',
  },
];

const sampleCloudBuildYaml = `steps:
  - name: python:3.12-slim
    id: syntax-check
    entrypoint: python3
    args: ["-m", "py_compile", "main.py"]
  - name: gcr.io/cloud-builders/docker
    id: build-image
    args: ["build", "-t", "$_IMAGE", "."]
images:
  - "$_IMAGE"
options:
  logging: CLOUD_LOGGING_ONLY`;

export function CloudBuildFlowViz() {
  const flows = byId('w04-p1')?.identityFlows ?? [];
  return (
    <div className="week3-diagram">
      <h2>Cloud Build の実行ライフサイクルと詰まりやすい 2 パターン</h2>
      <ScenarioDiagram label="Cloud Build の実行パターン" scenarios={buildScenarios} />
      <IdentityFlowList items={flows} />
      <Disclosure title="cloudbuild.yaml の最小構成例（専用ビルド SA 対応）">
        <CodeBlock text={sampleCloudBuildYaml} />
      </Disclosure>
      <h2>混同しやすい 4 つの名札（ビルドから実行まで）</h2>
      <SemanticTable
        caption="ビルド・pull・実行で分かれる 4 つの主体"
        headers={['主体', '管理区分', '担当フェーズ', '最小権限の例']}
        rows={[
          ['専用ビルド SA', '自作 SA', 'ビルド・テスト・AR push・ビルドログ', '`roles/artifactregistry.writer`、`roles/logging.logWriter`'],
          ['Cloud Build サービスエージェント', 'Google 管理', 'リポジトリ接続・ビルド基盤制御', 'Google 側で自動管理（通常は手動変更不要）'],
          ['Cloud Run サービスエージェント', 'Google 管理', 'Cloud Run 起動前の AR イメージ pull', '別 PJ の AR のみ `roles/artifactregistry.reader`'],
          ['Cloud Run 実行時 SA', '自作 SA', 'コンテナ起動後のアプリデータ処理', '`roles/storage.objectViewer`、`roles/datastore.user` 等'],
        ]}
      />
      <Analogy>
        工場の職人（専用ビルド SA）には倉庫への納品権と日報の記入権だけを渡し、店舗の売上金庫の鍵（本番 DB 権限）は絶対に持たせません。
      </Analogy>
    </div>
  );
}

const loggingScenarios: Scenario[] = [
  {
    label: '① 入口 403（トークンなし／Invoker 不足）',
    steps: [
      { art: 'laptop', label: '呼び出し元', note: 'トークンなし or 権限なし', result: 'stop' },
      { art: 'gateway', label: 'Cloud Run 入口', note: 'requests ログに 403 記録', result: 'stop' },
      { art: 'server', label: 'コンテナ stdout', note: '未到達のためログ 0 件', result: 'unreached' },
    ],
    title: '入口で弾かれたリクエストは `requests` ログにだけ残る',
    detail:
      'HTTP 401/403 や 429 が返ったのに `stdout` に何も出ていないときは、アプリコードではなく入口の IAM・トークン・`max-instances` を確認します。',
  },
  {
    label: '② アプリ 500（構造化 JSON ＋ トレース相関）',
    steps: [
      { art: 'gateway', label: 'Cloud Run 入口', note: 'requests ログに 500 と trace ID', result: 'pass' },
      { art: 'server', label: 'コンテナ stdout', note: '1 行 JSON（severity=ERROR・trace）', result: 'stop' },
      { art: 'audit', label: 'Cloud Logging', note: '1 リクエスト配下に親子で表示', result: 'pass' },
    ],
    title: '`stdout` の 1 行 JSON とトレース ID で、1 件の失敗を秒速で特定できる',
    detail:
      'リクエストヘッダー `X-Cloud-Trace-Context` から取り出した ID を `logging.googleapis.com/trace` へ入れると、入口ログとアプリログが自動で束ねられます。',
  },
  {
    label: '③ 監査と Log Router 分岐（長期保管・課金抑制）',
    steps: [
      { art: 'audit', label: 'Log Router', note: '全ログをルールで評価', result: 'pass' },
      { art: 'bucket', label: 'GCS シンク（長期）', note: 'writerIdentity で 5 年 WORM 保管', result: 'pass' },
      { art: 'policy', label: '除外フィルタ', note: '不要な正常ログを _Default 前に除外', result: 'pass' },
    ],
    title: 'シンクは「作成後の新規ログ」から効き、宛先権限は `writerIdentity` へ付ける',
    detail:
      '除外フィルタは `_Default` への取り込み前に効くため、`_Default` の課金を抑えつつ GCS シンクへ長期保存する構成が組めます（`_Required` は除外不可）。',
  },
];

const sampleStructuredLog = `{
  "severity": "ERROR",
  "event": "manual_lookup_failed",
  "message": "Intentional 500 for observability lab",
  "appVersion": "v2",
  "logging.googleapis.com/trace": "projects/gcp-study-sandbox/traces/0123456789abcdef0123456789abcdef"
}`;

export function CloudLoggingViz() {
  const flows = byId('w04-p2')?.identityFlows ?? [];
  return (
    <div className="week3-diagram">
      <h2>Cloud Run の 2 層ログと Log Router の流れ</h2>
      <ScenarioDiagram label="ログの記録とルーティング" scenarios={loggingScenarios} />
      <IdentityFlowList items={flows} />
      <h2>Cloud Audit Logs 4 種別の既定値と保持先</h2>
      <SemanticTable
        caption="4 種類の Cloud Audit Logs の違い"
        headers={['監査ログ種別', '記録する内容', '既定の有効状態', '保管先・保持・課金']}
        rows={[
          ['Admin Activity', 'IAM 変更・Cloud Run デプロイ・バケット作成など設定変更', '常に有効（無効化不可）', '`_Required`・400 日固定・無料・除外不可'],
          ['System Event', 'Google 側が自動実行した保守・システム操作', '常に有効（無効化不可）', '`_Required`・400 日固定・無料・除外不可'],
          ['Data Access', 'GCS オブジェクト閲覧・Firestore 読み書きなどデータ操作', '既定無効（BigQuery 除く）', '`_Default`・既定 30 日（変更可）・従量課金'],
          ['Policy Denied', 'VPC SC や組織ポリシー等によるアクセス拒否', '既定有効', '`_Default`・既定 30 日（変更可）・従量課金'],
        ]}
      />
      <Disclosure title="構造化 JSON ログの例（Cloud Run の stdout へ 1 行で出力）">
        <CodeBlock text={sampleStructuredLog} />
      </Disclosure>
      <Analogy>
        ビルの受付ゲート記録（`requests` ログ）と室内日報（構造化 `stdout`）を伝票番号（トレース ID）で束ね、さらに金庫の鍵設定変更（Admin Activity）は常時 400 日無料で録画しておく運用です。
      </Analogy>
    </div>
  );
}

const monitoringScenarios: Scenario[] = [
  {
    label: '① 理想の分業：メトリクスで検知 → ログで特定',
    steps: [
      { art: 'metrics', label: 'Cloud Monitoring', note: '5xx 率 > 5% が 5 分継続', result: 'stop' },
      { art: 'alert', label: 'アラート通知', note: 'Slack / メールへ通知', result: 'pass' },
      { art: 'audit', label: 'Cloud Logging', note: 'revision_name と trace で原因特定', result: 'pass' },
    ],
    title: '症状の常時検知は Monitoring、1 件の原因調査は Logging が担当する',
    detail:
      'アラートに持続時間（Duration：例 5 分）を入れることで、一瞬の揺らぎによる誤報を防ぎつつ継続的な障害だけを確実に通知できます。',
  },
  {
    label: '② 平均値の罠 vs パーセンタイル（p95 / p99）',
    steps: [
      { art: 'server', label: '100 件の応答', note: '95 件が 50ms、5 件が 10,000ms', result: 'pass' },
      { art: 'metrics', label: '平均値だけ監視', note: '平均 547ms で異常を見逃す', result: 'stop' },
      { art: 'evaluation', label: 'p95 / p99 監視', note: '10,000ms の遅延悪化を即検知', result: 'pass' },
    ],
    title: '一部の重い遅延は平均値に隠れるため、p95・p99 で監視する',
    detail:
      'Cloud Run の `request_latencies` は分布型メトリクスなので、必ず p50・p95・p99 の 3 本を並べてテール遅延の悪化を見ます。',
  },
  {
    label: '③ 高カーディナリティの罠（ラベル設計）',
    steps: [
      { art: 'audit', label: '構造化ログ', note: 'request_id と error_code を含む', result: 'pass' },
      { art: 'alert', label: 'request_id をラベル化', note: '時系列数が爆発し上限・課金事故', result: 'stop' },
      { art: 'metrics', label: 'error_code のみラベル化', note: '5 系列に収まり安定・低コスト', result: 'pass' },
    ],
    title: 'メトリクスラベルに `request_id` や `user_id` を絶対に入れない',
    detail:
      '無数に増える識別子は Cloud Logging 側で検索します。ログベースメトリクスのラベルは値の種類が少ない項目（`error_code`・`revision_name` 等）に絞ります。',
  },
];

export function CloudMonitoringViz() {
  const flows = byId('w04-p3')?.identityFlows ?? [];
  return (
    <div className="week3-diagram">
      <h2>Cloud Logging と Cloud Monitoring の役割分担</h2>
      <SemanticTable
        caption="ログとメトリクスの使い分け"
        headers={['観点', 'Cloud Monitoring（メトリクス）', 'Cloud Logging（ログ）']}
        rows={[
          ['主役の仕事', '症状の常時検知・傾向のグラフ化・アラート発火', '1 件ごとの詳細記録・原因特定・操作監査'],
          ['扱うデータ', '数値の時系列（5xx 率、p95 遅延、インスタンス数、件数）', '構造化 JSON・HTTP リクエスト詳細・監査イベント'],
          ['高カーディナリティ ID', '不可（時系列数が爆発する）', '得意（`request_id` や `trace` で 1 件を絞り込む）'],
          ['アラート設計の要点', '症状（5xx / 遅延 / 疎通断）＋持続時間（Duration）', '業務エラーをログベースメトリクスへ渡して通知'],
        ]}
      />
      <h2>監視設計で押さえる 3 つのシナリオ</h2>
      <ScenarioDiagram label="Cloud Monitoring の設計パターン" scenarios={monitoringScenarios} />
      <IdentityFlowList items={flows} />
      <h2>ログベースメトリクスの 2 種類</h2>
      <Comparison
        label="ログベースメトリクスの 2 種類"
        items={[
          {
            id: 'counter',
            art: 'metrics',
            title: <TermLink id="log-based-metrics">カウンター型（Counter）</TermLink>,
            data: {
              what: 'フィルタに一致したログの件数を数える',
              example: '`jsonPayload.event="manual_lookup_failed"` の毎分発生件数',
              note: '作成以降の新規ログから集計。ラベルは低カーディナリティのみ。',
            },
          },
          {
            id: 'dist',
            art: 'trace',
            title: <TermLink id="log-based-metrics">分布型（Distribution）</TermLink>,
            data: {
              what: '一致ログ内の数値フィールドをヒストグラム集計する',
              example: '`jsonPayload.externalApiMs` の p50 / p95 / p99',
              note: '平均では見えないテール遅延をログから直接可視化できる。',
            },
          },
        ]}
        axes={[
          { label: '集計するもの', value: (d) => <GuidedText text={d.what} links={false} /> },
          { label: '代表例', value: (d) => <GuidedText text={d.example} links={false} /> },
          { label: '注意点', value: (d) => <GuidedText text={d.note} links={false} /> },
        ]}
      />
      <Analogy>
        スピードメーターと警告灯（Cloud Monitoring）で異変に気づき、ドライブレコーダーの映像（Cloud Logging）で何が起きたか 1 コマずつ確認する関係です。
      </Analogy>
    </div>
  );
}

const triageScenarios: Scenario[] = [
  {
    label: '症状① HTTP 401/403（stdout 空）',
    steps: [
      { art: 'gateway', label: 'requests ログ', note: '401 / 403 が記録される', result: 'stop' },
      { art: 'server', label: 'stdout ログ', note: '0 件（コンテナ未到達）', result: 'unreached' },
      { art: 'badge', label: '原因層：入口 IAM', note: 'Invoker 不足 / OIDC aud 不一致 / IAM 反映待ち', result: 'pass' },
    ],
    title: '入口層（認証・Invoker）：アプリコードではなく呼び出し元の権限とトークンを見る',
    detail:
      '非公開 Cloud Run の入口で止まっています。`roles/run.invoker` の付与先（起動用 SA か確認）、OIDC トークンの `audience`、付与直後なら約 1 分の IAM 反映遅延を点検します。',
  },
  {
    label: '症状② HTTP 403（stdout にエラー）',
    steps: [
      { art: 'gateway', label: 'requests ログ', note: '入口は通過済み', result: 'pass' },
      { art: 'server', label: 'stdout ログ', note: 'PERMISSION_DENIED 出力', result: 'stop' },
      { art: 'identity', label: '原因層：実行時 SA', note: 'GCS / Firestore / Secret の権限不足', result: 'pass' },
    ],
    title: '実行時データ権限層：入口は通っているので実行時 SA のロールを見る',
    detail:
      'コンテナ内部から Google Cloud API を呼んだ際に拒否されています。呼び出し元ではなく Cloud Run に割り当てた実行時 SA のバケット・DB・シークレット権限を確認します。',
  },
  {
    label: '症状③ HTTP 500（新版のみ ERROR）',
    steps: [
      { art: 'metrics', label: 'Monitoring 5xx 急増', note: 'カナリア 10% 開始と一致', result: 'stop' },
      { art: 'audit', label: 'Logging 絞り込み', note: 'revision_name=v2 だけで ERROR', result: 'stop' },
      { art: 'backup', label: '初動：即 v1=100 戻し', note: '再ビルドせず数秒で止血＋3 点観測', result: 'pass' },
    ],
    title: 'リリース起因のアプリ障害：修正ビルドより先に旧リビジョン 100% で止血する',
    detail:
      '`revision_name` が新リビジョンだけなら即切り戻し対象です。旧版でも同時に 500 が出ている場合は下流 API やデータ破損を疑います。',
  },
  {
    label: '症状④ HTTP 429（上限張り付き）',
    steps: [
      { art: 'metrics', label: 'instance_count', note: 'max-instances 上限に張り付き', result: 'stop' },
      { art: 'gateway', label: 'requests ログ', note: '429 Too Many Requests が増加', result: 'stop' },
      { art: 'server', label: '原因層：キャパシティ', note: '遅延による詰まり or 上限不足', result: 'pass' },
    ],
    title: 'キャパシティ層：同時実行数・処理遅延・`max-instances` の 3 点を確認する',
    detail:
      '第2週 Part 3 の復習です。単純に上限を上げる前に、下流の遅延でリクエストが滞留していないか（p95 レイテンシ）も同時に確認します。',
  },
];

const releaseGateOrder = [
  'Cloud Build でテスト通過 → Artifact Registry へ `@sha256:` を登録',
  'Cloud Run へ `--no-traffic --tag=cand`（本番 0%）で新リビジョンを作成',
  'タグ URL（`cand---...run.app`）へ OIDC 付きでスモークテスト＋構造化ログ確認',
  'カナリア 10%（`v1=90, v2=10`）で 5xx 率・p95 レイテンシをリビジョン別に比較',
  '異常なら再ビルドせず `v1=100` へ即切り戻し（不要な `--tag` の扱いも確認）',
  '切り戻し後に「割当 100%・5xx 率 0% 回復・直近エラーログ停止・200 疎通」を実測記録',
];

export function ReleaseVerificationViz() {
  const flows = byId('w04-p4')?.identityFlows ?? [];
  return (
    <div className="week3-diagram">
      <h2>4 層エラー切り分け診断（症状から 1 分で原因層を絞る）</h2>
      <ScenarioDiagram label="エラー症状の切り分け" scenarios={triageScenarios} initial={2} />
      <h2>安全なリリース検証と切り戻し復旧の 6 ステップ</h2>
      <ol className="week3-setup">
        {releaseGateOrder.map((step) => (
          <li key={step}>
            <GuidedText text={step} links={false} />
          </li>
        ))}
      </ol>
      <IdentityFlowList items={flows} />
      <h2>切り戻しコマンド成功のあとに確認する「復旧観測 4 項目」</h2>
      <SemanticTable
        caption="復旧完了を宣言する前に実測する 4 項目"
        headers={['観測項目', '見る場所', '合格ライン', '戻らないときに疑う原因']}
        rows={[
          ['① トラフィック割当', '`gcloud run services describe`', '旧リビジョンが 100%、新版が 0%', 'タグ URL 経由で新版が呼ばれ続けている'],
          ['② エラー率メトリクス', 'Cloud Monitoring（`request_count` / ログベース指標）', '切り戻し時刻以降に 5xx が 0 へ戻る', '共有データ破損（Firestore / GCS）や下流障害'],
          ['③ 遅延・台数', 'Cloud Monitoring（p95 `request_latencies` / `instance_count`）', '平常レンジへ落ち着き上限張り付きなし', '旧版への瞬間集中によるコールドスタートやリトライ嵐'],
          ['④ 直近ログと疎通', 'Cloud Logging（`severity>=ERROR`）＋本番 URL `curl`', '切り戻し後のエラー 0 件・本番 200 応答', '上流キャッシュ汚染や別経路からのエラー'],
        ]}
      />
      <Analogy>
        救急処置で止血（旧版 100% へ切り戻し）した直後は、必ず血圧や脈拍（メトリクス・ログ・疎通）が安定するまで見届けてから処置完了とします。
      </Analogy>
    </div>
  );
}
