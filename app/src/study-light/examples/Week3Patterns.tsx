import { useState } from 'react';
import { CodeBlock, Disclosure } from '../ui';
import { Arrow, Box, Mark, Plot, Switch } from './StudyPlot';

export function Week3OverviewMap() {
  const route = useState(0);
  const night = route[0] === 1;
  const desc = night
    ? '毎晩2時、Cloud Scheduler が起動 API を呼ぶ。ジョブが本文を保存し、検証後に Firestore の公開版を更新する。'
    : '利用者から受付へ。Firestore から公開版を読み、依頼42に世代を写して Cloud Tasks に登録。受付は利用者に202を返す。キューがワーカーを呼び、ワーカーは本文を読み結果を保存して204を返す。';
  return (
    <div className="study-plots">
      <p className="plot-intro">
        午前 1 時 59 分に届いた「依頼 42」が、午前 2 時の規約改訂をまたいでも食い違わない仕組みを 1 枚で追う。本文ファイルは Cloud Storage、どれを公開中かは Firestore で管理し、本文の版をここでは「世代101」「世代102」と呼ぶ。
      </p>
      <Plot
        height={414}
        question="誰が仕事を始め、何を残す？"
        controls={<Switch label="処理の起点" choices={['利用者の依頼', '毎晩の改訂']} state={route} />}
        description={desc}
        caption={
          night
            ? 'Cloud Scheduler が起動するのは、索引を作り直して終了するジョブです。先に新しい本文を保存し、検証が済んだら公開版を切り替えます。既にキューに入った依頼42の世代は動きません。'
            : '左列で依頼42を追います。受付はキューへの登録成功を確認して利用者に 202（受付済み）を返します。ワーカーが返す 204（成功、本文なし）の宛先はキューです。右列には公開版・本文・回答が別々に残ります。'
        }
      >
        <Box
          x={6}
          y={8}
          w={140}
          label={night ? 'Cloud Scheduler' : '利用者'}
          detail={night ? '毎日 02:00 JST' : '依頼 42'}
          h={48}
        />
        <Box
          x={6}
          y={105}
          w={140}
          label={night ? '起動 API' : '受付サービス'}
          detail={night ? 'jobs.run' : 'Cloud Run'}
          h={48}
        />
        <Box
          x={6}
          y={207}
          w={140}
          label={night ? '索引更新ジョブ' : 'Cloud Tasks'}
          detail={night ? 'Cloud Run' : 'キュー／42・世代101'}
          h={48}
          tone="green"
        />
        <Box
          x={196}
          y={105}
          w={138}
          h={48}
          label="Firestore"
          detail={night ? '公開版 → 102' : '公開版 → 101'}
        />
        <Box
          x={196}
          y={207}
          w={138}
          h={48}
          label="Cloud Storage"
          detail={night ? '世代102・30日' : '世代101・14日'}
        />
        <Arrow d="M36 56 V105" />
        <Mark x={41} y={85} small align="start">
          {night ? '① 起動依頼' : '① 質問'}
        </Mark>
        <Arrow d="M36 153 V207" />
        <Mark x={43} y={185} small align="start">
          {night ? '② 起動' : '③ 登録'}
        </Mark>
        {night ? (
          <>
            <Arrow d="M146 230H196" />
            <Mark x={171} y={218} small>
              ③保存
            </Mark>
            <Arrow d="M105 207 V195 H185 V136 H196" tone="green" />
            <Mark x={145} y={169} small>
              ④ 検証後
            </Mark>
            <Mark x={145} y={186} small>
              公開
            </Mark>
            <Arrow d="M146 339H196" tone="muted" />
            <Box x={6} y={313} w={140} label="Cloud Tasks" detail="キュー／42・世代101" h={48} tone="muted" />
            <Box x={196} y={313} w={138} h={48} label="Cloud Storage" detail="世代101・14日" tone="muted" />
            <Mark x={170} y={392} small>
              受付済みの依頼が指す旧版
            </Mark>
          </>
        ) : (
          <>
            <Arrow d="M196 133H146" />
            <Mark x={171} y={121} small>
              ②版
            </Mark>
            <Arrow d="M119 207V153" dashed tone="ink" />
            <Mark x={127} y={186} align="start" small>
              ④成功
            </Mark>
            <Arrow d="M119 105V56" dashed tone="ink" />
            <Mark x={126} y={85} align="start" small>
              ⑤202
            </Mark>
            <Box x={6} y={313} w={140} h={48} label="ワーカー" detail="Cloud Run サービス" tone="green" />
            <Box x={196} y={313} w={138} h={48} label="Firestore" detail="回答 42・14日" />
            <Arrow d="M36 255V313" />
            <Mark x={42} y={282} small align="start">
              配信 42
            </Mark>
            <Arrow d="M119 313V255" dashed tone="ink" />
            <Mark x={126} y={282} small align="start">
              204
            </Mark>
            <Arrow d="M317 255V297H135V313" />
            <Mark x={249} y={286} small>
              101 の本文を取得
            </Mark>
            <Arrow d="M146 343H196" />
            <Mark x={171} y={333} small>
              保存
            </Mark>
            <Mark x={170} y={392} small>
              実線は依頼・データ、破線は応答
            </Mark>
          </>
        )}
      </Plot>
      <p className="plot-intro">
        処理の流れが掴めたら、各サービスで「どこに設定を置くと、どの範囲に適用されるか（親と子の階層）」も 1 枚で確認しておく。
      </p>
      <Plot
        question="どこで設定を変えると、どこまで影響する？"
        height={308}
        description="バケットが同名の二世代を含む。Firestore のデータベースに二つのコレクションがあり、それぞれ別の文書を含む。キューはタスク42と43を含む。"
        caption="枠の内側が管理対象です。キューの再試行設定は 42 と 43 の両方に適用されます。公開版の文書を更新しても、隣の回答文書は書き換わりません。"
      >
        {['Cloud Storage　バケット', 'Firestore　データベース', 'Cloud Tasks　キュー'].map((s, i) => (
          <g key={s}>
            <rect x={5} y={6 + i * 100} width={330} height={92} rx={10} stroke="var(--green)" fill="white" />
            <Mark x={170} y={29 + i * 100}>
              {s}
            </Mark>
            {[0, 1].map((j) => (
              <Box
                key={j}
                x={14 + 160 * j}
                y={39 + i * 100}
                w={152}
                h={50}
                tone="green"
                label={
                  [
                    ['manual.json', 'manual.json'],
                    ['pointers', 'answers'],
                    ['タスク 42', 'タスク 43'],
                  ][i][j]
                }
                detail={
                  [
                    ['世代101', '世代102'],
                    ['文書 active_snapshot', '文書 42'],
                    ['世代101', '世代102'],
                  ][i][j]
                }
              />
            ))}
          </g>
        ))}
      </Plot>
    </div>
  );
}

export function StorageVersioningViz() {
  const stage = useState(0);
  const i = stage[0];
  const next = i > 0,
    published = i === 2;
  return (
    <div className="study-plots">
      <p className="plot-intro">
        同じファイル名 <code>manual.json</code> に 30 日版を上書きした瞬間、読み方によって参照先がどう分かれるかを比べる。
      </p>
      <Plot
        height={317}
        question="30日版を保存した直後、どの矢印が動く？"
        controls={
          <Switch label="改訂の進み具合" choices={['受付時', '上書き後', '検証・公開後']} state={stage} />
        }
        description={`名前は世代${next ? 102 : 101}、公開版は${published ? 102 : 101}、受付済みの42は常に101を指す。`}
        caption={
          [
            '版管理を有効にしたバケットです。受付はこの時点の公開版を読み、ファイル名と世代番号を依頼42に写しました。',
            '名前だけの読み出しは、もう30日を返します。公開版が14日のままでも、名前だけで読んだ利用者には未検証の変更が見えてしまいます。',
            '公開後の新規依頼は30日。依頼42を再配信しても、残してある世代101を指定すれば14日のままです。',
          ][i]
        }
      >
        <Mark x={70} y={26}>
          読み方
        </Mark>
        <Mark x={268} y={26}>
          manual.json
        </Mark>
        {['名前だけ', '公開版', '依頼 42'].map((s, j) => {
          const changed = [next, published, false][j];
          return (
            <g key={s}>
              <Box
                x={6}
                y={47 + j * 91}
                w={126}
                h={54}
                label={s}
                detail={j === 0 ? '世代指定なし' : j === 1 ? 'Firestore' : '受付時に固定'}
              />
              <Arrow
                d={`M132 ${74 + j * 91} C171 ${74 + j * 91}, 173 ${(changed ? 226 : 78) + j * 16}, 204 ${(changed ? 226 : 78) + j * 16}`}
                tone={j === 2 ? 'ink' : 'green'}
                dashed={j === 2}
              />
            </g>
          );
        })}
        <Box
          x={205}
          y={58}
          w={129}
          h={72}
          label="世代 101"
          detail="返品期限 14日"
          tone={next ? 'ink' : 'green'}
        />
        <Box
          x={205}
          y={206}
          w={129}
          h={72}
          label={next ? '世代 102' : '未作成'}
          detail={next ? '返品期限 30日' : undefined}
          tone={next ? 'green' : 'muted'}
        />
        <Mark x={269} y={151} small>
          {next ? '非現行' : '現行'}
        </Mark>
        {next && (
          <Mark x={269} y={299} small>
            現行
          </Mark>
        )}
      </Plot>
      <Disclosure title="世代を固定しても読めなくなる条件を調べる">
        <p>
          同じ名前に 103、104 も保存したとき、101
          より新しい世代はいくつありますか。次の削除ルールでは、非現行の 101
          が削除対象になります。キューの滞留中や再試行中に消さないよう、必要期間も条件に加えます。
        </p>
        <CodeBlock
          text={JSON.stringify(
            { rule: [{ action: { type: 'Delete' }, condition: { isLive: false, numNewerVersions: 3 } }] },
            null,
            2,
          )}
        />
      </Disclosure>
    </div>
  );
}

export function FirestorePointerViz() {
  const scenario = useState(0);
  const i = scenario[0];
  return (
    <div className="study-plots">
      <p className="plot-intro">
        担当 A（通常改訂 r2）と担当 B（緊急修正 r3）がそれぞれ改訂ごとのファイル一覧（<code>manifest</code>）を Cloud Storage に用意し、同じ公開版 r1 から Firestore の公開ポインタを更新しようとしたとき、直前の読み直し有無で結果がどう変わるかを追う。
      </p>
      <Plot
        question="遅れて完成した古い原稿を、公開してよい？"
        height={382}
        controls={
          <Switch
            label="公開の条件"
            state={scenario}
            choices={['準備中', '無条件で更新', '読み直して判定']}
          />
        }
        description={
          [
            '二人が公開版 r1 から出発。Aはr2、Bはr3を準備。',
            'Bが先にr3を公開し、Aがr2で上書き。',
            'Bが先にr3を公開。Aがr3を読み、r2への更新を取りやめる。',
          ][i]
        }
        caption={
          [
            '改訂順は r1、r2、r3。AとBは、別々の場所に新版一式を保存します。先に検証を終えるのはBです。',
            '両方の原稿に不備がなくても、最後の書き込みで公開版が巻き戻ります。保存時刻は、内容の新しさを保証しません。',
            '公開直前にトランザクションで現行の改訂番号を読み、候補の方が新しい場合だけ公開します。途中で競合したら再判定します。',
          ][i]
        }
      >
        {['担当 A', '公開版の文書', '担当 B'].map((s, j) => (
          <g key={s}>
            <Mark x={46 + j * 124} y={24}>
              {s}
            </Mark>
            <path d={`M${46 + j * 124} 35v324`} stroke="#849e90" strokeDasharray="4 4" />
          </g>
        ))}
        <Box x={124} y={42} w={92} label="r1" />
        <Arrow d="M124 62H46V106" />
        <Arrow d="M216 62H294V106" />
        <Box x={6} y={106} w={80} label="r2 準備" />
        <Box x={254} y={106} w={80} label="r3 準備" />
        {i > 0 && (
          <>
            <Arrow d="M294 146V184H216" />
            <Mark x={258} y={173} small>
              先に公開
            </Mark>
            <Box x={124} y={164} w={92} label="r3" tone="green" />
            {i === 1 ? (
              <>
                <Arrow d="M46 146V282H124" tone="bad" />
                <Mark x={85} y={269} small>
                  後で公開
                </Mark>
              </>
            ) : (
              <>
                <Arrow d="M170 204V233H46" dashed />
                <Mark x={100} y={222} small>
                  r3 を再読
                </Mark>
                <Mark x={52} y={263} tone="bad">
                  r2 ＜ r3
                </Mark>
                <Mark x={52} y={286} tone="bad">
                  更新中止
                </Mark>
              </>
            )}
          </>
        )}
        <Box x={124} y={262} w={92} label={['r1', 'r2', 'r3'][i]} tone={i === 1 ? 'bad' : 'green'} />
        <Arrow d="M170 302V331" />
        <Box x={73} y={331} w={194} label={'Storage　' + ['r1', 'r2', 'r3'][i] + '/manifest'} />
        <Mark x={318} y={315} small>
          時刻 ↓
        </Mark>
      </Plot>
    </div>
  );
}

export function CloudTasksIdempotencyViz() {
  const mode = useState(0);
  const i = mode[0],
    lost = i === 1,
    retry = i !== 0;
  const rows: [number, number, string][] = [
    [0, 1, '42 を登録'],
    [1, 0, '登録成功'],
    [1, 2, '42 を配信'],
    [2, 3, '回答を作成'],
    [3, 2, '保存成功'],
    [2, 1, lost ? '204 消失' : retry ? '500' : '204'],
  ];
  if (retry) rows.push([1, 2, '42 を再配信'], [2, 3, '同じ ID'], [3, 2, '作成済み'], [2, 1, '204']);
  return (
    <div className="study-plots">
      <p className="plot-intro">
        キューへの登録は 1 回だけなのに、なぜワーカーへ同じ依頼が 2 回届くのか。保存が終わった直後に応答が失われた場面を時間順にたどる。
      </p>
      <Plot
        height={468}
        question="保存のあと、応答だけが消えたら？"
        controls={<Switch label="初回の応答" state={mode} choices={['正常', '応答を失う', '500 を返す']} />}
        description={`受付からキューに一度登録。ワーカーが回答を保存し、${lost ? '204が届かず期限切れ' : retry ? '500を返す' : '204が届く'}。配信${retry ? 2 : 1}回、回答1件。`}
        caption={
          [
            '受付は登録成功を確認して利用者へ202を返せます。キューが仕事を終えるのは、ワーカーから成功の応答を受け取った時です。',
            'キューからは保存結果が見えません。期限内に成功を確認できず、再試行の余地があれば再配信します。2回目の新規作成は既存の回答と衝突し、内容を確認して204を返せます。',
            'ラボでは通信を切る代わりに、記録後に500を返します。失敗を知る時刻は違っても、同じ番号の作成をもう一度試す点は同じです。',
          ][i]
        }
      >
        {['受付', 'Tasks', 'ワーカー', 'Firestore'].map((s, j) => (
          <g key={s}>
            <Mark x={35 + 90 * j} y={22}>
              {s}
            </Mark>
            <path d={`M${35 + 90 * j} 32V418`} stroke="#87a393" strokeDasharray="3 3" />
          </g>
        ))}
        {rows.map(([a, b, s], j) => {
          const y = 60 + j * 38,
            x = 35 + a * 90,
            tx = 35 + b * 90;
          return (
            <g key={j}>
              <Arrow
                d={`M${x} ${y}H${lost && j === 5 ? tx + 25 : tx}`}
                dashed={a > b}
                tone={retry && j === 5 ? 'bad' : a > b ? 'ink' : 'green'}
              />
              <Mark x={(x + tx) / 2} y={y - 7} small>
                {s}
              </Mark>
              {lost && j === 5 && (
                <>
                  <Mark x={139} y={255} tone="bad">
                    ×
                  </Mark>
                  <Mark x={79} y={270} small tone="bad">
                    応答期限切れ
                  </Mark>
                </>
              )}
            </g>
          );
        })}
        <Mark x={44} y={126} small>
          利用者へ
        </Mark>
        <Mark x={44} y={145} tone="green">
          ← 202
        </Mark>
        <Box
          x={12}
          y={428}
          w={316}
          h={32}
          label={`登録 1件　　 配信 ${retry ? 2 : 1}回　　 回答 1件`}
          tone="green"
        />
      </Plot>
    </div>
  );
}

export function SchedulerIntegrationViz() {
  const mode = useState(0);
  const viaApi = mode[0] === 0;
  return (
    <div className="study-plots">
      <p className="plot-intro">
        「起動成功」と記録された直後なのに公開版が変わらない理由は、Cloud Scheduler が HTTP 応答を受け取る時点（黒い帯）と、実際の作業時間（緑の帯）がずれるためだ。起動 API（Google API 向けの OAuth 認証）と完了を待つ非公開サービス（宛先指定の OIDC 認証）で、10 分おきの実行がどう重なるかを比べる（どちらも処理は 18 分に設定済み）。
      </p>
      <Plot
        question="10分ごとの呼び出しで、18分の仕事は重なる？"
        height={340}
        controls={
          <Switch label="HTTP 応答を返す場所" choices={['起動 API', '完了を待つサービス']} state={mode} />
        }
        description={
          viaApi
            ? '起動APIはすぐ応答。0分と10分に開始したジョブは10分から18分まで重なる。'
            : '同じ定期設定のHTTP応答待ちは18分まで続く。10分の次回分はその間に開始されない。'
        }
        caption={
          viaApi
            ? 'この例ではジョブのタスクの制限時間を既定の10分から25分に延ばしています。起動 API は受付時点で応答するため、Cloud Scheduler から見れば最初の依頼は終了済みです。前のジョブがまだ動いていても次を起動できます。'
            : '比較用に、サービスが処理完了まで接続を保ち、双方のタイムアウトを20分以上に設定した例です。同じ Scheduler ジョブの通常の定期実行では、前の応答待ちの間は次の呼び出しを始めません。'
        }
      >
        <Box x={6} y={10} w={112} h={50} label="Scheduler" detail="10分ごと" />
        <Arrow d="M118 36H204" />
        <Mark x={161} y={26} small>
          {viaApi ? '受付で応答' : '完了で応答'}
        </Mark>
        <Box
          x={204}
          y={10}
          w={130}
          h={50}
          label={viaApi ? '起動 API' : 'サービス'}
          detail={viaApi ? 'jobs.run ／ OAuth' : 'run.app ／ OIDC'}
        />
        {[0, 10, 18, 28].map((m) => (
          <g key={m}>
            <Mark x={87 + 8 * m} y={92} small>
              {m}分
            </Mark>
            <path d={`M${87 + 8 * m} 103V300`} stroke="#8ba599" strokeDasharray="3 4" />
          </g>
        ))}
        <Mark x={40} y={137} small>
          応答待ち
        </Mark>
        <rect x={87} y={116} width={viaApi ? 5 : 144} height="28" rx="2" fill="var(--ink)" />
        {viaApi && <rect x={167} y={116} width="5" height="28" rx="2" fill="var(--ink)" />}
        <Mark x={40} y={201} small>
          処理 1
        </Mark>
        <rect x={87} y={177} width={144} height="36" rx="5" fill="var(--green)" />
        <Mark x={40} y={269} small>
          処理 2
        </Mark>
        {viaApi ? (
          <>
            <rect x={167} y={245} width={144} height="36" rx="5" fill="var(--green)" />
            <rect
              x={167}
              y={167}
              width={64}
              height={126}
              fill="#f9ca913f"
              stroke="var(--bad)"
              strokeDasharray="5 3"
            />
            <Mark x={199} y={319} tone="bad">
              重複 8分
            </Mark>
          </>
        ) : (
          <>
            <Mark x={167} y={269} tone="bad">
              ×
            </Mark>
            <Mark x={200} y={319} small>
              10分時点はまだ応答待ち
            </Mark>
          </>
        )}
      </Plot>
    </div>
  );
}
