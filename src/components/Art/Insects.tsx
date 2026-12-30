import { rnd } from './artUtils';
import { Fade } from './Fade';
import { LEAF_POINTS } from './leafPoints';

/** Колонии тли: мелкие светло-зелёные насекомые */
const Aphids = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g>
    {points.flatMap(([x, y], i) => Array.from({ length: 3 }, (_, k) => {
      const n = i * 3 + k;
      return (
        <g key={n} transform={`translate(${x + (rnd(n) - 0.5) * 8 * size} ${y + (rnd(n + 40) - 0.5) * 6 * size}) rotate(${rnd(n + 80) * 360}) scale(${size * (0.75 + rnd(n + 9) * 0.4)})`}>
          <g className="art-crawl" style={{ animationDelay: `${-rnd(n) * 5}s` }}>
            <path d="M -1.6 1.9 L -0.8 0 L -1.6 -1.9 M 0 2.2 L 0 -2.2 M 1.8 1.9 L 0.9 0 L 1.8 -1.9" stroke="#4e5a1e" strokeWidth={0.32} fill="none" />
            <ellipse rx={2.1} ry={1.4} fill="#c3d95c" />
            <ellipse cx={-0.4} cy={-0.45} rx={1} ry={0.5} fill="#eef6bd" opacity={0.8} />
            <circle cx={2} r={0.75} fill="#93a838" />
          </g>
        </g>
      );
    }))}
  </g>
);

/** Паутинный клещ: нити между листьями и рыжие точки. Проколы на листьях сняты отдельно */
const Mites = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g>
    {points.flatMap(([x, y], i) => Array.from({ length: 7 }, (_, k) => {
      const n = i * 7 + k + 400;
      return <circle key={n} cx={x + (rnd(n) - 0.5) * 11 * size} cy={y + (rnd(n + 1) - 0.5) * 7 * size} r={size * (0.45 + rnd(n + 2) * 0.35)} fill={k < 2 ? '#c4481f' : '#f2eeb0'} opacity={0.95} />;
    }))}
    <g fill="none" stroke="#fff" strokeWidth={0.32 * size} opacity={0.6}>
      {points.slice(1).map(([x, y], i) => {
        const [fromX, fromY] = points[i];
        return Math.hypot(x - fromX, y - fromY) < 40 && [0, 4, 8].map((d) => (
          <path key={`${i}-${d}`} d={`M ${fromX} ${fromY - d * size} Q ${(fromX + x) / 2} ${(fromY + y) / 2 + d * size} ${x} ${y + (d - 4) * size}`} />
        ));
      })}
    </g>
  </g>
);

/** Белокрылка: белые мушки на листьях и рядом с ними */
const Whiteflies = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g>
    {points.flatMap(([x, y], i) => Array.from({ length: 2 }, (_, k) => {
      const n = i * 2 + k + 600;
      return (
        <g key={n} transform={`translate(${x + (rnd(n) - 0.5) * 16 * size} ${y - rnd(n + 1) * 9 * size}) rotate(${rnd(n + 2) * 80 - 40}) scale(${size * (0.8 + rnd(n + 3) * 0.4)})`}>
          <g className="art-crawl" style={{ animationDelay: `${-rnd(n) * 5}s` }}>
            <path d="M 0 -1.6 Q -3.6 0 -2.6 3.2 Q -0.6 3.2 0 0.4 Q 0.6 3.2 2.6 3.2 Q 3.6 0 0 -1.6 Z" fill="#fff" stroke="#8d9a86" strokeWidth={0.4} />
            <circle cy={-1.6} r={0.9} fill="#e6d27a" stroke="#8a7a3a" strokeWidth={0.25} />
          </g>
        </g>
      );
    }))}
  </g>
);

/** Божьи коровки на листьях, пока они в саду */
const Ladybugs = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g>
    {points.filter((_, i) => i % 3 === 1).slice(0, 3).map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${rnd(i + 800) * 360}) scale(${size * 1.25})`}>
        <g className="art-crawl" style={{ animationDelay: `${-i * 1.7}s` }}>
          <circle cx={3.1} r={1.5} fill="#1d1a18" />
          <ellipse rx={3.4} ry={2.9} fill="#d9301c" stroke="#5a120a" strokeWidth={0.4} />
          <path d="M -3.4 0 H 3" stroke="#1d1a18" strokeWidth={0.5} />
          {[[1.2, 1.3], [1.2, -1.3], [-1.2, 1.5], [-1.2, -1.5]].map(([cx, cy]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={0.65} fill="#1d1a18" />)}
          <ellipse cx={0.6} cy={-1.1} rx={1.3} ry={0.5} fill="#fff" opacity={0.35} />
        </g>
      </g>
    ))}
  </g>
);

interface InsectsProps {
  /** Снимок куста: по нему берутся места на листьях */
  base: string;
  size: number;
  ailments: string[];
  hasLadybugs: boolean;
}

/** Все, кто ползает и летает по растению */
const Insects = ({ base, size, ailments, hasLadybugs }: InsectsProps) => {
  const points = LEAF_POINTS[base] ?? [];
  return (
    <>
      <Fade show={ailments.includes('aphids')}><Aphids points={points.slice(0, 6)} size={size} /></Fade>
      <Fade show={ailments.includes('mites')}><Mites points={points} size={size} /></Fade>
      <Fade show={ailments.includes('whitefly')}><Whiteflies points={points.slice(0, 7)} size={size} /></Fade>
      <Fade show={hasLadybugs}><Ladybugs points={points} size={size} /></Fade>
    </>
  );
};

export default Insects;
