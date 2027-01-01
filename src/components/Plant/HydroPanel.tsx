import { Link } from 'react-router-dom';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import type { HydroSystem } from '../../types/equipment';
import type { PlantState } from '../../types/plant';
import { findPart, getHydroFit } from '../../utils/hydro';
import type { HydroFit } from '../../utils/hydro';
import { getFeedPlan, getPpm, PH_BEST } from '../../utils/nutrition';
import { readMeter } from '../../utils/sensors';
import { getDoserState } from '../../utils/doser';
import { DoserNote } from '../Garden/DoserNote';
import { Button } from '../UI';

const TROUBLES: Record<NonNullable<HydroFit['trouble']>, string> = {
  weak: 'Раствор слабый, растению не хватает питания.',
  strong: 'Раствор слишком крепкий для этой стадии.',
  acid: 'Вода слишком кислая.',
  alkaline: 'Вода слишком щелочная.',
};

/** Гидропоника: подходит ли раствор в баке и что с ним сделать */
export const HydroPanel = ({ plant, system }: { plant: PlantState; system: HydroSystem }) => {
  const eq = useGameStore((s) => s.selectedEquipment);
  const { getSolution, mixTank, fixTankPH } = useGameStore.getState();
  const { success, info, error } = useNotification();
  const inventory = useGameStore((s) => s.inventory);
  const plants = usePlantStore((s) => s.plants);
  const doser = getDoserState(eq, inventory, plants);
  const solution = getSolution();
  const fit = getHydroFit(system, plant, solution);
  const norm = getPpm(getFeedPlan(plant));
  const isEmpty = eq.tankWater < 0.5;
  const ppmMeter = eq.autoTDSMeterId ?? eq.tdsMeterId;
  const phMeter = eq.autoPHMeterId ?? eq.phMeterId;

  const mix = () => {
    const ml = Math.round(mixTank(usePlantStore.getState().plants));
    if (ml > 0) success(`Раствор готов, ушло ${ml} мл удобрений`);
    else if (fit.trouble === 'weak') error('Нет подходящего удобрения. Купите его в магазине');
    else info('Крепче или слабее сейчас не сделать: в саду растения разных стадий');
  };
  const fixPH = () => {
    const result = fixTankPH();
    if (result === 'empty') error(`Нужен регулятор ${solution.ph > PH_BEST ? 'PH-' : 'PH+'}. Он есть в магазине`);
    else success('pH в баке выправлен');
  };

  const rows = [
    { label: 'Крепость', now: norm <= 0 ? 'пока не важна' : ppmMeter ? `${Math.round(readMeter(getPpm(solution.npk), ppmMeter))} ppm` : fit.trouble === 'weak' ? 'мало' : fit.trouble === 'strong' ? 'много' : 'в норме', need: norm > 0 ? `${Math.round(norm)} ppm` : '', isBad: fit.trouble === 'weak' || fit.trouble === 'strong' },
    { label: 'pH', now: phMeter ? readMeter(solution.ph, phMeter).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) : fit.trouble === 'acid' ? 'кислый' : fit.trouble === 'alkaline' ? 'щелочной' : 'в норме', need: '5,6–6,5', isBad: fit.trouble === 'acid' || fit.trouble === 'alkaline' },
  ];

  return (
    <section className="rounded-xl bg-surface-50 p-3 text-sm text-surface-700 dark:bg-surface-700 dark:text-surface-200">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-bold">{system.name}</h3>
        <span className={`shrink-0 font-bold tabular-nums ${fit.speed > 0 ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
          рост {fit.speed >= 0 ? '+' : '−'}{Math.abs(fit.speed).toLocaleString('ru-RU')}%
        </span>
      </div>
      <p className="mt-1">
        {isEmpty ? 'Бак пуст, насосу нечего качать. Наполните бак.'
          : fit.trouble ? TROUBLES[fit.trouble]
          : 'Раствор точный, растение растёт в полную силу.'}
      </p>
      <dl className="mt-2 space-y-1">
        {rows.map(({ label, now, need, isBad }) => (
          <div key={label} className="flex justify-between gap-2">
            <dt>{label}</dt>
            <dd className="tabular-nums"><b className={isBad ? 'text-red-600 dark:text-red-400' : ''}>{now}</b>{need && <span className="text-surface-500 dark:text-surface-300">, норма {need}</span>}</dd>
          </div>
        ))}
      </dl>
      {doser && <DoserNote state={doser} />}
      {/* Когда дозатор справляется сам, кнопки не нужны */}
      {!doser?.isOk && <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant={fit.trouble === 'weak' || fit.trouble === 'strong' ? 'primary' : 'secondary'} onClick={mix} disabled={norm <= 0}>Развести по норме</Button>
        <Button size="sm" variant={fit.trouble === 'acid' || fit.trouble === 'alkaline' ? 'primary' : 'secondary'} onClick={fixPH}>Выправить pH</Button>
      </div>}
      <p className="mt-2 text-xs text-surface-500 dark:text-surface-300">
        {findPart(plant.substrateId)?.name}. Раствор общий для всего сада, растениям одной стадии он подходит лучше. <Link to="/settings" className="underline underline-offset-2">Открыть бак</Link>
      </p>
    </section>
  );
};
