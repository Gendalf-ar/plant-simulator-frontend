import { getPot, getSubstrate, mix, rnd } from './artUtils';
import { Shot } from './Shot';

interface PotFigureProps {
  potId?: string | null;
  substrateId?: string | null;
  /** Влажность субстрата 0–100: мокрая земля темнее */
  moisture?: number;
}

/** Горшок с субстратом. Точка 0,0 – центр поверхности земли */
export const PotFigure = ({ potId, substrateId, moisture = 60 }: PotFigureProps) => {
  const { id, top, bottom, height } = getPot(potId);
  const soil = getSubstrate(substrateId);
  const dark = (moisture / 100) * 0.35;
  const soilColor = mix(soil.color, '#1d120a', dark);
  const rx = top - 1.6;
  const ry = top * 0.2 - 0.8;

  return (
    <g>
      <ellipse cy={height} rx={bottom + 11} ry={5.5} fill="#1b2430" opacity={0.24} />
      <Shot name={id} half={1.4} at={-0.49} k={50} />
      <ellipse cy={0.8} rx={rx} ry={ry} fill={soilColor} />
      {Array.from({ length: 70 }, (_, i) => {
        const a = rnd(i + 1) * Math.PI * 2;
        const grain = soil.getGrain(i + 360);
        const r = Math.sqrt(rnd(i + 90)) * 0.94;
        return (
          <circle
            key={i}
            cx={Math.cos(a) * r * (rx - 1.5)}
            cy={0.8 + Math.sin(a) * r * (ry - 1.2)}
            r={grain.size * (0.35 + rnd(i + 180) * 0.6)}
            fill={mix(mix(grain.grain, '#1d120a', dark), i % 3 ? '#1d120a' : '#ffffff', rnd(i + 270) * 0.3)}
          />
        );
      })}
      {/* Тень бортика на земле */}
      <path d={`M ${-rx} 0.8 A ${rx} ${ry} 0 0 1 ${rx} 0.8 Q 0 ${-ry * 0.7} ${-rx} 0.8 Z`} fill="#000" opacity={0.3} />
    </g>
  );
};
