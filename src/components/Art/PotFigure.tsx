import { getPot, getSubstrate, ink, mix, rnd } from './artUtils';

interface PotFigureProps {
  potId?: string | null;
  substrateId?: string | null;
  /** Влажность субстрата 0–100: мокрая земля темнее */
  moisture?: number;
}

/** Горшок с субстратом. Точка 0,0 – центр поверхности земли */
export const PotFigure = ({ potId, substrateId, moisture = 60 }: PotFigureProps) => {
  const { top, bottom, height, color, rim, fabric } = getPot(potId);
  const soil = getSubstrate(substrateId);
  const dark = (moisture / 100) * 0.35;
  const soilColor = mix(soil.color, '#1d120a', dark);
  const grainColor = mix(soil.grain, '#1d120a', dark);
  const ry = top * 0.2;
  const line = ink(color);
  // Градиенты зависят только от горшка, поэтому одинаковые id на странице безопасны
  const id = `pot-${color.slice(1)}`;

  return (
    <g strokeLinejoin="round">
      <defs>
        <linearGradient id={`${id}-body`}>
          <stop offset="0" stopColor={mix(color, '#ffffff', 0.12)} />
          <stop offset="0.28" stopColor={mix(color, '#ffffff', 0.34)} />
          <stop offset="0.6" stopColor={color} />
          <stop offset="1" stopColor={mix(color, '#1b2430', 0.32)} />
        </linearGradient>
        <linearGradient id={`${id}-rim`}>
          <stop offset="0" stopColor={rim} />
          <stop offset="0.3" stopColor={mix(rim, '#ffffff', 0.45)} />
          <stop offset="1" stopColor={mix(rim, '#1b2430', 0.16)} />
        </linearGradient>
      </defs>
      <ellipse cx={0} cy={height} rx={bottom + 11} ry={5.5} fill="#1b2430" opacity={0.2} />
      <path
        d={`M ${-top} 2 L ${-bottom - 1} ${height - 7} Q ${-bottom} ${height - 2} ${-bottom + 5} ${height - 1} Q 0 ${height + 3} ${bottom - 5} ${height - 1} Q ${bottom} ${height - 2} ${bottom + 1} ${height - 7} L ${top} 2 Z`}
        fill={`url(#${id}-body)`}
        stroke={line}
        strokeWidth={1.4}
      />
      {/* Тень от бортика */}
      <path d={`M ${-top + 0.8} 9 Q 0 ${ry + 14} ${top - 0.8} 9 L ${top - 2} 15 Q 0 ${ry + 21} ${-top + 2} 15 Z`} fill="#1b2430" opacity={0.17} />
      {fabric ? (
        <g fill="none" strokeLinecap="round">
          <path d={`M ${-top + 6} 17 q -13 7 1 17 M ${top - 6} 17 q 13 7 -1 17`} stroke={line} strokeWidth={4.4} />
          <path d={`M ${-top + 6} 17 q -13 7 1 17 M ${top - 6} 17 q 13 7 -1 17`} stroke={rim} strokeWidth={2} />
          <path d={`M ${-bottom + 3} ${height - 8} Q 0 ${height - 2} ${bottom - 3} ${height - 8}`} stroke={mix(color, '#ffffff', 0.45)} strokeDasharray="3 3.4" strokeWidth={1.1} />
        </g>
      ) : (
        <path d={`M ${-bottom - 3} ${height * 0.62} Q 0 ${height * 0.62 + 8} ${bottom + 3} ${height * 0.62}`} fill="none" stroke={mix(rim, '#ffffff', 0.3)} strokeWidth={2.4} opacity={0.6} />
      )}
      <path d={`M ${-top + 10} 19 L ${-bottom + 4} ${height - 12}`} stroke="#fff" strokeWidth={3.4} strokeLinecap="round" opacity={0.42} />
      <path
        d={`M ${-top - 4} 0 L ${-top - 2} 8 Q 0 ${ry + 14} ${top + 2} 8 L ${top + 4} 0 Z`}
        fill={`url(#${id}-rim)`}
        stroke={line}
        strokeWidth={1.4}
      />
      <ellipse rx={top + 4} ry={ry + 2.4} fill={mix(rim, '#ffffff', 0.28)} stroke={line} strokeWidth={1.4} />
      <ellipse cy={0.8} rx={top - 1.6} ry={ry - 0.8} fill={soilColor} />
      <path d={`M ${-top + 2} 0 A ${top - 1.6} ${ry - 0.8} 0 0 1 ${top - 2} 0 Q 0 ${-ry * 0.55} ${-top + 2} 0 Z`} fill="#000" opacity={0.28} />
      {Array.from({ length: 24 }, (_, i) => {
        const a = rnd(i + 1) * Math.PI * 2;
        const r = Math.sqrt(rnd(i + 40)) * 0.86;
        return (
          <circle
            key={i}
            cx={Math.cos(a) * r * (top - 4)}
            cy={0.8 + Math.sin(a) * r * (ry - 2.5)}
            r={soil.size * (0.6 + rnd(i + 80) * 0.6)}
            fill={i % 3 ? grainColor : mix(grainColor, '#ffffff', 0.22)}
          />
        );
      })}
    </g>
  );
};
