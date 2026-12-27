import { useMemo } from 'react';
import { parseMix } from '../../utils/soil';
import type { Recipe } from '../../utils/soil';
import { getSoilLook, mix, rnd } from '../Art/artUtils';

/** Горсть смеси: крупинок каждого вида столько, какова его доля */
export const SoilPicture = ({ recipe, className }: { recipe: Recipe; className?: string }) => {
  const { color, getGrain } = useMemo(() => getSoilLook(recipe), [recipe]);
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" className={className}>
      <circle r={48} fill={mix(color, '#1d120a', 0.35)} />
      {Array.from({ length: 230 }, (_, i) => {
        const { grain, size } = getGrain(i + 360);
        const angle = rnd(i + 1) * Math.PI * 2;
        const distance = Math.sqrt(rnd(i + 90)) * 43;
        const radius = size * (0.9 + rnd(i + 180) * 1.1);
        const [x, y] = [Math.cos(angle) * distance, Math.sin(angle) * distance];
        return (
          <g key={i}>
            <circle cx={x + 0.5} cy={y + 0.8} r={radius} fill="#120b06" opacity={0.45} />
            <circle cx={x} cy={y} r={radius} fill={mix(grain, i % 3 ? '#1d120a' : '#ffffff', rnd(i + 270) * 0.3)} />
          </g>
        );
      })}
    </svg>
  );
};

export const MixPicture = ({ id, className }: { id: string; className?: string }) => {
  const recipe = useMemo(() => parseMix(id), [id]);
  return recipe && <SoilPicture recipe={recipe} className={className} />;
};
