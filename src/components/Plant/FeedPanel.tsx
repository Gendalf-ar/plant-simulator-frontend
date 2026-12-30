import { usePlantStore } from '../../store/plantStore';
import { useGameStore } from '../../store/gameStore';
import { isMystery } from '../../utils/exam';
import { useNotification } from '../../hooks/useNotification';
import type { PlantState } from '../../types/plant';
import { ELEMENT_NAMES, ELEMENTS, getFeedPlan, getFeedState, getPpm, getShortage, getYieldFactor, SALT_LIMIT } from '../../utils/nutrition';
import { NPK_ENOUGH } from '../../utils/conditions';
import { Button } from '../UI';

const SHORTAGE = {
  n: 'Не хватает азота. Нижние листья желтеют. Его много в удобрении для роста.',
  p: 'Не хватает фосфора. Листья тускнеют, снизу становятся лиловыми. Он есть в удобрении для цветения.',
  k: 'Не хватает калия. Края листьев буреют. Его больше всего в удобрении для цветения.',
};

/** Питание растения: запас N, P и K, соли и прогноз урожая */
export const FeedPanel = ({ plant, isHydro = false }: { plant: PlantState; isHydro?: boolean }) => {
  const flushPlant = usePlantStore((s) => s.flushPlant);
  const { success } = useNotification();
  const levels = { n: plant.nitrogen, p: plant.phosphorus, k: plant.potassium };
  const salts = Math.round(plant.salts ?? 0);
  const state = getFeedState(plant);
  const shortage = getShortage(plant);
  const change = Math.round((getYieldFactor(plant) - 1) * 100);
  const isSeed = plant.stage === 'seed';
  // Причину игрок ищет сам, в осмотре выше
  const isBurnHidden = useGameStore((s) => state === 'burn' && isMystery(plant, 'salty', s));

  return (
    <section className="rounded-xl bg-surface-50 p-3 text-sm text-surface-700 dark:bg-surface-700 dark:text-surface-200">
      <h3 className="font-bold">Питание</h3>
      <p className="mt-1">
        {isSeed ? 'Семени удобрения пока не нужны.'
          : isBurnHidden ? 'Что-то не так: кончики листьев буреют. Осмотрите растение.'
          : state === 'burn' ? 'Перекормлено: соли жгут корни, кончики листьев буреют. Промойте корни чистой водой.'
          : shortage ? SHORTAGE[shortage]
          : 'Растение сыто.'}
      </p>
      <div className="mt-2 grid grid-cols-3 gap-3">
        {ELEMENTS.map((el) => (
          <div key={el}>
            <div className="flex justify-between text-xs"><span title={ELEMENT_NAMES[el]}>{el.toUpperCase()}</span><span className="tabular-nums">{Math.round(levels[el])}</span></div>
            <div className="meter mt-1 h-2 w-full"><div className={levels[el] >= NPK_ENOUGH ? 'bg-green-500' : levels[el] >= 35 ? 'bg-amber-500' : 'bg-red-500'} style={{ width: `${levels[el]}%` }} /></div>
          </div>
        ))}
      </div>
      {salts >= 5 && !isBurnHidden && (
        <div className="mt-2">
          <div className="flex justify-between text-xs"><span>{isHydro ? 'Соли у корней' : 'Соли в земле'}</span><span className="tabular-nums">{salts}, опасно с {SALT_LIMIT}</span></div>
          <div className="meter mt-1 h-2 w-full"><div className={salts > SALT_LIMIT ? 'bg-red-500' : 'bg-amber-500'} style={{ width: `${salts}%` }} /></div>
        </div>
      )}
      {!isSeed && !isHydro && <p className="mt-2 text-xs text-surface-500 dark:text-surface-300">Раствор для этой стадии: {Math.round(getPpm(getFeedPlan(plant)))} ppm.{change !== 0 && ` Вес урожая из-за питания: ${change > 0 ? '+' : '−'}${Math.abs(change)}%.`}</p>}
      {salts >= 10 && !isBurnHidden && (
        <Button size="sm" variant={state === 'burn' ? 'primary' : 'secondary'} className="mt-2" onClick={() => { flushPlant(plant.plantId); success('Лишние соли ушли'); }}>{isHydro ? 'Промыть корни' : 'Промыть землю'}</Button>
      )}
    </section>
  );
};
