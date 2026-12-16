import { useState } from 'react';

interface Point {
  at: string;
  score: number;
}

const WIDTH = 560;
const HEIGHT = 190;
const LEFT = 40;
const RIGHT = 44;
const TOP = 16;
const BOTTOM = 36;

const day = (at: string) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** One line, in the ink of the language: the pronunciation score of each conversation, oldest first. */
export function PronunciationGraph({ points }: { points: Point[] }) {
  const [over, setOver] = useState<number | null>(null);
  // The scale runs from the ten below the lowest score up to 100, and both ends are written on it.
  const floor = Math.max(0, Math.floor((Math.min(...points.map((p) => p.score)) - 5) / 10) * 10);
  const x = (i: number) => LEFT + ((WIDTH - LEFT - RIGHT) * i) / (points.length - 1);
  const y = (score: number) => TOP + (HEIGHT - TOP - BOTTOM) * (1 - (score - floor) / (100 - floor));
  const last = points.length - 1;
  const step = (WIDTH - LEFT - RIGHT) / last;
  const shown = over === null ? undefined : points[over];

  return (
    <div className="graph">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Pronunciation by conversation: ${points.map((p) => `${day(p.at)}, ${p.score}`).join('; ')}`}
        onPointerLeave={() => setOver(null)}
      >
        {[floor, (floor + 100) / 2, 100].map((score) => (
          <g key={score}>
            <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(score)} y2={y(score)} className="graph-rule" />
            <text x={LEFT - 10} y={y(score) + 5} textAnchor="end">
              {score}
            </text>
          </g>
        ))}
        {over !== null && <line x1={x(over)} x2={x(over)} y1={TOP} y2={HEIGHT - BOTTOM} className="graph-hair" />}
        <polyline points={points.map((p, i) => `${x(i)},${y(p.score)}`).join(' ')} className="graph-line" />
        {points.map((p, i) => (i === last || i === over ? <circle key={i} cx={x(i)} cy={y(p.score)} r={4.5} className="graph-dot" /> : null))}
        {over === null && (
          <text x={x(last) + 10} y={y(points[last]!.score) + 5} className="graph-value">
            {points[last]!.score}
          </text>
        )}
        <text x={LEFT} y={HEIGHT - 8}>
          {day(points[0]!.at)}
        </text>
        <text x={WIDTH - RIGHT} y={HEIGHT - 8} textAnchor="end">
          {day(points[last]!.at)}
        </text>
        {points.map((_, i) => (
          <rect key={i} x={x(i) - step / 2} y={0} width={step} height={HEIGHT} fill="transparent" onPointerEnter={() => setOver(i)} />
        ))}
      </svg>
      {shown && over !== null && (
        <p className="graph-tip t-gloss" style={{ left: `${(x(over) / WIDTH) * 100}%`, top: `${(y(shown.score) / HEIGHT) * 100}%` }}>
          {day(shown.at)}: {shown.score}
        </p>
      )}
    </div>
  );
}
