import { getPhColor } from '../../utils/phGame';
import type { Jar } from '../../utils/phGame';

/** Чем больше сосуд, тем шире колба */
const WIDTHS: Record<number, number> = { 2: 58, 5: 78, 10: 100 };

export const Beaker = ({ jar, pour }: { jar: Jar; pour: -1 | 0 | 1 }) => {
  const w = WIDTHS[jar.liters] ?? 78;
  const color = getPhColor(jar.shown);
  const top = 72;
  const bottom = 150;
  return (
    <svg viewBox="-80 0 160 166" className="mx-auto h-56 w-full" aria-hidden="true">
      <defs>
        <linearGradient id="beaker-shine" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0.5} /><stop offset="0.22" stopColor="#fff" stopOpacity={0.08} />
          <stop offset="0.8" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.2} />
        </linearGradient>
      </defs>
      <ellipse cx={0} cy={156} rx={w * 0.62} ry={6} fill="#000" opacity={0.14} />
      <path d={`M${-w / 2 + 3} ${top} V${bottom - 8} Q${-w / 2 + 3} ${bottom - 1} ${-w / 2 + 11} ${bottom - 1} H${w / 2 - 11} Q${w / 2 - 3} ${bottom - 1} ${w / 2 - 3} ${bottom - 8} V${top} Z`} fill={color} />
      <ellipse cx={0} cy={top} rx={w / 2 - 3} ry={5} fill={color} stroke="#fff" strokeOpacity={0.55} strokeWidth={1.4} />
      <path d={`M${-w / 2 - 3} 44 Q${-w / 2} 46 ${-w / 2} 50 V${bottom - 8} Q${-w / 2} ${bottom + 2} ${-w / 2 + 10} ${bottom + 2} H${w / 2 - 10} Q${w / 2} ${bottom + 2} ${w / 2} ${bottom - 8} V50 Q${w / 2} 46 ${w / 2 + 3} 44`} fill="url(#beaker-shine)" stroke="#8fa9b5" strokeWidth={2.4} strokeLinecap="round" />
      <ellipse cx={0} cy={45} rx={w / 2 + 2} ry={5} fill="none" stroke="#8fa9b5" strokeWidth={2} />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${w / 2 - 6} ${86 + i * 16} h${i % 2 ? -7 : -12}`} stroke="#fff" strokeOpacity={0.75} strokeWidth={1.6} strokeLinecap="round" />)}
      {pour !== 0 && (
        <g fill={getPhColor(pour < 0 ? 4 : 9)}>
          {[0, 1, 2].map((i) => <path key={i} className="game-drop" style={{ animationDelay: `${i * -0.15}s` }} d="M0 0 Q5 8 5 11 A5 5 0 0 1 -5 11 Q-5 8 0 0 Z" />)}
        </g>
      )}
    </svg>
  );
};
