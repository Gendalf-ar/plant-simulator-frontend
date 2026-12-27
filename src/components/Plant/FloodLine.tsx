import type { PlantState } from '../../types/plant';
import { FLOOD_LIMIT, getFloodState, isDead, isWetEnough } from '../../utils/flooding';
import { findSystem } from '../../utils/hydro';

/** Залита ли земля и что с этим делать */
export const FloodLine = ({ plant }: { plant: PlantState }) => {
  if (findSystem(plant.potId)) return null;
  const state = getFloodState(plant);
  const flood = Math.round(plant.flood ?? 0);
  if (isDead(plant)) {
    return <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm font-medium text-red-900 dark:bg-red-900/40 dark:text-red-100">Растение погибло: корни сгнили от перелива. Уберите его и посадите новое.</p>;
  }
  if (state === 'none') {
    return isWetEnough(plant) ? <p className="text-sm text-surface-600 dark:text-surface-300">Земля мокрая, поливать рано.</p> : null;
  }
  return (
    <section role="alert" className={`rounded-xl p-3 text-sm ${state === 'rot' ? 'bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-100' : 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100'}`}>
      <h3 className="font-bold">{state === 'rot' ? 'Корни гниют' : 'Земля залита'}</h3>
      <p className="mt-1">
        {state === 'rot' ? 'Корни задыхаются в воде, здоровье падает. Растение может погибнуть.' : 'Корням не хватает воздуха, рост замедлился.'}
        {' '}Не поливайте, пока земля не просохнет.
      </p>
      <div className="mt-2 flex justify-between text-xs"><span>Перелив</span><span className="tabular-nums">{flood}, опасно с {FLOOD_LIMIT}</span></div>
      <div className="meter mt-1 h-2 w-full"><div className={state === 'rot' ? 'bg-red-500' : 'bg-amber-500'} style={{ width: `${flood}%` }} /></div>
    </section>
  );
};
