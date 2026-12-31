import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ICONS } from '../../config/icons';
import type { IconName } from '../../config/icons';
import { findStrain } from '../../config/seeds/registry';
import { useCloudStore } from '../../store/cloudStore';
import { useGameStore } from '../../store/gameStore';
import { switchGarden } from '../../services/gardens';
import { usePlantStore } from '../../store/plantStore';
import type { PlantState } from '../../types/plant';
import { getParkedName, getParkedRipe } from '../../utils/gardens';
import { getNow } from '../../utils/clock';
import { isDead } from '../../utils/flooding';
import { formatMinutes } from '../../utils/growthTime';
import { getPlantForecast, getSupplies, getTasks, getTips, TRIPS } from '../../utils/leaving';
import type { LeavingTask, PlantForecast, Supply } from '../../utils/leaving';
import type { NeedKind, PlantNeed } from '../../utils/plantNeeds';
import { getHarvestReminders } from '../../utils/reminders';
import { Button, Icon } from '../UI';

const TITLE = 'mt-5 font-bold';
const NOTE = 'text-xs leading-snug text-surface-600 dark:text-surface-300';
const ROW = 'flex w-full items-center gap-3 py-2 text-left text-sm';

/** Эти дела решаются одним нажатием, окно остаётся открытым */
const QUICK: NeedKind[] = ['water', 'feed', 'flush'];
const TIP_ICONS: Record<string, IconName> = { plant: 'plant.seed', shop: 'nav.shop', light: 'equipment.timer', air: 'equipment.climate', doser: 'equipment.automation' };
const SUPPLY_ICONS: Record<Supply['id'], IconName> = { water: 'status.water', food: 'status.nutrition', co2: 'equipment.co2', mist: 'equipment.humidifier' };

const describe = ({ outcome, minutes }: PlantForecast): string => {
  switch (outcome) {
    case 'ripe': return 'Уже созрело. Дождётся вас и не испортится';
    case 'ripens': return `Созреет через ${formatMinutes(minutes ?? 0)} и дождётся вас`;
    case 'grows': return `Будет расти. До урожая ${formatMinutes(minutes ?? 0)}`;
    case 'sleeps': return 'Спит. Без ухода расти не будет';
    case 'waits-light': return 'Подрастёт, но не зацветёт: день слишком длинный';
    case 'dies': return 'Корни залиты слишком сильно, растение не выживет';
  }
};

interface LeavingModalProps {
  plants: PlantState[];
  canPlant: boolean;
  onNeed: (plant: PlantState, need: PlantNeed) => void;
  onPlant: () => void;
  onClose: () => void;
}

/** Сборы перед отъездом: что доделать, что станет с растениями и на сколько хватит запасов */
export const LeavingModal = ({ plants, canPlant, onNeed, onPlant, onClose }: LeavingModalProps) => {
  const game = useGameStore();
  const freePlaces = usePlantStore((s) => s.getRemainingSlots());
  const parked = usePlantStore((s) => s.parked).filter((p) => !isDead(p));
  const isOnline = useCloudStore((s) => s.status === 'saved');
  const [trip, setTrip] = useState<number>(TRIPS[2].minutes);

  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  const alive = plants.filter((p) => !isDead(p));
  const forecasts = alive.map((p) => getPlantForecast(p, trip, game));
  const tasks = getTasks(plants, game);
  const tips = getTips(plants, trip, game, freePlaces, canPlant);
  const supplies = getSupplies(plants, game);
  const growing = forecasts.filter((f) => f.outcome !== 'ripe');
  const lowest = (pick: (f: PlantForecast) => number) => Math.round(Math.min(...growing.map(pick)));
  const fed = growing.filter((f) => f.plant.stage !== 'seed');

  const parkedRipe = getParkedRipe(parked, game.parkedGarden, getNow() + trip * 60_000).length;

  const act = ({ plant, need, id }: LeavingTask) => {
    if (plant && need) {
      if (!QUICK.includes(need.kind)) onClose();
      onNeed(plant, need);
    } else if (id === 'plant') {
      onClose();
      onPlant();
    }
  };

  const renderRow = (task: LeavingTask) => {
    const icon = task.need?.icon ?? TIP_ICONS[task.id];
    const content = (
      <>
        <span className="tile h-11 w-11 shrink-0"><img src={ICONS[icon]} alt="" className="h-8 w-8 object-contain" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{task.title}</span>
          <span className={`block ${NOTE}`}>{task.text}</span>
        </span>
        <span aria-hidden="true" className="text-surface-400">›</span>
      </>
    );
    return <li key={task.id}>{task.to ? <Link to={task.to} className={ROW}>{content}</Link> : <button type="button" className={ROW} onClick={() => act(task)}>{content}</button>}</li>;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Сборы перед отъездом" onClick={onClose}>
      <div className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 text-surface-800 shadow-2xl dark:bg-surface-800 dark:text-surface-100" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold">Уезжаете?</h2>
        <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Сад дождётся вас в любом случае. Здесь видно, каким он будет.</p>

        <div className="mt-3 grid grid-cols-4 gap-1.5" role="group" aria-label="На сколько уезжаете">
          {TRIPS.map(({ minutes, label }) => (
            <button key={minutes} type="button" aria-pressed={trip === minutes} onClick={() => setTrip(minutes)}
              className={`rounded-xl px-1 py-2 text-xs font-bold ${trip === minutes ? 'bg-primary-600 text-white' : 'bg-surface-100 text-surface-700 dark:bg-surface-700 dark:text-surface-200'}`}>{label}</button>
          ))}
        </div>

        {tasks.length > 0 ? (
          <>
            <h3 className={TITLE}>Сделайте до отъезда</h3>
            <ul className="mt-1 divide-y divide-surface-100 dark:divide-surface-700">{tasks.map(renderRow)}</ul>
          </>
        ) : (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-primary-50 p-3 text-sm font-semibold text-primary-900 dark:bg-primary-900/30 dark:text-primary-100">
            <Icon name="common.success" size="md" /> {alive.length > 0 ? 'Сад готов, можно ехать' : 'В саду пусто, ждать некому'}
          </p>
        )}

        {tips.length > 0 && (
          <>
            <h3 className={TITLE}>Можно ещё</h3>
            <ul className="mt-1 divide-y divide-surface-100 dark:divide-surface-700">{tips.map(renderRow)}</ul>
          </>
        )}

        {forecasts.length > 0 && (
          <>
            <h3 className={TITLE}>Когда вернётесь</h3>
            <ul className="mt-2 space-y-2">
              {forecasts.map((f) => (
                <li key={f.plant.plantId} className="text-sm">
                  <span className="block font-semibold">{findStrain(f.plant.strainId)?.name ?? 'Растение'}</span>
                  <span className={`block ${NOTE}`}>{describe(f)}</span>
                </li>
              ))}
            </ul>
            {growing.length > 0 && (
              <p className={`mt-2 ${NOTE}`}>Влажность земли не опустится ниже {lowest((f) => f.water)}%{fed.length > 0 && `, а питание ниже ${Math.round(Math.min(...fed.map((f) => f.food)))}%`}.</p>
            )}
            {isOnline && getHarvestReminders(alive, Object.values(game.parkedGarden?.ripeAt ?? {})).length > 0 && <p className={`mt-1 ${NOTE}`}>Когда урожай созреет, бот напишет в Telegram, если вы не отключили напоминания.</p>}
          </>
        )}

        {parked.length > 0 && (
          <>
            <h3 className={TITLE}>{getParkedName(game)}</h3>
            <p className={NOTE}>Растений {parked.length}, к возвращению созреет {parkedRipe}. Здесь тоже ничего не пропадёт.</p>
            <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => { switchGarden(); onClose(); window.scrollTo({ top: 0 }); }}>Перейти и проверить</Button>
          </>
        )}

        {supplies.length > 0 && (
          <>
            <h3 className={TITLE}>Запасы</h3>
            <p className={NOTE}>Пока игра закрыта, они почти не тратятся. А с открытой игрой хватит:</p>
            <ul className="mt-2 space-y-1.5">
              {supplies.map((s) => (
                <li key={s.id} className="flex items-center gap-2 text-sm">
                  <Icon name={SUPPLY_ICONS[s.id]} size="sm" />
                  <span className="min-w-0 flex-1">{s.name}{s.left && <span className="text-surface-500 dark:text-surface-400"> {s.left}</span>}</span>
                  <b className="shrink-0">{s.lasts}</b>
                </li>
              ))}
            </ul>
          </>
        )}
        <Button className="mt-5 w-full" onClick={onClose}>Понятно</Button>
      </div>
    </div>
  );
};
