import { useState } from 'react';
import { ChoiceGroup } from '../ui/Diagrams';
import { Playback, usePlayback } from '../ui/Playback';
import './timelines.css';

type Player = ReturnType<typeof usePlayback>;

function Moments({ player, events }: { player: Player; events: [number, string][] }) {
  const active = events.filter(([time]) => time <= player.position).length - 1;
  return (
    <div className="moments">
      {events.map(([time, title], i) => (
        <button key={time} aria-pressed={i === active} onClick={() => player.seek(time)}>
          <small>{time}秒</small>
          {title}
        </button>
      ))}
    </div>
  );
}

export function Rollback({ player, initial }: { player: Player; initial: number }) {
  const [slow, setSlow] = useState(1);
  const t = player.position;
  const finish = slow ? 15 : 7;
  const samples = [
    { name: 'A', version: 'v2', start: 0, end: 2 },
    { name: 'B', version: 'v2', start: 5, end: finish },
    { name: 'C', version: 'v1', start: 9, end: 11 },
    { name: 'D', version: 'v1', start: 16, end: 18 },
  ];
  const message =
    t < 2
      ? '新版は Ready。認証を通った検索 A が新版で処理中。'
      : t < 4
        ? 'A が 500 を返した。新版に問題があるため、旧版に戻す。'
        : t < 5
          ? '旧版100%を指定。反映中はどちらの版にも届き得る。'
          : t < 8
            ? '反映中に B が新版へ到着。受付済みの処理はその版で完了する。'
            : t < finish
              ? '新規の検索は旧版へ。新版で始まった B はまだ処理中。'
              : t < 18
                ? slow
                  ? 'B が遅れて 500 を返した。旧版への切り替え後も、新版の応答は残る。'
                  : 'B の 500 は反映前に返った。反映後に受け付けた検索の結果を追おう。'
                : '抜粋した検索のエラーは、反映前の受付で2/2件、反映後は0/2件。実運用では版別ログとエラー率の低下を確認する。';
  return (
    <section className="time-demo" aria-label="切り戻しの経過">
      <b>検索 B にかかる時間（秒数は例）</b>
      <ChoiceGroup
        label="検索 B の処理時間"
        choices={['速い · 2秒', '遅い · 10秒']}
        value={slow}
        onChange={setSlow}
      />
      <Moments
        player={player}
        events={[
          [0, '検索'],
          [2, '障害'],
          [4, '指定'],
          [8, '反映'],
          [18, '確認'],
        ]}
      />
      <div className="route-state">
        <span>
          指定配分<b>{t < 4 ? '新版 ' + initial + '%' : '旧版 100%'}</b>
        </span>
        <span>
          新規の行き先
          <b>{t < 4 ? (initial === 100 ? '新版' : '旧版・新版') : t < 8 ? '切り替え中' : '旧版のみ'}</b>
        </span>
      </div>
      <div className="request-chart">
        {samples.map(({ name, version, start, end }) => {
          const state = t < start ? '未受付' : t < end ? '処理中' : version === 'v2' ? '500' : '200';
          return (
            <div className="request-row" key={name}>
              <b>
                {name} {version}
              </b>
              <div className="request-track" aria-label={start + '秒から' + end + '秒まで'}>
                <div
                  className={'interval ' + version}
                  style={{ left: start * 5 + '%', width: (end - start) * 5 + '%' }}
                >
                  <i style={{ width: Math.max(0, Math.min(1, (t - start) / (end - start))) * 100 + '%' }} />
                </div>
                <i className="now-line" style={{ left: t * 5 + '%' }} />
              </div>
              <strong className={state === '500' ? 'failed' : ''}>{state}</strong>
            </div>
          );
        })}
        <div className="request-row">
          <small>秒</small>
          <div className="time-axis">
            {[0, 4, 8, 12, 16, 20].map((n) => (
              <span key={n} style={{ left: n * 5 + '%' }}>
                {n}
              </span>
            ))}
          </div>
        </div>
      </div>
      <Playback player={player} label={message} />
      <p className="time-note" aria-live="polite">
        {message}
      </p>
      <small>
        通常URLの検索4件を抜粋（配分比率を再現する標本ではありません）。帯は受付から応答まで、黄色は切り替え中、縦線は現在時刻。同じ時刻でBの速さを切り替えて比較できます。
      </small>
    </section>
  );
}

// All requests arrive together. Batches start at multiples of duration before the deadline.
const deadline = 10;
function batch(total: number, slots: number, duration: number, t: number) {
  const waves = Math.min(Math.ceil(deadline / duration), Math.ceil(total / slots));
  const completed = Math.min(total, Math.min(waves, Math.floor(t / duration)) * slots);
  const accepted = Math.min(total, Math.min(waves, Math.floor(t / duration) + 1) * slots);
  return {
    completed,
    running: accepted - completed,
    waiting: t < deadline ? total - accepted : 0,
    expired: t >= deadline ? total - accepted : 0,
  };
}

export function QueueRace({
  total,
  instances,
  per,
  hidden,
}: {
  total: number;
  instances: number;
  per: number;
  hidden: boolean;
}) {
  const slots = instances * per;
  const player = usePlayback(13, 1, hidden);
  const t = player.position;
  return (
    <section className="time-demo" aria-label="処理時間と待ち行列">
      <b>
        {total}件が到着。{instances}台 × {per}枠 ＝ {slots}枠
      </b>
      <small>
        全件同時到着・起動済み、待機期限10秒の例。処理を始めた分は期限を過ぎても続きます。実際の期限は起動時間にも左右されます。青い帯の白線は処理の進み具合です。
      </small>
      <Moments
        player={player}
        events={[
          [0, '到着'],
          [4, '空き'],
          [10, '期限'],
          [12, '結果'],
        ]}
      />
      {[4, 12].map((duration) => {
        const s = batch(total, slots, duration, t);
        const items = [
          ['完了', s.completed],
          ['処理中', s.running],
          ['待機', s.waiting],
          ['429', s.expired],
        ] as const;
        return (
          <div className="queue-lane" key={duration}>
            <div className="queue-title">
              <b>1件 {duration}秒</b>
              <span>
                {s.running ? '次の完了まで ' + Math.ceil(duration - (t % duration)) + '秒' : '処理終了'}
              </span>
            </div>
            <div className="count-bar" aria-hidden="true">
              {items.map(([key, n], i) => (
                <span key={key} className={'count-' + i} style={{ width: (n / total) * 100 + '%' }}>
                  {i === 1 && <i style={{ left: ((t % duration) / duration) * 100 + '%' }} />}
                </span>
              ))}
            </div>
            <div className="count-labels" aria-live="polite">
              {items.map(([key, n], i) => (
                <span key={key}>
                  <i className={'count-' + i} />
                  {key}
                  <b>{n}件</b>
                </span>
              ))}
            </div>
          </div>
        );
      })}
      <Playback player={player} label="待ち行列の経過" />
      <p className="time-note">
        {total <= slots
          ? '全件がすぐ処理を開始。遅くても待機期限による429は出ません。'
          : t < deadline
            ? '待機期限まであと ' +
              Math.ceil(deadline - t) +
              ' 秒。処理が終わるたびに、空いた枠へ待機分が入ります。'
            : '10秒時点で待機していた検索だけが429に。処理中の検索は完了まで続きます。'}
      </p>
    </section>
  );
}
