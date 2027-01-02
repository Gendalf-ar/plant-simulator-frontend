import { Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DECOR, findDecor } from '../../data/decor';
import { CITRUS_LEVEL } from '../../data/citrusLevel';
import { findDishFor } from '../../data/dishOrders';
import { getWeekEvent, TASKS_FOR_PRIZE } from '../../data/events';
import { GARDEN_LEVEL, getNextStep } from '../../data/gardens';
import { getEquipmentImage } from '../../data/imagePaths';
import { isOrderDone } from '../../data/orders';
import { KITCHEN_LEVEL } from '../../data/recipes';
import { useNow } from '../../hooks/useNow';
import { countAllRewards, countDoneTasks } from '../../store/events';
import { useGameStore } from '../../store/gameStore';
import { useMarketStore } from '../../store/marketStore';
import { useWheelReady } from '../../store/wheelStore';
import { BREEDING_LEVEL } from '../../config/seeds/breeding';
import { needsAiring } from '../../utils/curing';
import { isFree } from '../../utils/rosin';
import { DecorPicture } from '../Decor/DecorPicture';
import { ComingSoon } from '../Market/ComingSoon';
import { lazyPart } from '../../utils/lazyPage';
import { Icon } from '../UI';

const GardensModal = lazyPart(() => import('./GardensModal').then((m) => m.GardensModal));

interface PlaceProps {
  label: string;
  /** Коротко: что там сейчас */
  status: string;
  /** Сколько всего ждёт игрока */
  ready?: number;
  isLocked?: boolean;
  to?: string;
  onClick?: () => void;
  children: ReactNode;
}

const Place = ({ label, status, ready = 0, isLocked = false, to, onClick, children }: PlaceProps) => {
  const className = 'flex min-w-0 flex-col items-center gap-1 text-center text-surface-700 dark:text-surface-200';
  const content = (
    <>
      <span className="tile relative h-14 w-14">
        <span className={isLocked ? 'opacity-50 grayscale' : ''}>{children}</span>
        {ready > 0 && (
          <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-surface-900 ring-2 ring-white dark:ring-surface-800">{ready > 9 ? '9+' : ready}</span>
        )}
        {isLocked && <Icon name="status.lock" size="sm" className="absolute -bottom-1 -right-1 !h-5 !w-5" />}
      </span>
      <span className="text-[11px] font-semibold leading-tight">{label}</span>
      <span className="text-[10.5px] leading-tight text-surface-500 dark:text-surface-400">{status}</span>
    </>
  );
  return to
    ? <Link to={to} className={className}>{content}</Link>
    : <button type="button" onClick={onClick} className={className}>{content}</button>;
};

/** Все места игры в одной сетке: видно, где что-то ждёт */
export const Estate = () => {
  const { event, orders, cooking, dishes, dishOrders, batches, ownStrains, decorOwned, profile, getGameTries, gardenPlaces, trees } = useGameStore();
  const eventRewards = useGameStore(countAllRewards);
  const canSpin = useWheelReady();
  const now = useNow();
  const market = useMarketStore((s) => s.info);
  const refresh = useMarketStore((s) => s.refresh);
  const [showSoon, setShowSoon] = useState(false);
  const [showGardens, setShowGardens] = useState(false);
  const gardenStep = getNextStep(gardenPlaces);
  useEffect(() => {
    if (!useMarketStore.getState().info) void refresh();
  }, [refresh]);

  const prize = event.week > 0 ? findDecor(getWeekEvent(event.week).prize) : undefined;
  const cooked = cooking.filter((c) => c.readyAt <= now).length;
  const givable = dishOrders.filter((o) => findDishFor(o, dishes)).length;
  const airing = batches.filter((b) => needsAiring(b, now)).length;
  const dry = batches.filter((b) => b.kind !== 'frozen' && isFree(b, now)).length;
  const tries = getGameTries();
  const noKitchen = profile.level < KITCHEN_LEVEL;
  const noBreeding = profile.level < BREEDING_LEVEL;
  const noTrees = profile.level < CITRUS_LEVEL && trees.length === 0;
  const noMarket = market?.isOpen !== true;

  return (
    <section aria-label="Моя усадьба" className="mt-4 rounded-xl bg-white p-3 shadow-card dark:bg-surface-800">
      <h2 className="font-bold text-surface-800 dark:text-surface-100">Моя усадьба</h2>
      <div className="mt-3 grid grid-cols-3 gap-x-1 gap-y-4">
        {event.week > 0 && (
          <Place to="/event" label="Событие" ready={eventRewards} status={event.claimed.includes('prize') ? 'приз ваш' : `${Math.min(countDoneTasks(event), TASKS_FOR_PRIZE)} из ${TASKS_FOR_PRIZE}`}>
            {prize && <DecorPicture item={prize} className="h-12 w-12" />}
          </Place>
        )}
        <Place to="/wheel" label="Колесо удачи" ready={canSpin ? 1 : 0} status={canSpin ? 'можно крутить' : 'раз в день'}>
          <Icon name="status.wheel" size="xl" />
        </Place>
        <Place to="/rewards?tab=orders" label="Заказы" ready={orders.filter(isOrderDone).length} status={`есть ${orders.length}`}>
          <Icon name="status.quest" size="xl" />
        </Place>
        <Place to="/kitchen" label="Кухня" isLocked={noKitchen} ready={cooked + givable} status={noKitchen ? `с ${KITCHEN_LEVEL} уровня` : cooking.length > cooked ? `готовится ${cooking.length - cooked}` : dishes.length > 0 ? `блюд ${dishes.length}` : 'свободна'}>
          <img loading="lazy" fetchPriority="low" src={getEquipmentImage('kitchen-stove')} alt="" className="h-11 w-11" />
        </Place>
        <Place to="/trees" label="Зимний сад" isLocked={noTrees} ready={trees.filter((t) => t.call && t.call.at <= now).length} status={noTrees ? `с ${CITRUS_LEVEL} уровня` : trees.length > 0 ? `деревьев ${trees.length}` : 'место для лимона'}>
          <img loading="lazy" fetchPriority="low" src="/images/citrus/fruit-lemon.webp" alt="" className="h-11 w-11 object-contain" />
        </Place>
        <Place to="/workshop" label="Мастерская" ready={airing} status={dry > 0 ? `высохло ${dry}` : batches.length > 0 ? `партий ${batches.length}` : 'свободна'}>
          <img loading="lazy" fetchPriority="low" src={getEquipmentImage('press-neo')} alt="" className="h-11 w-11" />
        </Place>
        <Place to="/seeds" label="Свои сорта" isLocked={noBreeding} status={noBreeding ? `с ${BREEDING_LEVEL} уровня` : ownStrains.length > 0 ? `сортов ${ownStrains.length}` : 'пока нет'}>
          <Icon name="plant.seed" size="xl" />
        </Place>
        <Place to="/games" label="Мини-игры" status={tries > 0 ? `наград ${tries}` : 'сыграно'}>
          <img loading="lazy" fetchPriority="low" src="/images/seeds/seed-weed.webp" alt="" className="h-10 w-10" />
        </Place>
        <Place to="/decor" label="Украшения" status={`${decorOwned.length} из ${DECOR.length}`}>
          <DecorPicture item={findDecor('figure-gnome') ?? DECOR[0]} className="h-11 w-11" />
        </Place>
        <Place to={noMarket ? undefined : '/market'} onClick={() => setShowSoon(true)} label="Барахолка" isLocked={noMarket} status={noMarket ? 'скоро' : market.isTest ? 'проверка' : 'открыта'}>
          <Icon name="ui.market" size="xl" />
        </Place>
        <Place onClick={() => setShowGardens(true)} label={gardenPlaces ? 'Мои сады' : 'Второй сад'} isLocked={profile.level < GARDEN_LEVEL}
          status={profile.level < GARDEN_LEVEL ? `с ${GARDEN_LEVEL} уровня` : !gardenPlaces ? 'можно купить' : gardenStep && profile.level >= gardenStep.level ? 'можно расширить' : `мест ${gardenPlaces}`}>
          <img loading="lazy" fetchPriority="low" src={getEquipmentImage('box-greenhouse-small')} alt="" className="h-11 w-11 object-contain" />
        </Place>
      </div>
      {showGardens && <Suspense fallback={null}><GardensModal onClose={() => setShowGardens(false)} /></Suspense>}
      {showSoon && <ComingSoon onClose={() => setShowSoon(false)} />}
    </section>
  );
};
