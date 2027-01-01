import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import type { PlantState } from '../types/plant';
import { getNow } from '../utils/clock';
import { getLevelStart } from '../utils/levels';
import { MAX_COMPOST } from '../utils/soilLife';

/** На этом уровне открыто всё, что есть в игре */
const TOP_LEVEL = 25;

const BETA_COINS = 10_000_000;

/** dev – режим разработчика, beta – сад бета-тестера */
export type TrialMode = 'dev' | 'beta';

/** Даёт монеты и уровень. Обычный сад к этому времени уже отложен на сервере */
export const startTrial = (mode: TrialMode) => {
  const { profile, addExperience } = useGameStore.getState();
  useGameStore.setState(mode === 'dev' ? { devMode: true } : { betaMode: true });
  addExperience(Math.max(0, getLevelStart(TOP_LEVEL) - profile.experience));
  if (mode === 'beta') useGameStore.setState((s) => ({ profile: { ...s.profile, coins: Math.max(s.profile.coins, BETA_COINS) } }));
};

/** Чуть дальше границы стадии, чтобы округление не оставило растение на прежней */
const STEP = 1e-6;

const advance = (plant: PlantState, toEnd: boolean): PlantState => {
  const { seedDurationDays: seed, sproutDurationDays: sprout, floweringDurationDays: flowering, fruitingDurationDays: fruiting, growthDays } = plant;
  // Длительность стадий появляется через секунду после посадки
  if (!seed || !sprout || !flowering || !fruiting || growthDays === undefined) return plant;
  const start = seed + sprout;
  // Цветение по световому дню зависит от таймера, поэтому дальше такое растение ведём как обычное
  const flowerDay = plant.floweringTriggerDay == null ? Math.max(growthDays + STEP, start + flowering / 2) : plant.floweringTriggerDay + 2;
  const vegetative = plant.isPhotoperiod ? flowerDay - start : plant.vegDurationDays ?? 0;
  const borders = [seed, start, start + vegetative, start + vegetative + flowering, start + vegetative + flowering + fruiting];
  const next = toEnd ? borders[4] : borders.find((day) => day > growthDays) ?? borders[4];
  return { ...plant, isPhotoperiod: false, vegDurationDays: vegetative, growthDays: Math.max(growthDays, next + STEP), lastGrowthUpdate: getNow() };
};

/** Переводит все растения на следующую стадию или сразу к урожаю */
export const growPlants = (toEnd: boolean) =>
  usePlantStore.setState(({ plants }) => ({ plants: plants.map((p) => advance(p, toEnd)) }));

/** Заканчивает сушку, выдержку, готовку и компост, приносит новые заказы */
export const finishWaiting = () => {
  const now = getNow();
  useGameStore.setState(({ batches, cooking, compost, storm }) => ({
    nextOrdersAt: 0,
    // Непогода приходит через минуту, чтобы её можно было посмотреть
    ...(storm && storm.at > now + 60_000 && { storm: { ...storm, at: now + 60_000, until: now + 60_000 + storm.until - storm.at } }),
    compost: { raw: 0, ready: Math.min(MAX_COMPOST, compost.ready + compost.raw), at: now },
    nextDishOrdersAt: 0,
    cooking: cooking.map((c) => ({ ...c, readyAt: Math.min(c.readyAt, now) })),
    batches: batches.map((b) => ({ ...b, readyAt: Math.min(b.readyAt, now), ...(b.jar && { jar: { ...b.jar, until: Math.min(b.jar.until, now) } }) })),
  }));
  useGameStore.getState().refreshOrders();
  useGameStore.getState().refreshDishOrders();
};

/** Снова открывает подарок календаря, задания и товары дня */
export const startNewDay = () => {
  const { dayShop } = useGameStore.getState();
  useGameStore.setState({ lastDailyRewardDate: '', questsDate: '', dayShop: { ...dayShop, date: '' } });
  useGameStore.getState().generateDailyQuests();
  useGameStore.getState().refreshDayShop();
};
