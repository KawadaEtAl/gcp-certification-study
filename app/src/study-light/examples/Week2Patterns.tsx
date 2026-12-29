import { useState, type ReactNode } from 'react';
import {
  Analogy,
  Art,
  type ArtName,
  ChoiceGroup,
  Disclosure,
  FlowNode,
  GuidedText,
  Insight,
  Inspector,
  LessonTerms,
  Modal,
  Playback,
  RangeControl,
  RatioBar,
  ResourceTree,
  ScenarioSelect,
  Status,
  TermLink,
  usePlayback,
  type Verdict,
} from '../ui';
import './week2Patterns.css';

function Diagram({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="w2" aria-label={title}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function ObjectLabel({ art, children }: { art: ArtName; children: ReactNode }) {
  return (
    <div className="w2-object">
      <Art name={art} />
      <strong>{children}</strong>
    </div>
  );
}

function Arrow({ children, kind = '' }: { children?: ReactNode; kind?: string }) {
  return (
    <div className={'w2-arrow ' + kind}>
      <span>{children}</span>
    </div>
  );
}

function Revision({ n, count, children }: { n: number; count: number; children?: ReactNode }) {
  return (
    <div className="w2-rev">
      <strong>R{n}</strong>
      <div>
        APP_VERSION
        <br />
        <b>v{n === 1 ? 1 : 2}</b>
      </div>
      <div className="w2-instances">
        {Array.from({ length: count }, (_, i) => (
          <Art key={i} name="server" />
        ))}
        {count}台
      </div>
      {children}
    </div>
  );
}

export function Week2OverviewViz() {
  return (
    <Diagram title="① 社内マニュアル検索の昼と夜">
      <div className="figure sheet w2-map">
        <div className="w2-push">
          <FlowNode area="auto" art="build" label="Cloud Build">
            配備前
          </FlowNode>
          <div className="w2-right">push</div>
          <FlowNode area="auto" art="registry" label="Artifact Registry">
            イメージを保管
          </FlowNode>
        </div>
        <div className="w2-stock">
          <ObjectLabel art="image">イメージ A　@sha256:4a81…</ObjectLabel>
        </div>
        <div className="w2-fork">配備時に参照</div>
        <div className="w2-day">
          <strong>昼の検索</strong>
          <ObjectLabel art="portal">社内ポータル</ObjectLabel>
          <div className="w2-pair">
            <Arrow>検索</Arrow>
            <Arrow kind="up">結果</Arrow>
          </div>
          <div className="w2-bound">
            <ObjectLabel art="server">Cloud Run サービス</ObjectLabel>
            <div className="w2-pair">
              <Revision n={1} count={2} />
              <Revision n={2} count={1} />
            </div>
            <div>
              イメージ 1種　<TermLink id="revision">リビジョン</TermLink> 2つ　稼働 3台
            </div>
          </div>
        </div>
        <div className="w2-night">
          <strong>夜の更新</strong>
          <div className="w2-pair">
            <ObjectLabel art="scheduler">Cloud Scheduler</ObjectLabel>
            <ObjectLabel art="documents">PDF 1,000件</ObjectLabel>
          </div>
          <div className="w2-pair">
            <Arrow>起動</Arrow>
            <Arrow kind="up">読む</Arrow>
          </div>
          <div className="w2-bound">
            <ObjectLabel art="job">Cloud Run ジョブ</ObjectLabel>
            <b>02:00 の実行</b>
            <div className="w2-tasks">
              {[0, 1, 2, 3].map((i) => (
                <span className="w2-rev" key={i}>
                  Task {i}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="w2-read">
          <Arrow>読む</Arrow>
        </div>
        <div className="w2-update">
          <Arrow>更新</Arrow>
        </div>
        <div className="w2-index">
          <ObjectLabel art="sql">共有の検索索引</ObjectLabel>
        </div>
      </div>
      <LessonTerms lessonId="w02-p0" expanded />
    </Diagram>
  );
}

function Bar({ start = 0, end, tone = '' }: { start?: number; end: number; tone?: string }) {
  return <i className={tone} style={{ left: start + '%', width: end - start + '%' }} />;
}

function Track({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="w2-track">
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}

function Response() {
  const [mode, setMode] = useState(0);
  const wait = mode === 1,
    always = mode === 2;
  const stop = always ? 70 : 36;
  return (
    <Diagram title="② 索引の更新に20分。いつ応答を返す？">
      <ChoiceGroup
        label="サービスの応答と課金"
        choices={['すぐに202を返す', '完了まで応答を待つ', '202＋インスタンスベース課金']}
        value={mode}
        onChange={setMode}
      />
      <div className="figure sheet">
        <ObjectLabel art="server">サービス　$PORT で待機</ObjectLabel>
        <div>{always ? 'インスタンス' : 'リクエスト'}ベース課金・ほかの要求なし</div>
        <div className="w2-clock">
          <div className="w2-ticks">
            <span>開始</span>
            <span>10分</span>
            <span>20分</span>
          </div>
          <Track label="HTTP">
            <Bar end={wait ? 100 : 12} tone="dark" />
            {!wait && <em className="w2-break">∕∕</em>}
            {wait && <em style={{ left: '50%' }} />}
          </Track>
          <Track label="CPU・課金">
            <Bar end={wait ? 100 : always ? stop : 12} />
            {!wait && !always && <Bar start={12} end={stop} tone="stripe" />}
          </Track>
          <Track label="索引更新">
            <Bar end={wait ? 100 : 12} />
            {!wait && (
              <>
                <Bar start={12} end={stop} tone="pending" />
                <em className="w2-cross" style={{ left: stop + '%' }}>
                  ×
                </em>
              </>
            )}
          </Track>
          <div className="w2-caption">
            {wait
              ? '10分で呼び出し側が切断 → 20分で応答を試行'
              : '202 受付済み → ' + (always ? 'CPU 継続・課金中' : 'CPU 制限') + ' → 途中停止の例'}
          </div>
          <ObjectLabel art="job">ジョブ　タスク開始</ObjectLabel>
          <Track label="CPU・課金">
            <Bar end={100} />
          </Track>
          <Track label="索引更新">
            <Bar end={100} />
          </Track>
          <div className="w2-caption">更新完了　exit 0 ✓</div>
        </div>
        <small>
          {!wait && (
            <>
              ∕∕ 即時応答を拡大　{!always && <>斜線＝CPU 制限　</>}点線＝処理の継続は不確実
              <br />
            </>
          )}
          停止時刻・切断時刻は一例。
        </small>
      </div>
      <Disclosure title="受付と完了をどう見分ける？">
        <p>
          HTTP 202 は依頼を受け付けたという返事です。応答後も CPU
          を使える設定にしても、台数が減るとインスタンスごと終了することがあります。
        </p>
        <p>
          ここではサービスのリクエストとジョブの各タスクのタイムアウトを20分より長く設定しています。呼び出し側だけが先に接続を切ると、処理が続いても返事を受け取れません。ジョブは各タスクが終了コード
          0 を返すと成功です。
        </p>
      </Disclosure>
    </Diagram>
  );
}

// Show the complete example before the first playback, even when a step fails.
function useExamplePlayback(end: number, blocked = false) {
  const player = usePlayback(end, 2, blocked);
  const [preview, setPreview] = useState(true);
  return {
    ...player,
    preview,
    seek(t: number) {
      setPreview(false);
      player.seek(t);
    },
    toggle() {
      setPreview(false);
      player.toggle();
    },
    reset() {
      setPreview(true);
      player.reset(0);
    },
  };
}

function Batch() {
  const player = useExamplePlayback(8);
  const [write, setWrite] = useState(0);
  const [open, setOpen] = useState(false);
  const stage = player.preview ? 3 : player.i;
  const steps = ['開始', 'Task 2 が停止', 'Task 2 を再試行', '全タスク完了'];
  return (
    <Diagram title="③ PDF 1,000件を4タスクで分担">
      <div className="figure sheet">
        <ResourceTree
          label="ジョブの定義と各日の実行"
          items={[
            {
              id: 'job',
              icon: <Art name="job" />,
              label: 'Job　nightly-index',
              children: [
                { id: 'mon', label: '月曜 02:00　Execution' },
                { id: 'tue', label: '火曜 02:00　Execution' },
              ],
            },
          ]}
          annotation={({ id }) =>
            id === 'job' ? 'tasks=4　max-retries=2' : id === 'mon' ? '完了 ✓' : steps[stage]
          }
        />
        <div className="w2-bound">
          <b>火曜の実行　各250件</b>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="w2-task">
              <b>Task {i}</b>
              <span>
                {i * 250 + 1}〜{(i + 1) * 250}
              </span>
              <div className="w2-rail">
                <Bar end={i === 2 ? 20 : stage ? 50 : 16} tone={i === 2 && stage > 0 ? 'fail' : ''} />
                {i === 2 && stage > 0 && (
                  <>
                    <span className="w2-failure">×</span>
                    <Bar start={50} end={stage === 2 ? 75 : 100} tone={stage === 1 ? 'pending' : ''} />
                  </>
                )}
              </div>
              <b>
                {i === 2 ? ['処理中', '× 503番', '再試行', '✓ 完了'][stage] : stage ? '✓ 完了' : '処理中'}
              </b>
              {i === 2 && (
                <button className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
                  ↳ 501番から再試行　{open ? '閉じる' : '保存先を見る'}
                </button>
              )}
            </div>
          ))}
          <small>{stage > 0 ? '初回 501・502番 ✓　503番 ×　再試行 501〜750番' : '4タスクを並列実行'}</small>
        </div>
        {open && (
          <div className="w2-save">
            <ObjectLabel art="bucket">保存先　再試行後の比較</ObjectLabel>
            <ChoiceGroup
              label="保存方法"
              choices={['追記', '同じ PDF ID で更新']}
              value={write}
              onChange={setWrite}
            />
            <table>
              <thead>
                <tr>
                  <th>PDF</th>
                  <th>501</th>
                  <th>502</th>
                  <th>503</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>初回</th>
                  <td>●</td>
                  <td>●</td>
                  <td>×</td>
                </tr>
                <tr>
                  <th>再試行</th>
                  <td>●</td>
                  <td>●</td>
                  <td>●</td>
                </tr>
                <tr>
                  <th>保存結果</th>
                  <td>{write ? '●' : '●●'}</td>
                  <td>{write ? '●' : '●●'}</td>
                  <td>●</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
        {player.preview && <small>再生前は完了時の記録を表示</small>}
        <Playback player={player} label={steps[stage]} />
      </div>
      <Disclosure title="どの PDF を担当するかは誰が決める？">
        <p>
          Cloud Run が各タスクに渡す番号 <code>CLOUD_RUN_TASK_INDEX</code>{' '}
          を使い、アプリが範囲を計算します。番号が2なら 250 × 2 ＋ 1
          で501番から750番まで。再試行でも番号は同じです。上限2回なら初回を含めて最大3回試せます。
        </p>
      </Disclosure>
    </Diagram>
  );
}

export function Week2ServiceVsJobViz() {
  return (
    <>
      <Response />
      <Batch />
    </>
  );
}

function Traffic({ hidden }: { hidden: boolean }) {
  const [mode, setMode] = useState(0);
  const [scenario, setScenario] = useState(0);
  const [logs, setLogs] = useState(false);
  const rollback = mode === 2;
  const player = usePlayback(10, 2, hidden || !rollback);
  const t = player.position;
  const denied = scenario === 2,
    cold = scenario === 3;
  const tag = scenario === 1 || scenario === 4;
  const error = scenario === 4 || rollback;
  const pct = !cold && (mode === 1 || (rollback && t < 6)) ? 10 : 0;
  const inFlight = rollback && !cold && !denied;
  const dest = denied ? 0 : tag || pct > 0 ? 2 : 1;
  const code = denied ? 403 : dest === 2 && error ? 500 : 200;
  const url = tag ? 'ver2 タグ URL' : '通常 URL';
  const phase = t < 2 ? '指示前' : t < 6 ? '配分変更中' : '反映後';
  const rows = [
    ['通常 A', 0, 10, 'R2', 500],
    ['通常 B', 6, 8, 'R1', 200],
    ['ver2', 6, 9, 'R2', 500],
  ] as const;
  return (
    <Diagram title="④ 検索はどの版に届く？">
      <ChoiceGroup
        label="通常 URL の配分"
        choices={['R2 を0%で配備', 'R2 に10%', 'R1 に切り戻す']}
        value={mode}
        onChange={(i) => {
          setMode(i);
          player.reset(0);
          if (i === 2) setScenario(0);
        }}
      />
      <ScenarioSelect
        label="観察する検索"
        choices={[
          '通常 URL の検索',
          'ver2 タグ URL の検索',
          'Invoker なし',
          '新版が $PORT を開かない',
          'ver2 で不正な DB 設定',
        ]}
        value={scenario}
        onChange={(i) => {
          setScenario(i);
          player.reset(0);
        }}
      />
      <div className="figure sheet">
        <div className="w2-route">
          <ObjectLabel art="portal">利用者　{url}</ObjectLabel>
          <div className="w2-pair">
            <Arrow>検索</Arrow>
            <Arrow kind="up">{code}</Arrow>
          </div>
          <div className="w2-return">
            <div className="w2-bound">
              <ObjectLabel art="policy">
                入口プロキシ　Invoker <Status value={denied ? 'stop' : 'pass'} />
              </ObjectLabel>
            </div>
            <div className="w2-pair">
              <div>
                <Arrow kind={denied ? 'cut' : ''}>通常 URL</Arrow>
                <RatioBar labels={['R1', 'R2']} second={pct} />
              </div>
              <Arrow kind={denied || cold ? 'cut' : tag ? 'active' : ''}>ver2 URL</Arrow>
            </div>
            <svg className="w2-lines" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
              <path d="M25 0V32" className={denied ? 'off' : ''} />
              <path d="M25 0V12H64V32" className={pct && !denied ? '' : 'off'} />
              <path d="M75 0V32" className={cold || denied ? 'off' : ''} />
            </svg>
            <div className="w2-pair">
              {[1, 2].map((n) => (
                <div key={n} className="w2-rev" data-lit={dest === n || (inFlight && (n === 2 || t >= 6))}>
                  <b>R{n}</b>
                  <div>{cold && n === 2 ? '$PORT 閉鎖 ×' : '$PORT 待受 ✓'}</div>
                  <strong>{cold && n === 2 ? 'Not Ready' : 'Ready ✓'}</strong>
                  <div>
                    {dest === n
                      ? '▼ ' + (inFlight ? '新規' : '検索') + ' → ' + code
                      : inFlight
                        ? ''
                        : '未到達'}
                  </div>
                  {inFlight &&
                    rows
                      .filter((r) => r[3] === 'R' + n && t >= r[1])
                      .map(([name, , finish, rev, status]) => (
                        <div key={name}>
                          {name}　{t >= finish ? status : rev + ' 処理中'}
                        </div>
                      ))}
                </div>
              ))}
            </div>
            {!denied && (
              <div className="w2-back" data-from={dest}>
                <span>
                  応答
                  <br />
                  {code}
                </span>
              </div>
            )}
          </div>
        </div>
        {cold && <p>新版は起動できず、通常 URL は R1 のままです。新版への切替は始まりません。</p>}
        {inFlight && (
          <div className="w2-clock">
            <b>切り戻しの例　{phase}　R2 は業務エラー</b>
            <div className="w2-ticks w2-events">
              <span>0秒</span>
              <span>2秒 R1=100% 指示</span>
              <span>6秒 反映</span>
              <span>10秒</span>
            </div>
            {rows.map(([name, start, end, rev, status]) => (
              <Track key={name} label={name + ' ' + rev}>
                <Bar start={start * 10} end={end * 10} tone={status === 500 ? 'fail' : ''} />
                <em style={{ left: '20%' }} />
                <em style={{ left: '60%' }} />
                <em className="now" style={{ left: t * 10 + '%' }} />
              </Track>
            ))}
          </div>
        )}
        <button className="link" onClick={() => setLogs(true)}>
          検索の記録を見る
        </button>
        {inFlight && <Playback player={player} label={phase} />}
      </div>
      {logs && (
        <Modal title="入口のリクエストログ（例）" onClose={() => setLogs(false)}>
          <Inspector
            fields={[
              { label: '観察中の1件', value: url },
              { label: '受付', value: rollback ? t.toFixed(1) + ' 秒' : '09:00:00' },
              { label: 'revision', value: dest ? 'R' + dest : '未到達' },
              { label: 'HTTP 応答', value: code },
            ]}
          />
          {inFlight &&
            rows.map(([name, start, end, rev, status]) => (
              <p key={name}>
                {name}　
                {t < start
                  ? '未受付'
                  : start + '秒受付 → ' + rev + ' → ' + (t < end ? '処理中' : end + '秒 ' + status)}
              </p>
            ))}
        </Modal>
      )}
      <Disclosure title="通常 URL が90対10のとき">
        <p>
          ここでは10%側の R2
          に届いた1件を表示します。配分は多数の要求に対する割合で、10件ごとに必ず1件という順序はありません。ver2
          のタグを残すと、通常配分が0%でもタグ URL から R2 に届きます。
        </p>
      </Disclosure>
    </Diagram>
  );
}

function Database() {
  const [schema, setSchema] = useState(1);
  const [version, setVersion] = useState(0);
  const exists = [schema !== 2, schema !== 0];
  return (
    <Diagram title="⑤ 切り戻した版はタイトルを読める？">
      <ChoiceGroup
        label="データベースの変更"
        choices={['旧列のみ', '新列を追加・両方に書く', '旧列を削除']}
        value={schema}
        onChange={setSchema}
      />
      <ChoiceGroup
        label="通常 URL の宛先"
        choices={['R1 に戻す', 'R2 に送る']}
        value={version}
        onChange={setVersion}
      />
      <div className="figure sheet">
        <table>
          <thead>
            <tr>
              <th>
                <ObjectLabel art="sql">DB</ObjectLabel>
              </th>
              {exists.map((ok, i) => (
                <th key={i}>
                  <div className="w2-rev" data-lit={version === i}>
                    R{i + 1}　{version === i ? 100 : 0}%
                  </div>
                  <Arrow kind={ok ? '' : 'cut'}>参照</Arrow>
                </th>
              ))}
            </tr>
            <tr>
              <th>ID</th>
              {['old_title', 'new_title'].map((name, i) => (
                <th key={name}>{exists[i] ? name : <s>{name}</s>}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {['返品手続き', '配送案内'].map((name, i) => (
              <tr key={name}>
                <td>00{i + 1}</td>
                {exists.map((ok, j) => (
                  <td key={j}>{ok ? name : '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Insight
        title={'R' + (version + 1) + '　' + (exists[version] ? '200　検索結果あり' : '500　参照先の列なし')}
      >
        {schema === 1
          ? '既存のタイトルを新列にもコピーし、更新時にはアプリが両列に同じ内容を書き込みます。'
          : '配分を変えてもデータベースの列は変わりません。'}
      </Insight>
    </Diagram>
  );
}

export function Week2RevisionTrafficViz({ hidden }: { hidden: boolean }) {
  return (
    <>
      <Traffic hidden={hidden} />
      <Database />
    </>
  );
}

function Startup() {
  const cases = [
    ['対策なし', 1, 2.8],
    ['軽量化', 0.6, 1.8],
    ['起動時 CPU ブースト', 1, 1.2],
    ['最小1台・待機中', 0, 0],
    ['最小1台・追加の2台目', 1, 2.8],
  ] as const;
  return (
    <Diagram title="⑥ 朝9時の最初の検索で、何秒待つ？">
      <div className="figure sheet">
        <div className="w2-key">
          <span>起動準備</span>
          <span>初期化</span>
          <span>検索 0.2秒</span>
        </div>
        <div className="w2-clock">
          <div className="w2-ticks">
            <span>9:00</span>
            <span>＋2秒</span>
            <span>＋4秒</span>
          </div>
          {cases.map(([name, boot, init], i) => (
            <div key={name}>
              <div className="w2-row">
                <b>{name}</b>
                <span>{(boot + init + 0.2).toFixed(1)} 秒</span>
              </div>
              <Track
                label={
                  i === 3 ? (
                    <span className="w2-idle">
                      <Art name="server" />
                      <Art name="billing" />
                      <span>夜間課金</span>
                    </span>
                  ) : i === 4 ? (
                    '夜間 1台'
                  ) : (
                    '夜間 0台'
                  )
                }
              >
                {i === 3 && <Bar start={-30} end={0} tone="idle" />}
                <Bar end={boot * 25} tone="stripe" />
                <Bar start={boot * 25} end={(boot + init) * 25} tone="dark" />
                <Bar start={(boot + init) * 25} end={(boot + init + 0.2) * 25} />
              </Track>
            </div>
          ))}
        </div>
        <small>起動時間は比較用の例。夜間は縮尺を省略。</small>
      </div>
      <Disclosure title="起動時の CPU と待機中の費用">
        <p>
          1台目の処理枠が埋まると、追加のインスタンスが必要になることがあります。起動時 CPU ブーストは初期化で
          CPU を多く使うときに有効です。増えた CPU
          は起動中と起動後10秒間、課金対象になります。最小台数を1台にすると、検索がない夜間も待機分の料金がかかります。
        </p>
      </Disclosure>
    </Diagram>
  );
}

function Dots({ n }: { n: number }) {
  return (
    <span className="w2-dots" aria-hidden="true">
      {Array.from({ length: Math.ceil(n / 10) }, (_, i) => (
        <i key={i} style={{ width: Math.min(10, n - i * 10) }} />
      ))}
    </span>
  );
}

function Queue({ hidden }: { hidden: boolean }) {
  const [machines, setMachines] = useState(3);
  const [slots, setSlots] = useState(50);
  const [seconds, setSeconds] = useState(4);
  const [total, setTotal] = useState(200);
  const capacity = machines * slots;
  const deadline = 10;
  const batches = Array.from({ length: Math.ceil(total / capacity) }, (_, i) => ({
    start: i * seconds,
    count: Math.min(capacity, total - i * capacity),
  }));
  const last = Math.min(batches.length - 1, Math.floor((deadline - 1) / seconds));
  const end = Math.max(12, (last + 1) * seconds);
  const player = usePlayback(end, 1, hidden);
  const t = player.position;
  let waiting = 0,
    busy = 0,
    done = 0,
    rejected = 0;
  for (const { start, count } of batches) {
    if (start >= deadline && t >= deadline) rejected += count;
    else if (t < start) waiting += count;
    else if (t < start + seconds) busy += count;
    else done += count;
  }
  function change(set: (n: number) => void) {
    return (n: number) => {
      player.reset(0);
      set(n);
    };
  }
  const percent = (s: number) => (s / end) * 100;
  return (
    <Diagram title="⑦ 同時に届いた検索と空き枠">
      <ChoiceGroup
        label="1件の処理時間"
        choices={['1件4秒', '1件12秒']}
        value={[4, 12].indexOf(seconds)}
        onChange={(i) => change(setSeconds)(i ? 12 : 4)}
      />
      <Disclosure title="条件を変えて試す">
        <div className="w2-controls">
          <RangeControl
            label="最大台数"
            min={1}
            max={6}
            unit="台"
            value={machines}
            onChange={change(setMachines)}
          />
          <RangeControl
            label="1台の同時処理上限"
            min={10}
            max={80}
            unit="件"
            value={slots}
            onChange={change(setSlots)}
          />
          <RangeControl
            label="1件の処理時間"
            min={1}
            max={15}
            unit="秒"
            value={seconds}
            onChange={change(setSeconds)}
          />
          <RangeControl
            label="同時到着"
            min={10}
            max={300}
            unit="件"
            value={total}
            onChange={change(setTotal)}
          />
        </div>
      </Disclosure>
      <div className="figure sheet">
        <b>
          到着 {total}件　最大 {machines}台（1台 {slots}枠）　1件 {seconds}秒　
          <span className="w2-dot-sample" aria-hidden="true" />
          ＝10件
        </b>
        <div className="w2-bound">
          待機中 {waiting}件<Dots n={waiting} />
        </div>
        <div className="w2-distribute">
          空いた枠へ
          <div>
            {Array.from({ length: Math.min(machines, 3) }, (_, i) => (
              <Arrow key={i} />
            ))}
          </div>
        </div>
        <div
          className="w2-machines"
          style={{ gridTemplateColumns: `repeat(${Math.min(machines, 3)},minmax(0,1fr))` }}
        >
          {Array.from({ length: machines }, (_, i) => {
            const n = Math.min(slots, Math.max(0, busy - i * slots));
            return (
              <div className="w2-rev" key={i}>
                <Art name="server" />
                {i + 1}号機
                <Dots n={n} />
                <b>
                  {n} / {slots}
                </b>
              </div>
            );
          })}
        </div>
        <div className="w2-counts">
          {['待機中', '処理中', '完了', '429'].map((label, i) => (
            <div key={label}>
              {label}
              <br />
              <b>{[waiting, busy, done, rejected][i]}件</b>
            </div>
          ))}
        </div>
        <div className="w2-clock">
          <div className="w2-ticks w2-deadline">
            <span>0秒</span>
            <b style={{ left: percent(deadline) + '%' }}>期限 10秒</b>
            <span>{end}秒</span>
          </div>
          {batches.slice(0, last + 2).map(({ start, count }, i) => {
            const lost = start >= deadline;
            return (
              <Track key={i} label={lost ? total - i * capacity + '件 ×' : count + '件'}>
                <Bar end={percent(Math.min(start, deadline))} tone="pending" />
                {!lost && <Bar start={percent(start)} end={percent(start + seconds)} />}
                <em style={{ left: percent(deadline) + '%' }} />
                <em className="now" style={{ left: percent(t) + '%' }} />
              </Track>
            );
          })}
        </div>
        <div className="w2-key w2-queue-key" aria-label="凡例">
          <span>待機</span>
          <span>処理中</span>
          <span>待機期限（10秒）</span>
          <span>現在時刻</span>
          <span>× 429（期限切れ）</span>
        </div>
        <Playback player={player} label={busy + '件処理中'} />
      </div>
      <Disclosure title="この例の前提と実際の待機期限">
        <p>
          最大台数まで起動済みで、各要求の処理時間は同じとします。ここでは10秒ちょうどに空いた枠には入れません。処理を始めた要求には待機期限は適用されません。
        </p>
        <p>
          実際の待機期限は10秒と平均起動時間の3.5倍のうち長い方です。一時的に最大台数を超えて起動することもあります。
        </p>
      </Disclosure>
    </Diagram>
  );
}

function Scope() {
  const [setting, setSetting] = useState(0);
  const changes = [
    'トラフィック配分',
    '環境変数',
    '同時実行数',
    'サービスの最大台数',
    'リビジョンの最大台数',
    '同じリージョンで負荷が増加',
  ];
  const flags = [
    '--to-revisions',
    '--update-env-vars',
    '--concurrency',
    '--max',
    '--max-instances',
    'リージョンのクォータ',
  ];
  const add = [1, 2, 4].includes(setting),
    full = setting === 5;
  return (
    <Diagram title="⑧ 設定を変えると、どこに影響する？">
      <ScenarioSelect label="変更する項目" choices={changes} value={setting} onChange={setSetting} />
      <div className="figure sheet">
        <ObjectLabel art="metrics">同じプロジェクト　asia-northeast1</ObjectLabel>
        <div className="w2-clock">
          <div>
            共有枠の使用率　vCPU {full ? 100 : 65}%　メモリ {full ? 95 : 48}%
          </div>
          <Track label="共有 vCPU">
            <Bar end={full ? 100 : 65} tone={full ? 'fail' : ''} />
          </Track>
          <Track label="メモリ">
            <Bar end={full ? 95 : 48} />
          </Track>
        </div>
        <ResourceTree
          label="サービスとリビジョン"
          items={[
            {
              id: 'search',
              icon: <Art name="server" />,
              label: '検索サービス',
              children: Array.from({ length: add ? 3 : 2 }, (_, i) => ({
                id: 'R' + (i + 1),
                label: 'R' + (i + 1),
              })),
            },
            {
              id: 'other',
              icon: <Art name="server" />,
              label: '通知サービス',
              children: [{ id: 'other1', label: 'R1' }],
            },
          ]}
          annotation={({ id }) => {
            if (id === 'search' || id === 'other')
              return (
                <div data-lit={full || (id === 'search' && !add)}>
                  {id === 'search' ? (
                    <>
                      サービス合計　最小 0台　最大 {setting === 3 ? '3 → 5' : '3'}台<br />
                      配分 {setting === 0 ? '90/10 → 50/50' : '90/10' + (add ? '/0' : '')}
                    </>
                  ) : (
                    'サービス合計　最小 0台　最大 2台'
                  )}
                  {full && <b style={{ display: 'block' }}>増台に必要な CPU 不足</b>}
                </div>
              );
            const fresh = id === 'R3';
            return (
              <div data-lit={fresh}>
                {fresh && <b>新規　</b>}設定{' '}
                {id === 'R1' || id === 'other1' ? 'v1' : fresh && setting === 1 ? 'v3' : 'v2'}　同時{' '}
                {fresh && setting === 2 ? 80 : 50}件<br />1 vCPU　512 MiB　版ごと 最小 0台　最大{' '}
                {id === 'other1' || (fresh && setting === 4) ? 2 : 3}台
              </div>
            );
          }}
        />
      </div>
      <Disclosure title="変更箇所とコマンドの対応">
        <Inspector
          fields={[
            { label: '変更項目', value: flags[setting] },
            { label: '検索サービスの版数', value: add ? '2 → 3' : '2 のまま' },
          ]}
        />
        <p>
          新しい版は通常の配分を0%にして追加する例です。サービスの最小台数を指定すると、トラフィックの割合に応じて各版に割り振られます。
        </p>
      </Disclosure>
    </Diagram>
  );
}

export function Week2ScalingViz({ hidden }: { hidden: boolean }) {
  return (
    <>
      <Startup />
      <Queue hidden={hidden} />
      <Scope />
    </>
  );
}

const digests = ['4a81' + 'de720c13'.repeat(7) + 'c44a', '9b72' + '4fb20a13'.repeat(7) + '8e91'];

function Images() {
  const [step, setStep] = useState(2);
  const [pin, setPin] = useState(0);
  const latest = step >= 2 ? 1 : 0;
  const third = pin ? 0 : 1;
  const images = [0, 0, third].slice(0, step === 0 ? 1 : step === 3 ? 3 : 2);
  return (
    <Diagram title="⑨ タグを動かすと、どの版が変わる？">
      <ChoiceGroup
        label="配備の段階"
        choices={['A を配備', '環境変数を変更', 'B を push', '再配備']}
        value={step}
        onChange={setStep}
      />
      {step === 3 && (
        <ChoiceGroup
          label="再配備時の指定"
          choices={[':latest を指定', 'A の指紋を指定']}
          value={pin}
          onChange={setPin}
        />
      )}
      <div className="figure sheet">
        <ObjectLabel art="registry">Artifact Registry</ObjectLabel>
        <div className="w2-pair">
          {['A', 'B'].map((name, i) => (
            <div key={name} className="w2-image">
              <div>{latest === i && <b>:latest ↓</b>}</div>
              {i <= latest ? (
                <>
                  <Art name="image" />
                  <strong>イメージ {name}</strong>
                  <code>@sha256:{digests[i].slice(0, 4)}…</code>
                </>
              ) : (
                'B は未登録'
              )}
            </div>
          ))}
        </div>
        <svg className="w2-lines w2-wide" viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true">
          {images.map((img, i) => (
            <path key={i} d={`M${img ? 75 : 25} 0V22H${((i + 0.5) * 100) / 3}V48`} />
          ))}
        </svg>
        <div className="w2-run w2-wide">
          {images.map((img, i) => (
            <div key={i}>
              <b>▼ {img ? 'B' : 'A'}</b>
              <Revision n={i + 1} count={i === 0 ? 2 : 1}>
                {i === 1 && <b>ver2 URL → R2</b>}
              </Revision>
            </div>
          ))}
        </div>
        <div className="w2-pair w2-narrow">
          {[0, 1].map((img) => (
            <div key={img}>
              {images.map(
                (v, i) =>
                  v === img && (
                    <div className="w2-leaf" key={i}>
                      <Revision n={i + 1} count={i === 0 ? 2 : 1}>
                        {i === 1 && <b>ver2 URL → R2</b>}
                      </Revision>
                    </div>
                  ),
              )}
            </div>
          ))}
        </div>
        <ObjectLabel art="server">Cloud Run　{images.length}リビジョン</ObjectLabel>
      </div>
      <Disclosure title="各版のイメージ URI と環境変数（例）">
        <Inspector
          fields={images.map((img, i) => ({
            label: 'R' + (i + 1) + '　APP_VERSION=v' + (i === 0 ? 1 : 2),
            value: (
              <code className="w2-uri">
                asia-northeast1-docker.pkg.dev/shared-build/apps/manual@sha256:{digests[img]}
              </code>
            ),
          }))}
        />
        <p>再配備では新しい版名 R3 を明示し、環境変数は v2 のままにします。</p>
        <Analogy>
          倉庫の「最新版」という札を別の箱に付け替えても、配備時の控えに記録した
          <TermLink id="tag-vs-digest">指紋</TermLink>は変わりません。Cloud Run
          は配備時にイメージを取り込みます。
        </Analogy>
      </Disclosure>
    </Diagram>
  );
}

const access = [
  ['ビルド SA', 'ソース用 GCS', '読む', 'roles/storage.objectViewer', 'storage.objects.get'],
  ['ビルド SA', 'Cloud Logging', 'ログを書く', 'roles/logging.logWriter', 'logging.logEntries.create'],
  [
    'ビルド SA',
    'Artifact Registry',
    'push',
    'roles/artifactregistry.writer',
    'artifactregistry.repositories.uploadArtifacts',
  ],
  [
    '配備担当者',
    'Artifact Registry',
    '参照',
    'roles/artifactregistry.reader',
    'artifactregistry.repositories.downloadArtifacts',
  ],
  ['配備担当者', '実行時 SA', 'actAs', 'roles/iam.serviceAccountUser', 'iam.serviceAccounts.actAs'],
  ['配備担当者', 'Cloud Run', '配備', 'roles/run.developer', 'run.services.update'],
  [
    'Cloud Run サービスエージェント',
    'Artifact Registry',
    'pull',
    'roles/artifactregistry.reader',
    'artifactregistry.repositories.downloadArtifacts',
  ],
  ['実行時 SA', '業務用 GCS', '読む', 'roles/storage.objectViewer', 'storage.objects.get'],
];

function Permissions() {
  const [scenario, setScenario] = useState(0);
  const [extra, setExtra] = useState(false);
  const [detail, setDetail] = useState<number | null>(null);
  const stop = [Infinity, 2, 4, 3, 6, 7][scenario];
  const player = useExamplePlayback(Math.min(16, (stop + 1) * 2), detail !== null);
  const { preview } = player;
  const current = Math.min(stop, player.i);
  function edge(i: number, area: string, up = false) {
    const result: Verdict =
      i > stop || (!preview && i > current) ? 'unreached' : i === stop ? 'stop' : 'pass';
    return (
      <div
        style={{ gridArea: area }}
        className={
          'w2-edge ' +
          (i < 2 ? 'w2-source ' : i === 2 ? 'w2-publish ' : i === 3 || i === 6 ? 'w2-bridge ' : '') +
          (up ? 'reverse' : '')
        }
        data-state={result}
        data-lit={!preview && i === current}
      >
        <button className="link" onClick={() => setDetail(i)} aria-label={access[i].slice(0, 3).join(' ')}>
          {access[i][2]}
        </button>
        <Status value={result} />
      </div>
    );
  }
  return (
    <Diagram title="⑩ 共有プロジェクトのイメージを本番に配備">
      <ScenarioSelect
        label="権限の条件"
        choices={[
          'すべての権限あり',
          'ビルド SA に Writer なし',
          '担当者に actAs なし',
          '担当者に Reader なし',
          'サービスエージェントに Reader なし',
          '実行時 SA にデータ権限なし',
        ]}
        value={scenario}
        onChange={(i) => {
          setScenario(i);
          setExtra(false);
          player.reset();
        }}
      />
      {scenario === 4 && (
        <ChoiceGroup
          label="実行時 SA の追加権限"
          choices={['追加なし', '実行時 SA に Reader を付与']}
          value={Number(extra)}
          onChange={(i) => setExtra(!!i)}
        />
      )}
      <div className="figure sheet">
        <div className="w2-iam">
          <strong style={{ gridArea: 'shared' }}>共有ビルドプロジェクト</strong>
          <FlowNode area="src" art="bucket" label="ソース用 GCS">
            コード
          </FlowNode>
          <FlowNode area="log" art="audit" label="Cloud Logging">
            ビルドログ
          </FlowNode>
          {edge(0, 'read', true)}
          {edge(1, 'write', true)}
          <FlowNode area="build" art="build" label="ビルド SA">
            サービス アカウント
          </FlowNode>
          {edge(2, 'push')}
          <FlowNode area="repo" art="registry" label="Artifact Registry">
            共有リポジトリ
          </FlowNode>
          {edge(3, 'check', true)}
          {edge(6, 'pull', true)}
          <strong style={{ gridArea: 'prod' }}>本番プロジェクト</strong>
          <FlowNode area="person" art="laptop" label="配備担当者">
            デプロイ用 ID
          </FlowNode>
          <FlowNode area="agent" art="identity" label="Cloud Run">
            サービスエージェント
          </FlowNode>
          <div className="w2-split" aria-hidden="true" />
          {edge(5, 'deploy')}
          {edge(4, 'act')}
          <FlowNode area="run" art="server" label="Cloud Run">
            {!preview && current < stop && current < 7
              ? '配備前・処理中'
              : stop < 7
                ? '配備未完了'
                : '配備済み'}
          </FlowNode>
          <div className="w2-account">{stop < 7 || (!preview && current < 7) ? '未使用' : '使用'}</div>
          <FlowNode area="sa" art="badge" label="実行時 SA">
            {extra ? 'Reader 追加済み' : 'アプリの ID'}
          </FlowNode>
          {edge(7, 'data')}
          <FlowNode area="gcs" art="bucket" label="業務用 GCS">
            起動後のデータ
          </FlowNode>
        </div>
        <Playback player={player} label={access[current][2]} />
      </div>
      <Insight
        title={
          preview
            ? stop === Infinity
              ? '業務データの読み取りまで許可'
              : access[stop][0] + ' の「' + access[stop][2] + '」で停止'
            : access[current].slice(0, 3).join('　')
        }
      >
        {extra
          ? '共有リポジトリから取り込むのは本番のサービスエージェントです。実行時 SA に Reader を付けても、取り込み権限は変わりません。'
          : '線の操作名を選ぶと、その操作に必要な権限と付与先を確認できます。'}
      </Insight>
      {detail !== null && (
        <Modal title={access[detail][2] + ' 権限の確認'} onClose={() => setDetail(null)}>
          <Inspector
            fields={['主体', '対象', '操作', 'ロールの例', '必要な権限の例'].map((label, i) => ({
              label,
              value: access[detail][i],
            }))}
          />
          <p>
            本番プロジェクト番号が 123456789012 の場合、Cloud Run サービスエージェントは{' '}
            <code>service-123456789012@serverless-robot-prod.iam.gserviceaccount.com</code> です。
          </p>
        </Modal>
      )}
      <Disclosure title="この図の読み方">
        <p>
          <GuidedText text="SA はサービス アカウントです。actAs は担当者が実行時 SA をアプリに割り当てる操作です。矢印は権限を使う主体から操作対象に向かいます。再生順は権限を確認する一例です。担当者とサービスエージェントの Reader は共有側の Artifact Registry リポジトリに付与します。" />
        </p>
      </Disclosure>
    </Diagram>
  );
}

export function Week2RegistryViz() {
  return (
    <>
      <Images />
      <Permissions />
    </>
  );
}
