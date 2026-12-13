import { useId, type ReactNode } from 'react';
import { ChoiceGroup } from '../ui';
import './studyPlot.css';

export function Plot({
  question,
  controls,
  caption,
  height,
  description,
  children,
}: {
  question: string;
  controls?: ReactNode;
  caption: ReactNode;
  height: number;
  description: string;
  children: ReactNode;
}) {
  return (
    <figure className="study-plot">
      <div className="plot-question">
        <h2>{question}</h2>
        {controls}
      </div>
      <div className="sheet plot-paper">
        <svg role="img" aria-label={description} viewBox={'0 0 340 ' + height}>
          {children}
        </svg>
      </div>
      <figcaption aria-live="polite">{caption}</figcaption>
    </figure>
  );
}

export function Switch({
  label,
  choices,
  state,
}: {
  label: string;
  choices: string[];
  state: [number, (i: number) => void];
}) {
  return <ChoiceGroup label={label} choices={choices} value={state[0]} onChange={state[1]} />;
}

type Tone = 'ink' | 'green' | 'bad' | 'muted';
export function Mark({
  x,
  y,
  children,
  tone = 'ink',
  small = false,
  align = 'middle',
}: {
  x: number;
  y: number;
  children: ReactNode;
  tone?: Tone;
  small?: boolean;
  align?: 'middle' | 'start' | 'end';
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={align}
      fill={'var(--' + tone + ')'}
      fontSize={small ? 12 : 14}
      fontWeight={small ? 500 : 680}
    >
      {children}
    </text>
  );
}
export function Box({
  x,
  y,
  w,
  h = 40,
  label,
  detail,
  tone = 'ink',
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  label: string;
  detail?: string;
  tone?: Tone;
}) {
  const fill = { ink: 'white', green: '#d1f4df', bad: '#ffebe4', muted: '#f7faf8' }[tone];
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="8"
        fill={fill}
        stroke={'var(--' + tone + ')'}
        strokeDasharray={tone === 'muted' ? '4 4' : undefined}
      />
      <Mark x={x + w / 2} y={y + h / 2 + (detail ? -4 : 5)} tone={tone}>
        {label}
      </Mark>
      {detail && (
        <Mark small x={x + w / 2} y={y + h / 2 + 13} tone={tone}>
          {detail}
        </Mark>
      )}
    </g>
  );
}
export function Arrow({ d, tone = 'green', dashed = false }: { d: string; tone?: Tone; dashed?: boolean }) {
  const id = useId();
  const color = 'var(--' + tone + ')';
  return (
    <g>
      <defs>
        <marker id={id} markerWidth="6" markerHeight="6" refX="5.5" refY="3" orient="auto">
          <path d="M0 0L6 3L0 6Z" fill={color} />
        </marker>
      </defs>
      <path
        d={d}
        stroke={color}
        strokeWidth="1.8"
        strokeDasharray={dashed ? '5 3' : undefined}
        fill="none"
        markerEnd={'url(#' + id + ')'}
      />
    </g>
  );
}
