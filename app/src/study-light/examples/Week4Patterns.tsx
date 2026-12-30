import { useState } from 'react';
import { AUTH_FOUNDATION_FILL_ITEMS } from '../../data/week04';
import { CodeBlock, Disclosure, FillInBlankQuiz } from '../ui';
import { Arrow, Box, Mark, Plot, Switch } from './StudyPlot';

export function Week4AuthAndOverviewMap() {
  const mode = useState(0);
  const entry = mode[0] === 1,
    read = mode[0] === 2;
  const result = [
    'ワーカーは依頼42の本文を取得。',
    '呼び出しが入口で拒否され、アプリは動きません。',
    'ワーカーは起動済み。本文の読み取りが拒否されます。',
  ][mode[0]];
  return (
    <div className="study-plots">
      <p className="plot-intro">
        同じ「403」でも、依頼 42 をワーカーへ運ぶ入口と、ワーカーが規約本文を読む保存先では権限を調べる相手（サービスアカウント＝プログラム用の身元）が違う。どちらの権限を外すとどこで止まるかを切り替え、ADC（ライブラリが認証情報を自動取得する仕組み）の働きも合わせて掴む。
      </p>
      <Plot
        question="どちらの権限を外すと、どこで止まる？"
        height={365}
        controls={
          <Switch label="外す権限" state={mode} choices={['両方許可', '呼び出しを外す', '読み取りを外す']} />
        }
        description={
          'Tasks のサービスエージェントが起動用 SA の ID トークンを用意。' +
          (entry ? '' : 'Cloud Run のワーカーは実行時 SA で Storage にアクセス。') +
          result
        }
        caption={
          result +
          [
            '\nCloud Tasks の裏でトークンを用意するのは Google 管理のサービスエージェント。入口で照合するのは、トークンに載った起動用 SA です。',
            '\n起動用 SA の Invoker とトークンの宛先を調べます。保存先の権限を増やしても、ここは通れません。',
            '\nアプリまで届いた証拠と、読み取り先が拒否した記録を探します。キューへ何番を返すかはアプリの実装次第です。',
          ][mode[0]]
        }
      >
        <Box x={6} y={10} w={143} h={54} label="Tasks の裏方" detail="サービスエージェント" />
        <Arrow d="M149 37H202" />
        <Mark x={175} y={26} small>
          発行
        </Mark>
        <Box x={202} y={10} w={132} h={54} label="ID トークン" detail="起動用 SA ／ OIDC" />
        <Arrow d="M268 64V112" />
        <Mark x={254} y={92} small align="end">
          依頼 42
        </Mark>
        <Box
          x={6}
          y={112}
          w={328}
          h={46}
          label={entry ? '× 403　呼び出し拒否' : '✓ 呼び出し許可'}
          detail="Cloud Run 入口 ／ run.invoker"
          tone={entry ? 'bad' : 'green'}
        />
        {!entry && <Arrow d="M72 158V198" />}
        <Box
          x={6}
          y={198}
          w={133}
          h={54}
          label="ワーカー"
          detail={entry ? '未到達' : '実行時 SA'}
          tone={entry ? 'muted' : 'ink'}
        />
        {!entry && (
          <>
            <Arrow d="M139 225H202" />
            <Mark x={170} y={214} small>
              ADC
            </Mark>
            <Arrow d="M268 252V301" />
          </>
        )}
        <Box
          x={202}
          y={198}
          w={132}
          h={54}
          label="OAuth"
          detail="アクセストークン"
          tone={entry ? 'muted' : 'ink'}
        />
        <Box
          x={6}
          y={301}
          w={328}
          h={50}
          label={entry ? '未到達' : read ? '× 403　読み取り拒否' : '✓ 本文 14日'}
          detail="Cloud Storage ／ storage.objects.get"
          tone={entry ? 'muted' : read ? 'bad' : 'green'}
        />
      </Plot>
      <p className="plot-intro">
        ここで第1〜3週に登場した自作 SA・Google 管理サービスエージェント・ADC・OIDC / OAuth の使い分けを 6 問で総確認しておく。
      </p>
      <FillInBlankQuiz
        storageKey="w04-p0-auth-foundation"
        items={AUTH_FOUNDATION_FILL_ITEMS}
        title="6問で確認する呼び出し元と宛先"
      />
      <p className="plot-intro">
        認証の 2 つの段階を固めたところで、第4週全体（第13〜16話）の地図を俯瞰する。Cloud Build で作ったコンテナイメージを Artifact Registry（<code>@sha256</code>）へ登録し、Cloud Run で段階配信しながら Logging と Monitoring で異常を検知して切り戻すまでが一本の線でつながる。
      </p>
      <Plot
        question="新版を作る人と、異常に気づく人は何を見ている？"
        height={330}
        description="BuildからRegistryへ保存。担当者が版を選びRunにデプロイ。通常URLは配分を経て新旧版へ。各版からログと指標を取り、配分を戻す。"
        caption="新しいイメージを保存しても、利用者の行き先はまだ変わりません。どの版に配るかは Cloud Run で決めます。版別の失敗率で異常を見つけ、一件の記録に戻って原因を探ります。"
      >
        <Box x={5} y={8} w={128} label="Cloud Build" />
        <Arrow d="M133 28H191" />
        <Mark x={162} y={20} small>
          保存
        </Mark>
        <Box x={191} y={8} w={143} h={46} label="Artifact Registry" detail="@sha256 固定" />
        <Arrow d="M263 54V151" />
        <Mark x={268} y={96} small align="start">
          版を指定
        </Mark>
        <Mark x={268} y={112} small align="start">
          デプロイ
        </Mark>
        <Box x={5} y={82} w={192} label="通常 URL ・ 配分" />
        <Arrow d="M68 122V151" />
        <Arrow d="M165 122V136H213V151" />
        <Box x={5} y={151} w={128} label="Run 旧版" detail="90%" h={50} />
        <Box x={191} y={151} w={143} label="Run 新版" detail="10%" h={50} tone="green" />
        <Arrow d="M69 201V223H162V252" />
        <path d="M263 201V223H162" fill="none" stroke="var(--green)" strokeWidth="1.8" />
        <Box
          x={5}
          y={252}
          w={329}
          h={60}
          label="Logging ／ Monitoring"
          detail="一件の記録　　　　版別の失敗率"
        />
        <Arrow d="M303 252V235H338V68H132V82" dashed tone="bad" />
        <Mark x={191} y={63} small tone="bad">
          担当者が配分を戻す
        </Mark>
      </Plot>
    </div>
  );
}

export function CloudBuildFlowViz() {
  const pipe = useState(0);
  const stepMode = useState(0);
  const pipeOk = pipe[0] === 0;
  const noAr = pipe[0] === 1;
  const noLog = pipe[0] === 2;

  const stepOk = stepMode[0] === 0;
  const badPass = stepMode[0] === 1;
  const exitOne = stepMode[0] === 2;
  const tmpOnly = stepMode[0] === 3;
  const path = tmpOnly ? '/tmp' : '/workspace';
  const pushed = stepOk || badPass;

  return (
    <div className="study-plots">
      <p className="plot-intro">
        まずは自動ビルドの全体像と権限の分離を掴む。Cloud Build はソース取得から検査・組み立て・登録までを自動で回すが、ビルド中に動く「専用ビルド SA」は、本番データを読む Cloud Run の「実行時 SA」から切り離して権限を最小化する。
      </p>
      <Plot
        question="コードから新版を登録するまで、誰の権限でどこまで進む？"
        height={374}
        controls={
          <Switch label="専用ビルド SA の設定" state={pipe} choices={['正常に登録', 'AR 書込なし', 'ログ設定漏れ']} />
        }
        description={
          pipeOk
            ? '専用ビルド SA がソースを読み取り、Cloud Build で検査と組み立てを実行。Cloud Logging にログを残し、Artifact Registry へ新版を登録。本番の Cloud Run 旧版と本番データは実行時 SA の領域で隔離されている。'
            : noAr
              ? '検査と組み立てまでは完了するが、Artifact Registry への書き込み権限不足で 403 拒否。新版は未登録だが、下の Cloud Run 旧版は稼働継続。'
              : '専用ビルド SA で CLOUD_LOGGING_ONLY 等のログ出力先が未設定のため開始前エラーで停止。新版は未到達で、旧版は稼働継続。'
        }
        caption={
          pipeOk
            ? '専用ビルド SA には「ソース読取・AR 書込・ログ書込（＋出力先指定）」の 3 つだけを持たせます。本番データへの権限は下の実行時 SA だけに隔離するため、ビルド中の依存パッケージ経由の侵害を防げます。'
            : noAr
              ? '検査と組み立てまでは成功しても、最後の登録で止まれば Artifact Registry の書込権限（roles/artifactregistry.writer）を疑います。旧版サービスを止めずに権限だけ直して再実行できます。'
              : '専用ビルド SA は Google 管理の既定ログバケットを使えないため、CLOUD_LOGGING_ONLY 等の保存先と roles/logging.logWriter を明示しないとビルド開始前に止まります。'
        }
      >
        <rect x={6} y={8} width={328} height={248} rx={10} fill="white" stroke="var(--ink)" strokeDasharray="4 4" />
        <Mark x={16} y={28} align="start" small>
          ビルドの境界（専用ビルド SA）
        </Mark>
        <Box x={14} y={40} w={122} h={48} label="ソース一時保存" detail="GCS 読取権限" />
        <Arrow d="M136 64H178" tone={noLog ? 'muted' : 'green'} dashed={noLog} />
        <Box
          x={178}
          y={40}
          w={148}
          h={48}
          label="Cloud Build"
          detail={noLog ? '× 開始前エラー' : '① 検査 → ② 組立'}
          tone={noLog ? 'bad' : 'ink'}
        />
        <Arrow d="M208 88V116H85V146" tone={noLog ? 'bad' : 'green'} />
        <Mark x={144} y={110} small tone={noLog ? 'bad' : 'ink'}>
          {noLog ? '× 出力先未設定' : 'logWriter'}
        </Mark>
        <Arrow d="M244 88V130" tone={pipeOk ? 'green' : noAr ? 'bad' : 'muted'} dashed={noLog} />
        <Mark x={252} y={108} align="start" small tone={noAr ? 'bad' : noLog ? 'muted' : 'ink'}>
          ar.writer
        </Mark>
        {noAr && (
          <Mark x={252} y={124} align="start" small tone="bad">
            × 403 不足
          </Mark>
        )}
        <Box
          x={16}
          y={146}
          w={138}
          h={56}
          label="Cloud Logging"
          detail={noLog ? '× 出力先の設定漏れ' : 'ビルドログ記録'}
          tone={noLog ? 'bad' : 'green'}
        />
        <Mark x={87} y={220} small tone={noLog ? 'bad' : 'ink'}>
          CLOUD_LOGGING_ONLY
        </Mark>
        <Mark x={87} y={237} small tone={noLog ? 'bad' : 'green'}>
          {noLog ? '× 未設定' : '✓ 設定済'}
        </Mark>
        <Mark x={249} y={145}>
          Artifact Registry
        </Mark>
        <Box x={172} y={154} w={154} h={42} label="旧版" detail="@sha256:a1 保存済" />
        <Box
          x={172}
          y={204}
          w={154}
          h={44}
          label="新版"
          detail={pipeOk ? '@sha256:b2 登録' : noAr ? '× 403 書込拒否' : '未到達'}
          tone={pipeOk ? 'green' : noAr ? 'bad' : 'muted'}
        />
        <path d="M6 274H334" stroke="var(--bad)" strokeWidth="1.5" strokeDasharray="5 4" />
        <Mark x={170} y={294} small tone="bad">
          本番の境界（実行時 SA・ビルドから隔離）
        </Mark>
        <Box x={12} y={306} w={132} h={54} label="Cloud Run 旧版" detail="稼働継続・影響なし" tone="green" />
        <Arrow d="M144 333H216" tone="ink" />
        <Mark x={180} y={324} small>
          実行時 SA
        </Mark>
        <Box x={216} y={306} w={112} h={54} label="本番データ" detail="GCS / Firestore" />
      </Plot>

      <p className="plot-intro">
        次に、上の図の真ん中にある「① 検査 → ② 組立」の中身を拡大する。手元のパソコンなら 1 つのターミナルで順にコマンドを打てばファイルがそのまま残るが、Cloud Build ではステップごとに別々のコンテナが立ち上がって終わる。だから「次の工程へ進めるかの判定（終了コード）」と「コンテナ間でファイルを渡す共有フォルダ（<code>/workspace</code>）」の 2 つが手元と異なる。
      </p>
      <Plot
        question="① 検査の結果で、② 組立と新版登録はどう変わる？"
        height={400}
        controls={
          <Switch
            label="① 検査の動き"
            state={stepMode}
            choices={['合格・終了 0', 'FAIL 表示＋終了 0', '不合格・終了 1', '/tmp に保存']}
          />
        }
        description={
          stepOk
            ? '検査が画面にOKと出し終了コード0で/workspaceにreportを保存。次の組立コンテナが読んで新版を登録。'
            : badPass
              ? '検査が画面にFAILと表示しても終了コードが0のため、Cloud Buildは成功扱いにして組立コンテナを実行し、不良版を登録してしまう。'
              : exitOne
                ? '検査が終了コード1を返したため、後続の組立コンテナは起動せず未実行。新版は未登録で旧版が残る。'
                : '検査が/tmpにreportを書いたため共有の/workspaceは空。次の別コンテナからは前の/tmpが見えず読取失敗で停止。'
        }
        caption={
          stepOk
            ? '検査コンテナが /workspace/report を書き、終了コード 0 で終えると次の組立コンテナへ進みます。/workspace の寿命はこのビルドの間だけなので、完成品は Artifact Registry に保存します。'
            : badPass
              ? 'Cloud Build が成否を判定するのは画面の文字ではなく終了コードです。画面に「FAIL」と出しても終了コード 0 を返すと、成功とみなされて不良イメージが登録されてしまいます。'
              : exitOne
                ? '通常の直列実行では、検査が非ゼロ（1 など）で終了するとその場で止まり、後続の組立コンテナは動きません。ファイルが存在しても成功にはなりません。'
                : '各ステップは独立した別コンテナで動くため、前コンテナ内の /tmp は終了と同時に消えます。後続へ渡すファイルは共有領域の /workspace に置く必要があります。'
        }
      >
        <rect x={6} y={8} width={154} height={178} rx="10" fill="white" stroke="var(--ink)" />
        <Mark x={83} y={30}>
          ① 検査コンテナ
        </Mark>
        <Mark x={83} y={52} small tone={exitOne || badPass ? 'bad' : 'green'}>
          {exitOne || badPass ? '表示: "FAIL"' : '表示: "OK"'}
        </Mark>
        <Box
          x={17}
          y={64}
          w={132}
          h={48}
          label="/tmp"
          detail={tmpOnly ? 'report' : '空'}
          tone={tmpOnly ? 'bad' : 'muted'}
        />
        <Mark x={83} y={138} tone={exitOne || badPass ? 'bad' : 'green'}>
          {exitOne ? '終了コード 1' : '終了コード 0'}
        </Mark>
        <Mark x={83} y={160} small tone={exitOne || badPass ? 'bad' : 'green'}>
          {exitOne ? '非ゼロ → 停止' : badPass ? '0 なので続行!' : '0 → 続行'}
        </Mark>

        <rect x={180} y={8} width={154} height={178} rx="10" fill="white" stroke="var(--ink)" />
        <Mark x={257} y={30}>
          ② 組立コンテナ
        </Mark>
        <Mark x={257} y={52} small tone={exitOne ? 'muted' : 'ink'}>
          {exitOne ? '起動しない' : '別コンテナで起動'}
        </Mark>
        <Box x={191} y={64} w={132} h={48} label="/tmp" detail="空" tone="muted" />
        <Mark x={257} y={145} tone={exitOne ? 'muted' : tmpOnly || badPass ? 'bad' : 'green'}>
          {exitOne ? '未実行' : tmpOnly ? '× 読取失敗' : badPass ? 'そのまま組立!' : '終了コード 0'}
        </Mark>

        <Box
          x={6}
          y={232}
          w={310}
          h={50}
          label="/workspace（ステップ共有）"
          detail={tmpOnly ? '空' : 'report'}
          tone={tmpOnly || badPass ? 'bad' : exitOne ? 'ink' : 'green'}
        />
        {!tmpOnly && (
          <>
            <Arrow d="M82 186V232" tone={badPass ? 'bad' : exitOne ? 'ink' : 'green'} />
            <Mark x={90} y={213} align="start" small>
              書く
            </Mark>
          </>
        )}
        {!exitOne && (
          <>
            <Arrow d="M257 232V186" tone={tmpOnly || badPass ? 'bad' : 'green'} />
            <Mark x={249} y={213} align="end" small tone={tmpOnly || badPass ? 'bad' : 'ink'}>
              {tmpOnly ? '× なし' : '読む'}
            </Mark>
          </>
        )}

        <Mark x={170} y={310}>
          Artifact Registry
        </Mark>
        <Box x={6} y={326} w={154} label="旧版" detail="保存済み" h={54} />
        <Box
          x={180}
          y={326}
          w={154}
          label="新版"
          detail={stepOk ? '登録成功' : badPass ? '× 不良版が登録' : '未登録'}
          h={54}
          tone={stepOk ? 'green' : badPass ? 'bad' : 'muted'}
        />
        {pushed && <Arrow d="M326 186V316H288V326" tone={badPass ? 'bad' : 'green'} />}
      </Plot>

      <Disclosure title="手元の端末で「表示」と「終了コード（$?）」の違いを 10 秒で確かめる">
        <p>
          ターミナルでコマンドが終わると、画面に出る文字とは別に OS へ 0〜255 の数値（終了コード）が返ります。Bash では直後に{' '}
          <code>echo $?</code> を打つと確認でき、同じ「FAIL」という表示でも終了コードを変えられます。
        </p>
        <CodeBlock text={'(echo "FAIL"; exit 0); echo $?\n(echo "FAIL"; exit 1); echo $?'} />
      </Disclosure>
      <Disclosure title="この図を再現する cloudbuild.yaml の 2 ステップ例">
        <CodeBlock
          text={`steps:
  - name: ubuntu
    entrypoint: bash
    args: ['-c', 'echo "${exitOne || badPass ? 'FAIL' : 'OK'}" && echo checked > ${path}/report && exit ${exitOne ? 1 : 0}']
  - name: ubuntu
    entrypoint: bash
    args: ['-c', 'cat /workspace/report']`}
        />
      </Disclosure>
    </div>
  );
}

export function CloudLoggingViz() {
  const out = useState(0),
    sink = useState(0);
  const i = out[0],
    j = sink[0];
  const destinations = ['BigQuery', 'Pub/Sub', 'Cloud Storage'];
  return (
    <div className="study-plots">
      <div className="plot-intro">
        <p>
          画面のない Cloud Run でアプリが書いた文字がどこへ届くか掴むため、まず手元の端末で出力先を切り替える仕組みから追う。コマンドには通常の文字を出す「標準出力（stdout）」と、診断メッセージ用の「標準エラー出力（stderr）」の 2 本の出口があり、<code>&gt;</code> を付けると標準出力の行き先をファイルへ付け替えられる。
        </p>
        <CodeBlock text={'echo Hello\necho Hello > memo.txt\ncat memo.txt'} />
      </div>
      <Plot
        question="書いた一行は、どこで読める？"
        height={285}
        controls={
          <Switch label="標準出力の行き先" state={out} choices={['端末', 'ファイルへ', 'Cloud Run']} />
        }
        description={
          [
            '標準出力と標準エラーは端末へ。',
            '標準出力だけ memo.txt に向き、標準エラーは端末。',
            'Cloud Run が両方の出力を別のログとして収集。リクエストは入口で別に記録。',
          ][i]
        }
        caption={
          [
            'echo は通常の出口だけを使います。下の破線は、診断を書いた場合に通る経路です。',
            '画面から Hello が消えても、プログラムは文字を出しています。cat がファイルの中身を読み、再び画面に出します。',
            'Cloud Run では両方の出口を基盤が収集します。別に作られる requests は HTTP の記録です。アプリが書く理由と、入口で見えた結果を突き合わせられます。',
          ][i]
        }
      >
        <Box x={6} y={12} w={142} label={i === 2 ? 'アプリ' : 'echo Hello'} h={48} />
        <Arrow d="M46 60V104" />
        <Arrow d="M107 60V82H258V104" tone="muted" dashed />
        <Box x={6} y={104} w={142} label="stdout" detail="通常の出力" h={50} />
        <Box x={192} y={104} w={142} label="stderr" detail="診断を出す場合" h={50} />
        <Arrow d={i === 0 ? 'M77 154V184H216V209' : 'M77 154V209'} />
        <Arrow d="M266 154V209" dashed tone="muted" />
        <Box
          x={6}
          y={209}
          w={142}
          h={52}
          label={i === 2 ? 'Logging' : 'memo.txt'}
          detail={i === 2 ? 'stdout' : i === 1 ? 'Hello' : '未作成'}
          tone={i ? 'green' : 'muted'}
        />
        <Box
          x={192}
          y={209}
          w={142}
          h={52}
          label={i === 2 ? 'Logging' : '端末'}
          detail={i === 2 ? 'stderr' : i ? '表示なし' : 'Hello'}
          tone={i === 0 ? 'green' : 'ink'}
        />
        {i === 2 && (
          <>
            <Box x={192} y={12} w={142} h={48} label="HTTP 入口" detail="記録 → requests" />
            <Arrow d="M192 36H148" tone="ink" />
          </>
        )}
      </Plot>
      <p className="plot-intro">
        次に、運用担当・分析担当・セキュリティ担当の 3 つの依頼へ応えるための分岐点「Log Router」を見る。抽出条件と宛先の組を「シンク」と呼び、新しいシンクを作った後に届く「記録 B」だけが新しい宛先へコピーされる（すでに保存済みの「記録 A」は遡って流れない）。
      </p>
      <Plot
        height={316}
        question="今日からのコピーを、何に使う？"
        controls={
          <Switch label="新しい依頼" state={sink} choices={['売上と SQL 集計', '外部へ通知', '長期保管']} />
        }
        description={`昨日の記録は既存バケット。今日の新着は Log Router から既存バケットと新しいシンクの宛先 ${destinations[j]} に分岐。`}
        caption={
          [
            '今日から売上表と結合するなら BigQuery に送ります。昨日分も必要なら、保存済みの範囲を別途読み出します。',
            'Pub/Sub に送り、購読側のプログラムが外部の監視システムに届けます。受け手の設定と失敗時の再送も確認します。',
            'Cloud Storage に保存します。指定期間中の削除まで防ぎたい場合は、保持ポリシーとロックの要件を別途確認します。転送だけでは消去を防げません。',
          ][j]
        }
      >
        <Mark x={78} y={26}>
          昨日
        </Mark>
        <Mark x={254} y={26}>
          今日
        </Mark>
        <path d="M163 8V106" stroke="var(--muted)" strokeDasharray="3 4" />
        <Box x={7} y={48} w={141} h={48} label="記録 A" detail="保存済み" />
        <Box x={184} y={48} w={149} h={48} label="記録 B" detail="設定後に到着" />
        <Arrow d="M258 96V137" />
        <Box x={184} y={137} w={149} label="Log Router" />
        <Arrow d="M70 96V244" tone="ink" />
        <Arrow d="M217 177V205H119V244" />
        <Arrow d="M291 177V244" />
        <Mark x={275} y={224} small align="end">
          新シンク
        </Mark>
        <Box x={7} y={244} w={141} h={56} label="既存バケット" detail="A ＋ B" />
        <Box x={184} y={244} w={149} h={56} label={destinations[j]} detail="B" tone="green" />
      </Plot>
    </div>
  );
}

export function CloudMonitoringViz() {
  const mode = useState(0);
  const labelMode = useState(0);
  const n = [1, 2, 5][mode[0]];
  const ms = Array.from({ length: 20 }, (_, i) => (i < 20 - n ? 100 : 2100));
  const rank = Math.ceil(ms.length * 0.95);
  const avg = ms.reduce((a, b) => a + b, 0) / ms.length;
  const lm = labelMode[0];
  const errX = [74, 128, 184, 242, 298];
  const okX = [
    56, 65, 84, 93, 102, 111, 120, 138, 147, 156, 165, 174,
    194, 203, 212, 221, 232, 252, 261, 270, 279, 288, 308, 317, 325,
  ];
  return (
    <div className="study-plots">
      <p className="plot-intro">
        「遅い」という声が届いているのに監視画面が平穏に見える理由を、まず応答時間の分布から確かめる。ある 1 分間の 20 件を速い順に並べ、件数の 95% を切り上げた 19 番目の値を <code>p95</code> として平均値と比べる（1,000 ms ＝ 1 秒）。20 件中 1 件だけが遅いときは <code>p95</code> すら 100 ms のまま動かず見落としやすい。件数を切り替えて確かめる。
      </p>
      <Plot
        question="遅い人が何人になると、p95 が動く？"
        height={316}
        controls={<Switch label="2.1秒待った件数" state={mode} choices={['1件', '2件', '5件']} />}
        description={`20件のうち${20 - n}件が100ms、${n}件が2100ms。19番目は${ms[rank - 1]}ms、平均は${avg}ms。`}
        caption={
          `平均は（100 × ${20 - n} ＋ 2,100 × ${n}）÷ 20 ＝ ${avg} ms。\n` +
          (n === 1
            ? '最後の1人が2.1秒待っても、19番目には現れません。遅い人の割合そのものが要件なら、時間を超えた件数も数えます。'
            : '19番目が遅い側に移りました。遅い人がさらに増えても、その人たちの待ち時間が同じなら p95 は変わりません。')
        }
      >
        <Mark x={10} y={22} align="start" small>
          応答時間（ms）
        </Mark>
        {[0, 1000, 2100].map((t) => (
          <g key={t}>
            <Mark x={41} y={211 - t * 0.07} small align="end">
              {t}
            </Mark>
            <path d={`M47 ${207 - t * 0.07}H334`} stroke="#b4c8ba" />
          </g>
        ))}
        {ms.map((t, j) => (
          <rect
            key={j}
            x={49 + j * 14.2}
            y={207 - t * 0.07}
            width={10}
            height={t * 0.07}
            fill={t === 100 ? 'var(--green)' : 'var(--bad)'}
          />
        ))}
        <rect x={302} y={51} width={15} height={162} fill="none" stroke="var(--ink)" strokeWidth={2} />
        <Mark x={305} y={38}>
          p95
        </Mark>
        {[1, 5, 10, 15, 19].map((j) => (
          <Mark x={54 + (j - 1) * 14.2} y={232} key={j} small>
            {j}
          </Mark>
        ))}
        <Mark x={176} y={252} small>
          速い順の順位 →
        </Mark>
        <Box x={7} y={266} w={150} label={`平均 ${avg} ms`} />
        <Box x={166} y={266} w={168} label={`p95　${ms[rank - 1]} ms`} tone={n === 1 ? 'green' : 'bad'} />
      </Plot>

      <p className="plot-intro">
        もう 1 つの落とし穴が、グラフを分ける「ラベル」の粒度だ。同じ 5 分間に旧版 v1 で 90 件中 2 件、新版 v2 で 10 件中 3 件が失敗したとき、分け方によって新版の異常の見え方とグラフの線の本数（カーディナリティ）がどう変わるかを比べる。
      </p>
      <Plot
        question="ラベルの分け方で、異常の見え方と線の本数はどう変わる？"
        height={322}
        controls={<Switch label="メトリクスのラベル" state={labelMode} choices={['合算のみ', 'リビジョン別', 'request_id 別']} />}
        description={
          lm === 0
            ? '旧版90件中2件と新版10件中3件を合算すると全体5%の1本になり、新版30%の異常が薄まる。'
            : lm === 1
              ? 'リビジョン別に分けると2本の線になり、旧版2.2%に対して新版30%の異常が一目で浮き上がる。'
              : 'request_idをラベルにすると毎回新しい時系列が生まれて線が数万本に急増し、上限超過や高額課金につながる。'
        }
        caption={
          lm === 0
            ? '新版の配信比率がまだ小さいうちは、全体を合算すると（2＋3）÷（90＋10）＝ 5% に薄まり、新版だけの悪化を見逃します。'
            : lm === 1
              ? 'revision_name のように値の数が少ないラベル（低カーディナリティ）で分ければ、線の本数を抑えたまま新版の 30% 異常を即座に検知できます。'
              : 'リクエストごとに毎回変わる request_id をメトリクスに入れると時系列数が際限なく増えます。個別 ID の深掘りは Cloud Logging へ任せ、メトリクスには少数の分類ラベルだけを使います。'
        }
      >
        <Box x={6} y={8} w={158} h={48} label="旧版 v1" detail="90件中 失敗2件 (2.2%)" />
        <Box x={176} y={8} w={158} h={48} label="新版 v2" detail="10件中 失敗3件 (30%)" tone="bad" />
        <Mark x={10} y={77} align="start" small>
          エラー率（5分間）
        </Mark>
        <Mark x={330} y={77} align="end" small tone={lm === 1 ? 'green' : 'bad'}>
          {lm === 0 ? 'ラベル: なし' : lm === 1 ? 'ラベル: revision_name' : 'ラベル: request_id'}
        </Mark>
        {(lm === 2
          ? [
              ['100%', 100],
              ['50%', 152],
              ['0%', 204],
            ]
          : [
              ['30%', 100],
              ['15%', 152],
              ['0%', 204],
            ]
        ).map(([lbl, y]) => (
          <g key={String(lbl)}>
            <Mark x={42} y={Number(y) + 4} small align="end">
              {lbl}
            </Mark>
            <path d={`M48 ${y}H330`} stroke="#b4c8ba" />
          </g>
        ))}
        {lm === 0 && (
          <>
            <path d="M52 187 L122 185 L190 187 L260 186 L324 186" fill="none" stroke="var(--green)" strokeWidth="2.6" />
            <Mark x={190} y={174} small tone="green">
              全体 5%（5 ÷ 100）
            </Mark>
          </>
        )}
        {lm === 1 && (
          <>
            <path d="M52 197 L122 196 L190 197 L260 196 L324 196" fill="none" stroke="var(--green)" strokeWidth="2.4" />
            <Mark x={256} y={187} small tone="green">
              v1: 2.2%
            </Mark>
            <path d="M52 103 L122 98 L190 102 L260 97 L324 100" fill="none" stroke="var(--bad)" strokeWidth="2.6" />
            <Mark x={242} y={89} small tone="bad">
              v2: 30%（異常）
            </Mark>
          </>
        )}
        {lm === 2 && (
          <>
            {errX.map((px) => (
              <g key={'e' + px}>
                <line x1={px} y1={204} x2={px} y2={100} stroke="var(--bad)" strokeWidth="1.5" strokeDasharray="2 2" />
                <circle cx={px} cy={100} r={3.6} fill="var(--bad)" />
              </g>
            ))}
            {okX.map((px) => (
              <circle key={'o' + px} cx={px} cy={204} r={2.6} fill="var(--muted)" />
            ))}
            <Box
              x={66}
              y={118}
              w={248}
              h={54}
              label="req-001, req-002 ... req-100"
              detail="1件ごとに 0% か 100% の別時系列が急増"
              tone="bad"
            />
          </>
        )}
        <Mark x={190} y={226} small>
          時刻の推移 →
        </Mark>
        <Box
          x={6}
          y={246}
          w={328}
          h={62}
          label={
            lm === 0
              ? '時系列: 1本（全体合算）'
              : lm === 1
                ? '時系列: 2本（低カーディナリティ）'
                : '時系列: 100本〜数万本（高カーディナリティ）'
          }
          detail={
            lm === 0
              ? '5 ÷ 100 ＝ 5%（新旧が混在）'
              : lm === 1
                ? 'v1: 2.2% ／ v2: 30%'
                : '毎リクエスト生成・上限超過'
          }
          tone={lm === 1 ? 'green' : 'bad'}
        />
      </Plot>
    </div>
  );
}

export function ReleaseVerificationViz() {
  const mode = useState(0);
  const i = mode[0],
    canary = i === 1;
  const rolledBack = i === 2;
  const count = canary ? 20 : 0;
  const tagStatus = rolledBack ? 500 : 200;
  const normalRate = canary ? '通常全体 2%　／　新版 20%' : '通常全体 0%　／　新版は母数 0';
  return (
    <div className="study-plots">
      <p className="plot-intro">
        旧版 100% へ切り戻したあとも新版の 500 ログが見えたとき、利用者向けの「通常 URL（配分あり）」と検証用の「タグ URL（新版へ直通）」を分けて比べると何が起きているかが一目で分かる。
      </p>
      <Plot
        height={304}
        question="通常 URL を旧版100%に戻すと、何が残る？"
        controls={<Switch label="配信段階" state={mode} choices={['タグ検証', '10% 配信', '切り戻し後']} />}
        description={`通常URLの200件のうち旧版${200 - count}件、新版${count}件、失敗${canary ? 4 : 0}件。通常URLの5xx率は${normalRate}。別枠のタグURLの1件は新版に直通し、HTTP ${tagStatus}。`}
        caption={
          [
            '通常の利用者とは別に、担当者がタグ URL で新版を試します。この1件は成功。問題が見つかればここで配信を止めます。',
            'タグ URL の1件は成功しました。通常 URL では全体で4/200＝2%、新版だけなら4/20＝20%が失敗しています。旧版は正常でデータ互換性も確認済み。配分を戻し、利用者への影響を抑えます。',
            '切り戻しが反映された後の新しい5分です。通常 URL の200件はすべて旧版で成功。それでも残したタグ URL へ原因再現の検証1件を送ると、新版へ直通して 500 が返ります。',
          ][i]
        }
      >
        <Box
          x={5}
          y={8}
          w={186}
          h={68}
          label="通常 URL"
          detail={['検証時の5分・200件', '配信中の5分・200件', '戻した後の5分・200件'][i]}
        />
        <Box
          x={201}
          y={8}
          w={134}
          h={68}
          label={`HTTP ${tagStatus}`}
          detail="タグ URL（直通1件）"
          tone={rolledBack ? 'bad' : 'green'}
        />
        <Arrow d="M76 76V154" />
        <Mark x={69} y={117} small align="end">
          {canary ? '90%' : '100%'}
        </Mark>
        {canary && <Arrow d="M145 76V123H211V154" />}
        <Mark x={170} y={113} small>
          {canary ? '10%' : '0%'}
        </Mark>
        <Arrow d="M296 76V154" dashed tone="ink" />
        <Mark x={287} y={117} small align="end">
          cand
        </Mark>
        <Box x={5} y={154} w={159} h={62} label="旧版 v1" detail={`通常 ${200 - count}件中 失敗0件`} />
        <Box
          x={176}
          y={154}
          w={159}
          h={62}
          label="新版 v2"
          detail={canary ? '通常 20件中 失敗4件' : '通常 0件'}
          tone={canary ? 'bad' : 'ink'}
        />
        <Box
          x={6}
          y={239}
          w={328}
          h={56}
          label={normalRate}
          detail="通常 URL の 5xx 率"
          tone={canary ? 'bad' : 'green'}
        />
      </Plot>
    </div>
  );
}
