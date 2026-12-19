import { OUTLINE, getPot, getSubstrate, mix, rnd } from './artUtils';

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
  const body = `M ${-top} 2 L ${-bottom} ${height - 5} Q 0 ${height + 5} ${bottom} ${height - 5} L ${top} 2 Z`;

  return (
    <g strokeLinejoin="round">
      <ellipse cx={0} cy={height} rx={bottom + 9} ry={5} fill="#000" opacity={0.22} />
      <path d={body} fill={color} stroke={OUTLINE} strokeWidth={2} />
      {/* Тень справа и блик слева */}
      <path
        d={`M ${top * 0.35} 4 L ${bottom * 0.4} ${height - 2} Q ${bottom * 0.8} ${height - 2} ${bottom - 1.5} ${height - 6} L ${top - 2} 4 Z`}
        fill="#000"
        opacity={0.17}
      />
      <path d={`M ${-top + 9} 13 L ${-bottom + 5} ${height - 11}`} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.3} />
      {fabric && (
        <g fill="none" stroke="#262a34" strokeWidth={2}>
          <path d={`M ${-top + 5} 15 q -11 6 1 15`} />
          <path d={`M ${top - 5} 15 q 11 6 -1 15`} />
          <path d={`M ${-bottom + 3} ${height - 10} Q 0 ${height - 1} ${bottom - 3} ${height - 10}`} strokeDasharray="3 3" strokeWidth={1} />
        </g>
      )}
      <path
        d={`M ${-top - 3} 0 L ${-top} 9 Q 0 ${ry + 13} ${top} 9 L ${top + 3} 0 Z`}
        fill={mix(rim, color, 0.35)}
        stroke={OUTLINE}
        strokeWidth={2}
      />
      <ellipse rx={top + 3} ry={ry + 2} fill={rim} stroke={OUTLINE} strokeWidth={2} />
      <ellipse cy={0.6} rx={top - 2} ry={ry - 0.8} fill={soilColor} stroke={mix(soilColor, '#000000', 0.4)} strokeWidth={1.2} />
      {Array.from({ length: 22 }, (_, i) => {
        const a = rnd(i + 1) * Math.PI * 2;
        const r = Math.sqrt(rnd(i + 40)) * 0.86;
        return (
          <circle
            key={i}
            cx={Math.cos(a) * r * (top - 4)}
            cy={0.6 + Math.sin(a) * r * (ry - 2.5)}
            r={soil.size * (0.6 + rnd(i + 80) * 0.6)}
            fill={grainColor}
          />
        );
      })}
    </g>
  );
};
