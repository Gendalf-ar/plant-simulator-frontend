import type { PlantNature } from '../../types/plant';
import { NATURE_TRAITS } from '../../utils/nature';

const COLORS = { plus: 'text-green-700 dark:text-green-400', minus: 'text-amber-700 dark:text-amber-300', none: 'text-surface-500 dark:text-surface-400' };

/** Чем растение отличается от обычного своего сорта */
export const NatureTraits = ({ nature }: { nature: PlantNature }) => (
  <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm min-[360px]:grid-cols-2">
    {NATURE_TRAITS.map(({ key, label }) => {
      const value = nature[key];
      return (
        <div key={key} className="flex justify-between gap-2">
          <dt className="text-surface-600 dark:text-surface-300">{label}</dt>
          <dd className={`font-bold tabular-nums whitespace-nowrap ${COLORS[value > 0 ? 'plus' : value < 0 ? 'minus' : 'none']}`}>{value > 0 ? '+' : value < 0 ? '−' : ''}{Math.abs(value)}%</dd>
        </div>
      );
    })}
  </dl>
);
