import { getWeek } from '../data/events';
import { ORDER_PAUSE_MS } from '../data/orders';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import type { PlantState } from '../types/plant';
import { getNow } from '../utils/clock';
import { getLocalDate } from '../utils/localDate';
import { CURE_STEP_MINUTES, getRack, LONGEST_DRYING } from '../utils/curing';

const DAY_MS = 86_400_000;

/**
 * Возвращает из будущего даты, записанные, пока часы телефона спешили. Иначе подарки и рост
 * стояли бы, пока это будущее не наступит. Полученные награды остаются полученными
 */
export const repairFutureDates = () => {
  const now = getNow();
  const game = useGameStore.getState();
  const today = game.getTodayDate();
  const week = getWeek();
  const notLater = (date: string) => (date > today ? today : date);
  const rack = getRack(game.inventory);
  const readyBy = now + (rack.climateSet ? LONGEST_DRYING : rack.dryingMinutes) * 60_000;

  useGameStore.setState({
    lastDailyRewardDate: notLater(game.lastDailyRewardDate),
    questsDate: notLater(game.questsDate),
    dayShop: { ...game.dayShop, date: notLater(game.dayShop.date) },
    lastSyncTime: Math.min(game.lastSyncTime, now / 1000),
    nextOrdersAt: Math.min(game.nextOrdersAt, now + ORDER_PAUSE_MS),
    // На неделю вперёд бывает и без перевода часов: из-за перелёта
    ...(game.event.week > week + 1 && { event: { ...game.event, week, done: {}, strains: [] } }),
    batches: game.batches.map((b) => ({
      ...b,
      readyAt: Math.min(b.readyAt, readyBy),
      ...(b.jar && { jar: { ...b.jar, until: Math.min(b.jar.until, now + b.jar.steps * CURE_STEP_MINUTES * 60_000) } }),
    })),
    // Непогоду назначают только на сегодня
    ...((game.stormDay > getLocalDate(now) || (game.storm && game.storm.at > now + DAY_MS)) && { stormDay: '', storm: null }),
    compost: { ...game.compost, at: Math.min(game.compost.at, now) },
    nextDishOrdersAt: Math.min(game.nextDishOrdersAt, now + ORDER_PAUSE_MS),
    cooking: game.cooking.map((c) => ({ ...c, startedAt: Math.min(c.startedAt, now), readyAt: Math.min(c.readyAt, now + c.minutes * 60_000) })),
  });
  const repair = (plants: PlantState[]) => plants.map((p) => ({
    ...p,
    plantedAt: Math.min(p.plantedAt, now),
    ...(p.lastGrowthUpdate !== undefined && { lastGrowthUpdate: Math.min(p.lastGrowthUpdate, now) }),
    ...(p.lastAutoWaterTime !== undefined && { lastAutoWaterTime: Math.min(p.lastAutoWaterTime, now / 1000) }),
  }));
  usePlantStore.setState(({ plants, parked }) => ({ plants: repair(plants), parked: repair(parked) }));
};
