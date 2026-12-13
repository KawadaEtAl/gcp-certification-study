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
        サービスアカウント（SA）はプログラム用の身元です。依頼42を運ぶときと、届いた依頼のために本文を読むときで、権限を調べる相手が変わります。図の
        ADC は、アプリのライブラリが利用できる認証情報を探す仕組みです。
      </p>
      <Plot
        question="どちらの権限を外すと、どこで止まる？"
        height={365}
        controls={
          <Switch label="外す権限" state={mode} choices={['両方許可', '呼び出しを外す', '読み取りを外す']} />
        }
        description={
          'Tasks のサービスエージェントが起動用 SA の ID トークンを用意。' +
          (entry ? '' : 'Cloud Run のワーカーは実行用 SA で Storage にアクセス。') +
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
          detail={entry ? '未到達' : '実行用 SA'}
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
        <Box x={191} y={8} w={143} label="Artifact Registry" />
        <Arrow d="M263 48V151" />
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
      <FillInBlankQuiz
        storageKey="w04-p0-auth-foundation"
        items={AUTH_FOUNDATION_FILL_ITEMS}
        title="6問で確認する呼び出し元と宛先"
      />
    </div>
  );
}

export function CloudBuildFlowViz() {
  const mode = useState(0);
  const fail = mode[0] === 1,
    missing = mode[0] === 2;
  const path = missing ? '/tmp' : '/workspace';
  const success = !fail && !missing;
  return (
    <div className="study-plots">
      <div className="plot-intro">
        <p>
          ターミナルでコマンドが終わると、文字とは別に「終了コード」という数値が返ります。Bash
          で次の2行を試すと、同じ表示でも直後の <code>$?</code> が変わります。
        </p>
        <CodeBlock text={'(echo "検査終了"; exit 0); echo $?\n(echo "検査終了"; exit 1); echo $?'} />
      </div>
      <Plot
        question="次のコンテナに検査結果を渡せる？"
        height={380}
        controls={
          <Switch label="検査の結果と出力先" state={mode} choices={['終了 0', '終了 1', '一時領域に保存']} />
        }
        description={`検査結果を${path}に書き終了${fail ? 1 : 0}。${success ? '次のコンテナが読んで新版を登録。' : fail ? '後続は未実行。' : '次のコンテナで結果ファイルが見つからない。'}旧版は残る。`}
        caption={
          fail
            ? '通常の直列実行では、検査が非ゼロで終了すると後続を実行しません。ファイルがあるだけでは成功になりません。'
            : missing
              ? '各コンテナに専用の一時領域があります。検査が成功しても、次のコンテナから前の /tmp は見えません。ここでは結果ファイルを必須にしたのでビルドが失敗します。'
              : 'この例では検査ステップが report を書き、次がそれを読んで組み立てます。共有フォルダの寿命はこのビルドの間だけ。完成品は Artifact Registry に保存します。'
        }
      >
        {[0, 1].map((j) => (
          <g key={j}>
            <rect x={6 + 174 * j} y={8} width={154} height={158} rx="10" fill="white" stroke="var(--ink)" />
            <Mark x={83 + 174 * j} y={32}>
              {j ? '② 組み立て' : '① 検査'}
            </Mark>
            <Box
              x={17 + 174 * j}
              y={48}
              w={132}
              h={54}
              label="/tmp"
              detail={!j && missing ? 'report' : '空'}
              tone={!j && missing ? 'bad' : 'muted'}
            />
            <Mark
              x={83 + 174 * j}
              y={138}
              tone={j ? (fail ? 'muted' : missing ? 'bad' : 'green') : fail ? 'bad' : 'green'}
            >
              {j ? (fail ? '未実行' : missing ? '× 読取失敗' : '終了 0') : fail ? '終了 1' : '終了 0'}
            </Mark>
          </g>
        ))}
        <Box
          x={6}
          y={215}
          w={328}
          h={52}
          label="/workspace"
          detail={missing ? '空' : 'report'}
          tone={missing ? 'bad' : 'green'}
        />
        {!missing && (
          <>
            <Arrow d="M82 166V215" />
            <Mark x={90} y={194} align="start" small>
              書く
            </Mark>
          </>
        )}
        {!fail && (
          <>
            <Arrow d="M258 215V166" tone={missing ? 'bad' : 'green'} />
            <Mark x={250} y={194} align="end" small>
              {missing ? '× なし' : '読む'}
            </Mark>
          </>
        )}
        <Mark x={170} y={297}>
          Artifact Registry
        </Mark>
        <Box x={6} y={314} w={154} label="旧版" detail="保存済み" h={54} />
        <Box
          x={180}
          y={314}
          w={154}
          label="新版"
          detail={success ? '登録成功' : '未登録'}
          h={54}
          tone={success ? 'green' : 'muted'}
        />
        {success && <Arrow d="M320 166H338V300H290V314" />}
      </Plot>
      <Disclosure title="この図を再現する2ステップの例（ファイル共有部分）">
        <CodeBlock
          text={`steps:
  - name: ubuntu
    entrypoint: bash
    args: ['-c', 'echo checked > ${path}/report && exit ${fail ? 1 : 0}']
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
          端末で <code>echo Hello</code> を実行すると、Hello
          が画面に出ます。命令が文字を送る通常の出口を標準出力（stdout）と呼びます。診断用には別の出口、標準エラー出力（stderr）があります。最初はどちらも同じ端末につながっています。
        </p>
        <p>
          次は空の作業フォルダで試す例です。<code>&gt;</code>{' '}
          は標準出力の行き先をファイルに変え、同名ファイルがあれば上書きします。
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
        受け取った記録を条件ごとに振り分けるのが Log Router
        です。条件と宛先の組を「シンク」と呼びます。昨日の記録 A は既に保存済み。新しいシンクを加えてから届く
        B は、既存と追加の両方の条件に一致します。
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
  const n = [1, 2, 5][mode[0]];
  const ms = Array.from({ length: 20 }, (_, i) => (i < 20 - n ? 100 : 2100));
  const rank = Math.ceil(ms.length * 0.95);
  const avg = ms.reduce((a, b) => a + b, 0) / ms.length;
  return (
    <div className="study-plots">
      <p className="plot-intro">
        ある1分間に終わった20件を、応答が速い順に並べます。ここでは件数の95%を切り上げた順位、つまり19番目の時間を
        p95 とします。1,000ミリ秒（ms）が1秒です。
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
      <Plot
        height={304}
        question="通常 URL を旧版100%に戻すと、何が残る？"
        controls={<Switch label="配信段階" state={mode} choices={['タグ検証', '10% 配信', '切り戻し後']} />}
        description={`通常URLの200件のうち旧版${200 - count}件、新版${count}件、失敗${canary ? 4 : 0}件。通常URLの5xx率は${normalRate}。別枠のタグURLの1件は新版に届き、HTTP ${tagStatus}。`}
        caption={
          [
            '通常の利用者とは別に、担当者がタグ URL で新版を試します。この1件は成功。問題が見つかればここで配信を止めます。',
            'タグ URL の1件は成功しました。通常 URL では全体で4/200＝2%、新版だけなら4/20＝20%が失敗しています。旧版は正常でデータ互換性も確認済み。配分を戻し、利用者への影響を抑えます。',
            '切り戻しが反映された後の新しい5分です。通常 URL の200件はすべて旧版で成功。それでも残したタグ URL からの検証1件は新版で失敗しています。',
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
          detail="タグ URL・別枠の1件"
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
