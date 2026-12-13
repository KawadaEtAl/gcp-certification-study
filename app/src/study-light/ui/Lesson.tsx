import { Fragment, useId, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, BookOpenText, Check, Copy, X, ChevronDown, RotateCcw } from 'lucide-react';
import type {
  FillInBlankItem,
  IdentityFlowItem,
  LessonData,
  LessonId,
  QuizQuestion,
  LessonStory,
} from '../../types';
import { ConsoleScreenGallery } from '../../components/ConsoleScreenGallery';
import { GuidedText, LessonTerms } from './Help';

function readLegacyState(): {
  quizChoices?: Record<string, string>;
  solved?: Record<string, boolean>;
  predictions?: Record<string, string>;
} {
  try {
    return JSON.parse(localStorage.getItem('gcp-pca-explorer-state-v1') ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function useStored<T>(key: string, initial: T, legacyFallback?: () => T | undefined) {
  const name = 'gcp.study.light.v2.' + key;
  const [value, set] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(name);
      if (raw !== null) return JSON.parse(raw) ?? initial;
      const legacy = legacyFallback?.();
      return legacy !== undefined ? legacy : initial;
    } catch {
      return initial;
    }
  });
  const [failed, warn] = useState(false);
  function update(next: T) {
    set(next);
    try {
      localStorage.setItem(name, JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }
  return [value, update, failed] as const;
}

export function CodeBlock({ text }: { text: string }) {
  const [copied, set] = useState('');
  return (
    <div className="code-block">
      <button
        type="button"
        className="link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set('コピーしました');
          } catch {
            set('テキストを選択してコピーしてください');
          }
        }}
      >
        <Copy size={16} />
        コピー
      </button>
      <small role="status">{copied}</small>
      <pre>{text}</pre>
    </div>
  );
}

export function Inspector({
  fields,
  children,
  payload,
}: {
  fields: { label: string; value: ReactNode }[];
  children?: ReactNode;
  payload?: { label: string; note?: string; text: string };
}) {
  return (
    <>
      <dl>
        {fields.map((f) => (
          <Fragment key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </Fragment>
        ))}
      </dl>
      {children}
      {payload && (
        <Disclosure title={payload.label}>
          {payload.note && <p>{payload.note}</p>}
          <CodeBlock key={payload.text} text={payload.text} />
        </Disclosure>
      )}
    </>
  );
}

function CopyText({ text }: { text: string }) {
  const lines = text.split('\n').filter((line) => line.trim().length > 0);
  if (lines.length <= 1) {
    return (
      <p>
        <GuidedText text={text} />
      </p>
    );
  }
  return (
    <>
      {lines.map((line, idx) => (
        <p key={idx}>
          <GuidedText text={line} />
        </p>
      ))}
    </>
  );
}

export function Disclosure({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={defaultOpen || undefined}>
      <summary>
        <span>
          <GuidedText text={title} links={false} />
        </span>
        <ChevronDown size={16} />
      </summary>
      {children}
    </details>
  );
}

export function Story({ story: s, defaultOpen = false }: { story: LessonStory; defaultOpen?: boolean }) {
  return (
    <Disclosure title={s.episodeLabel + '　' + s.hookTitle} defaultOpen={defaultOpen}>
      <div className="story-beats">
        {(
          [
            ['① 依頼・状況', s.request],
            ['② 作りたいもの', s.goal],
            ['③ 直面した課題', s.challenge],
          ] as const
        ).map(([label, text]) => (
          <div key={label} className="story-beat">
            <h3>{label}</h3>
            <CopyText text={text} />
          </div>
        ))}
      </div>
    </Disclosure>
  );
}

export function Quiz({ lessonId, quiz: q }: { lessonId: LessonId; quiz: QuizQuestion }) {
  const [selected, select] = useStored<string>(
    'quiz.' + lessonId,
    '',
    () => readLegacyState().quizChoices?.[lessonId],
  );
  const picked = q.choices.find((c) => c.id === selected);
  return (
    <article className="reading">
      <h2>{q.title}</h2>
      <CopyText text={q.scenario} />
      <div className="choices">
        {q.choices.map((c) => (
          <div key={c.id}>
            <button type="button" className="choice" aria-pressed={selected === c.id} onClick={() => select(c.id)}>
              <span>{c.label}</span>
              <span>
                <GuidedText text={c.text} links={false} />
              </span>
            </button>
            <div role="status">
              {selected === c.id && (
                <div className="feedback">
                  <h3 className={'result' + (c.correct ? '' : ' wrong')}>
                    {c.correct ? <Check /> : <X />}
                    {c.correct ? '正解' : 'もう一度考えてみよう'}
                  </h3>
                  <CopyText text={c.rationale.replace(/^正解。/, '')} />
                  <button type="button" className="link" onClick={() => select('')}>
                    <RotateCcw size={15} />
                    解き直す
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      {picked && q.summary && (
        <div className="callout-box quiz-summary">
          <strong>判断のまとめ</strong>
          <CopyText text={q.summary} />
        </div>
      )}
    </article>
  );
}

export function IdentityFlowList({
  items,
  heading = '主体とトークン（定型 2 行チェック）',
}: {
  items: IdentityFlowItem[];
  heading?: string;
}) {
  if (!items.length) return null;
  return (
    <section className="id-flow-section" aria-label={heading}>
      <h2>{heading}</h2>
      <div className="id-flow-list">
        {items.map((item) => (
          <div key={item.flow} className="id-flow-item">
            <div className="id-flow-head">
              <h3>
                <GuidedText text={item.flow} links={false} />
              </h3>
              <span className="id-flow-owner" data-kind={item.principalType}>
                {item.principalType}
              </span>
            </div>
            <dl className="id-flow-rows">
              <div className="id-flow-row">
                <dt>誰の名札か</dt>
                <dd>
                  <GuidedText text={item.principalDetail} />
                </dd>
              </div>
              <div className="id-flow-row">
                <dt>トークンはどう付くか</dt>
                <dd>
                  <GuidedText text={item.tokenMechanism} />
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}

export function FillInBlankQuiz({
  storageKey,
  items,
  title,
  intro,
}: {
  storageKey: string;
  items: FillInBlankItem[];
  title?: string;
  intro?: string;
}) {
  const [answers, setAnswers] = useStored<Record<string, number>>('fill.' + storageKey, {});
  const answeredCount = items.filter((item) => answers[item.id] !== undefined).length;
  const correctCount = items.filter((item) => answers[item.id] === item.answerIndex).length;

  return (
    <section className="fill-quiz" aria-label={title ?? '穴埋めチェック'}>
      {title && <h2>{title}</h2>}
      {intro && <p className="sub">{intro}</p>}
      <div className="fill-quiz-bar">
        <span role="status">
          回答済み {answeredCount} / {items.length}（正解 {correctCount} 問）
        </span>
        {answeredCount > 0 && (
          <button type="button" className="link" onClick={() => setAnswers({})}>
            <RotateCcw size={15} />
            すべてやり直す
          </button>
        )}
      </div>
      <div className="fill-quiz-items">
        {items.map((item, idx) => {
          const picked = answers[item.id];
          const hasPicked = picked !== undefined;
          const isCorrect = picked === item.answerIndex;
          return (
            <fieldset key={item.id} className="fill-item">
              <legend>
                <span className="fill-tag">{item.category}</span>
                <span>
                  問 {idx + 1}：<GuidedText text={item.prompt} links={false} />
                </span>
              </legend>
              <div className="fill-choices" role="group" aria-label={`問 ${idx + 1} の選択肢`}>
                {item.choices.map((choice, cIdx) => {
                  const active = picked === cIdx;
                  const tone = active ? (cIdx === item.answerIndex ? 'correct' : 'wrong') : undefined;
                  return (
                      <button
                        key={choice}
                        type="button"
                        className="fill-choice"
                        data-state={tone}
                        aria-pressed={active}
                        onClick={() => setAnswers({ ...answers, [item.id]: cIdx })}
                      >
                        <span>
                          <GuidedText text={choice} links={false} />
                        </span>
                      </button>
                  );
                })}
              </div>
              <div role="status" aria-live="polite">
                {hasPicked && (
                  <div className={'fill-feedback' + (isCorrect ? ' ok' : ' bad')}>
                    <strong>
                      {isCorrect ? <Check size={16} /> : <X size={16} />}
                      {isCorrect ? '正解' : `正解は「${item.choices[item.answerIndex]}」`}
                    </strong>
                    <CopyText text={item.explanation} />
                  </div>
                )}
              </div>
            </fieldset>
          );
        })}
      </div>
    </section>
  );
}

export function SemanticTable({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: string[];
  rows: string[][];
}) {
  const captionId = useId();
  const labelVars = headers.reduce<Record<string, string>>((acc, h, idx) => {
    acc[`--col-${idx + 1}`] = `"${h.replace(/"/g, '\\"')}"`;
    return acc;
  }, {});

  return (
    <div tabIndex={0} role="region" aria-labelledby={captionId} className="sl-table-wrap">
      <table className="sl-table" style={labelVars as CSSProperties}>
        <caption id={captionId}>{caption}</caption>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, rIdx) => (
            <tr key={cells[0] ?? rIdx}>
              {cells.map((cell, cIdx) =>
                cIdx === 0 ? (
                  <th key={cIdx} scope="row">
                    <GuidedText text={cell} />
                  </th>
                ) : (
                  <td key={cIdx}>
                    <GuidedText text={cell} />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Explanation({ lesson: l }: { lesson: LessonData }) {
  const screens = l.consoleScreens ?? [];
  const hasCaptured = screens.some((s) => Boolean(s.imagePath));
  return (
    <article className="reading">
      <Story story={l.story} defaultOpen={false} />
      {l.foundationIntro && (
        <section className="foundation-bridge">
          <h2>
            <GuidedText text={l.foundationIntro.heading} links={false} />
          </h2>
          <CopyText text={l.foundationIntro.body} />
          {l.foundationIntro.callout && (
            <div className="callout-box">
              <CopyText text={l.foundationIntro.callout} />
            </div>
          )}
        </section>
      )}
      {!!l.identityFlows?.length && <IdentityFlowList items={l.identityFlows} />}
      {!!l.thinkingChart?.length && (
        <section>
          <h2>判断の順序</h2>
          <ol>
            {l.thinkingChart.map((x) => (
              <li key={x.label}>
                <strong>{x.label.replace(/^\d+\.\s*/, '')}</strong>
                <CopyText text={x.detail} />
              </li>
            ))}
          </ol>
        </section>
      )}
      {l.decisionPrinciple && (
        <section className="decision-principle">
          <h2>迷ったときの 1 行判断原則</h2>
          <CopyText text={l.decisionPrinciple} />
        </section>
      )}
      {l.deepDiveParagraphs.map((x) => (
        <section key={x.heading}>
          <h2>
            <GuidedText text={x.heading} links={false} />
          </h2>
          <CopyText text={x.body} />
          {x.callout && (
            <div className="callout-box">
              <CopyText text={x.callout} />
            </div>
          )}
        </section>
      ))}
      {!!l.decisionCases?.length && (
        <section>
          <h2>{l.decisionCasesTitle ?? '具体的な場面別の使い分け'}</h2>
          <SemanticTable
            caption={l.decisionCasesTitle ?? '具体的な場面別の使い分け'}
            headers={['具体的な場面', '選ぶ設計・宛先', 'なぜそこか（別の選択肢だと何が困るか）']}
            rows={l.decisionCases.map((c) => [c.situation, c.choice, c.whyAndTradeoff])}
          />
        </section>
      )}
      {!!l.boundaryQa?.length && (
        <section>
          <h2>迷いやすい境界ケース</h2>
          {l.boundaryQa.map((item) => (
            <Disclosure key={item.question} title={'Q. ' + item.question}>
              <CopyText text={item.answer} />
              {item.takeaway && <CopyText text={'ポイント：' + item.takeaway} />}
            </Disclosure>
          ))}
        </section>
      )}
      {l.flipCondition && (
        <Disclosure title="条件が変わると答えが反転するポイント" defaultOpen>
          <CopyText text={l.flipCondition} />
        </Disclosure>
      )}
      {!!screens.length && (
        <Disclosure title="設定画面を見る（GCP Console）" defaultOpen={hasCaptured}>
          <ConsoleScreenGallery screens={screens} />
        </Disclosure>
      )}
      <section>
        <h2>この単元の用語</h2>
        <LessonTerms lessonId={l.id} expanded />
      </section>
      <section>
        <h2>公式ドキュメント</h2>
        <ul>
          {l.docLinks.map((d) => (
            <li key={d.url}>
              <a href={d.url} target="_blank" rel="noreferrer">
                {d.label} <ArrowUpRight size={15} />
              </a>
            </li>
          ))}
        </ul>
      </section>
      {!!l.ankiCardIds?.length && (
        <section className="anki-strip">
          <h2>対応する Anki カード</h2>
          <p className="sub">{l.ankiCardIds.join(' / ')}</p>
        </section>
      )}
      {l.story.nextBridge && (
        <section className="next-bridge-box">
          <h2>
            <BookOpenText size={18} />
            次の課題へ
          </h2>
          <CopyText text={l.story.nextBridge.teaser} />
          {l.story.nextBridge.nextLessonId && (
            <a className="bridge-link" href={'#' + l.story.nextBridge.nextLessonId + '/0'}>
              {l.story.nextBridge.nextLabel}
              <ArrowRight size={16} />
            </a>
          )}
        </section>
      )}
    </article>
  );
}

function Prediction({
  id,
  legacyKey,
  question,
  placeholder,
}: {
  id: string;
  legacyKey: string;
  question: string;
  placeholder?: string;
}) {
  const [text, set, error] = useStored('note.' + id, '', () => readLegacyState().predictions?.[legacyKey]);
  const prompt = useId();
  return (
    <>
      <p id={prompt}>
        <GuidedText text={question} />
      </p>
      <textarea
        aria-labelledby={prompt}
        placeholder={placeholder ?? '予測とその理由をメモ'}
        value={text}
        onChange={(e) => set(e.currentTarget.value)}
      />
      {error && <p role="alert">保存できません。別の場所にメモを控えてください。</p>}
    </>
  );
}

export function Lab({ lesson: l }: { lesson: LessonData }) {
  const g = l.labGuide;
  return (
    <article className="reading">
      <h2>結果を予測する</h2>
      <p className="sub">メモはこのブラウザに保存されます。機密情報は入力しないでください。</p>
      {(g?.predictions ?? [{ id: 'main', question: l.labPredictionPrompt, placeholder: undefined }]).map((x) => (
        <Prediction
          key={l.id + x.id}
          id={l.id + '.' + x.id}
          legacyKey={l.id + '-' + x.id}
          question={x.question}
          placeholder={x.placeholder}
        />
      ))}
      <section>
        <h2>図を描く（1 枚 1 テーマ）</h2>
        <CopyText text={g?.handDrawTheme ?? '図を閉じて、登場する人やサービスを紙に描いてみましょう。'} />
        {g?.handDrawChecklist.map((x) => (
          <CopyText key={x} text={'・' + x} />
        ))}
      </section>
      {g?.fillInBlanks?.length && (
        <FillInBlankQuiz
          storageKey={'lab-' + l.id}
          items={g.fillInBlanks}
          title={g.fillInBlanksTitle ?? '穴埋めチェック（過密になりやすい論点の確認）'}
          intro="手書き作図に詰め込みにくい権限区分・ログ種別・比較軸は、ここで穴埋めして抜けを確認します。"
        />
      )}
      {g && (
        <section>
          <h2>実機で確かめる</h2>
          <CopyText text={g.sandboxSummary} />
          <p className="sub">
            学習用プロジェクトと復元方法を確認してから進めてください。この画面からコマンドは実行されません。
          </p>
          {g.commandScopeLegend && (
            <div className="callout-box">
              <CopyText text={g.commandScopeLegend} />
            </div>
          )}
          {g.minimalCommands.map((x) => (
            <Disclosure key={x.title} title={x.title}>
              {x.scopeNote && <p className="lab-scope-note">{x.scopeNote}</p>}
              <CopyText text={x.purpose} />
              <CodeBlock text={x.command} />
              <CopyText text={x.observe} />
            </Disclosure>
          ))}
          {[
            { title: g.hiddenActorsTitle, items: g.hiddenActors },
            { title: g.hierarchyLevelsTitle, items: g.hierarchyLevels },
          ].map((x) => (
            <Disclosure key={x.title} title={x.title}>
              {x.items.map((item) => (
                <div key={item.label}>
                  <b>{item.label}</b>
                  <CopyText text={item.detail} />
                </div>
              ))}
            </Disclosure>
          ))}
        </section>
      )}
      <section>
        <h2>声に出して説明する</h2>
        {g?.voiceExplainPrompts.map((x) => (
          <CopyText key={x} text={x} />
        ))}
        <CopyText text={l.miniQuiz.prompt} />
        <Disclosure title="回答例を見る">
          <CopyText text={l.miniQuiz.answer} />
        </Disclosure>
      </section>
      {g?.milestoneNote && (
        <section className="callout-box">
          <h2>{g.milestoneNote.title}</h2>
          <CopyText text={g.milestoneNote.body} />
        </section>
      )}
    </article>
  );
}
