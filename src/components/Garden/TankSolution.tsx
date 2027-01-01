import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { useNotification } from '../../hooks/useNotification';
import { ELEMENT_NAMES, ELEMENTS, getPpm, getTankPlan, getUptake } from '../../utils/nutrition';
import type { NPK } from '../../utils/nutrition';
import { readMeter } from '../../utils/sensors';
import { getDoserState } from '../../utils/doser';
import { Button } from '../UI';
import { DoserNote } from './DoserNote';

/** Словами: насколько раствор крепкий по сравнению с нормой */
const describe = (npk: NPK, plan: NPK): { text: string; look: string } => {
  const strength = getPpm(npk) / getPpm(plan);
  const strongest = Math.max(...ELEMENTS.map((el) => npk[el] / plan[el]));
  const weakest = Math.min(...ELEMENTS.map((el) => npk[el] / plan[el]));
  if (strength < 0.1) return { text: 'Чистая вода. Растения пьют, но не едят', look: 'text-surface-600 dark:text-surface-300' };
  if (strength > 1.5 || strongest > 2.2) return { text: 'Слишком крепко: такой раствор сожжёт корни', look: 'text-red-600 dark:text-red-400' };
  if (strength < 0.7) return { text: 'Слабый раствор: растениям не хватит питания', look: 'text-amber-700 dark:text-amber-300' };
  if (weakest < 0.6) return { text: 'Состав не для этой стадии', look: 'text-amber-700 dark:text-amber-300' };
  return { text: 'Раствор в норме', look: 'text-green-700 dark:text-green-400' };
};

/** Раствор в баке и норма для растений, которые сейчас в саду */
export const TankSolution = ({ onAdd }: { onAdd: () => void }) => {
  const eq = useGameStore((s) => s.selectedEquipment);
  const hasFertilizer = useGameStore((s) => s.inventory.some((i) => i.type === 'fertilizer' && i.quantity > 0));
  const inventory = useGameStore((s) => s.inventory);
  const { mixTank, drainTank } = useGameStore.getState();
  const plants = usePlantStore((s) => s.plants);
  const { success, info } = useNotification();
  const npk = eq.tankNPK ?? { n: 0, p: 0, k: 0 };
  const plan = getTankPlan(plants);
  const meterId = eq.autoTDSMeterId ?? eq.tdsMeterId;
  const state = plan && describe(npk, plan);
  const uptake = Math.round(getUptake(eq.tankPH ?? 7) * 100);

  const doser = getDoserState(eq, inventory, plants);

  const mix = () => {
    const ml = Math.round(mixTank(plants));
    if (ml > 0) success(`Раствор готов, ушло ${ml} мл удобрений`);
    else info('Раствор уже близок к норме');
  };

  return (
    <div className="border-t border-surface-200 dark:border-surface-700 pt-3 mt-3 text-sm text-surface-700 dark:text-surface-200">
      <p className="font-medium">Раствор</p>
      {state ? <p className={`mt-1 font-bold ${state.look}`}>{state.text}</p> : <p className="mt-1">Сейчас кормить некого: семенам удобрения не нужны.</p>}

      {doser && <DoserNote state={doser} />}

      {plan && (
        <div className="mt-2 space-y-2">
          {ELEMENTS.map((el) => {
            const part = npk[el] / plan[el];
            return (
              <div key={el}>
                <div className="flex justify-between text-xs">
                  <span>{ELEMENT_NAMES[el]}</span>
                  <span className="tabular-nums">{meterId ? `${Math.round(npk[el])} из ${Math.round(plan[el])} ppm` : part < 0.1 ? 'нет' : part < 0.7 ? 'мало' : part <= 1.5 ? 'норма' : 'много'}</span>
                </div>
                {/* Середина шкалы – норма */}
                <div className="relative mt-1">
                  <div className="meter h-2 w-full"><div className={`transition-all ${part > 2.2 ? 'bg-red-500' : part > 1.5 || part < 0.7 ? 'bg-amber-500' : 'bg-green-500'}`} style={{ width: `${Math.min(100, part * 50)}%` }} /></div>
                  <span aria-hidden="true" className="absolute -top-0.5 left-1/2 h-3 w-0.5 bg-surface-700 dark:bg-surface-100" />
                </div>
              </div>
            );
          })}
          <p className="text-xs text-surface-500 dark:text-surface-400">
            {meterId ? `Всего ${Math.round(readMeter(getPpm(npk), meterId))} ppm, норма ${Math.round(getPpm(plan))}.` : 'Черта посередине – норма. Точные числа покажет TDS-метр.'}
            {uptake < 95 && ` Из-за pH корни усвоят только ${uptake}% питания.`}
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={mix} disabled={!plan || !hasFertilizer}>Развести по норме</Button>
        <Button size="sm" variant="secondary" onClick={onAdd} disabled={!hasFertilizer || eq.tankWater <= 0}>Добавить вручную</Button>
        <Button size="sm" variant="outline" onClick={() => { drainTank(); success('В баке чистая вода'); }} disabled={getPpm(npk) <= 0}>Сменить воду</Button>
      </div>
      {!hasFertilizer && <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Удобрений нет, их можно купить в магазине.</p>}
    </div>
  );
};
