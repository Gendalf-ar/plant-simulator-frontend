import { ALL_SCENTS, SCENTS } from '../../config/seeds/scents';
import { findStrain } from '../../config/seeds/registry';
import { useGameStore } from '../../store/gameStore';
import { describeStrength } from '../../utils/scent';
import { Card } from '../UI';

const MUTED = 'text-xs text-surface-500 dark:text-surface-400';

/** Страница книги: какие запахи игрок уже получал и у какого сорта они вышли сильнее всего */
export const ScentBook = () => {
  const book = useGameStore((s) => s.scentBook);
  const known = ALL_SCENTS.filter((s) => book[s]);
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-semibold text-surface-800 dark:text-surface-100">Коллекция запахов</h2>
        <span className={`tabular-nums ${MUTED}`}>{known.length} из {ALL_SCENTS.length}</span>
      </div>
      <p className="mt-1 text-sm text-surface-700 dark:text-surface-200">У каждого сорта канны свой запах. Здесь лучшее, что вышло у вас при сборе и выдержке.</p>
      <ul className="mt-2">
        {ALL_SCENTS.map((s) => {
          const best = book[s];
          return (
            <li key={s} className="flex items-center justify-between gap-3 border-b border-surface-100 py-2 text-sm last:border-0 dark:border-surface-700">
              <span className={best ? 'font-bold text-surface-800 dark:text-surface-100' : 'text-surface-600 dark:text-surface-300'}>
                {SCENTS[s].name}
                {best && <span className={`block font-normal ${MUTED}`}>{findStrain(best.strainId)?.name ?? 'удалённый сорт'}</span>}
              </span>
              <span className="text-right text-xs tabular-nums text-surface-700 dark:text-surface-200">{best ? `${describeStrength(best.strength)}, ${best.strength} из 100` : 'ещё не встречался'}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};
