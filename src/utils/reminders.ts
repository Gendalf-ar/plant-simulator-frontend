import { getNow } from './clock';
import type { PlantState } from '../types/plant';
import { getMinutesToHarvest } from './growthTime';
import { isRipe } from './plantNeeds';
import { getExposure, getGround, isThreat, SAFE_BELOW } from './storm';
import type { Storm, StormGear, StormKind } from './storm';

/** Когда боту написать игроку, что урожай созрел */
export interface HarvestReminder {
  at: number;
  /** Сколько растений созреет к этому времени */
  count: number;
  /** Это не урожай, а предупреждение о непогоде */
  storm?: StormKind;
}

const MINUTE_MS = 60_000;
/** Созревшие почти одновременно растения попадают в одно сообщение */
const GROUP_MS = 15 * MINUTE_MS;
const MAX_REMINDERS = 5;
// Ночью бот молчит, утром напишет обо всём сразу
const NIGHT_START_HOUR = 23;
const NIGHT_END_HOUR = 9;

const skipNight = (timestamp: number): number => {
  const date = new Date(timestamp);
  const hour = date.getHours();
  if (hour < NIGHT_START_HOUR && hour >= NIGHT_END_HOUR) return timestamp;
  if (hour >= NIGHT_START_HOUR) date.setDate(date.getDate() + 1);
  return date.setHours(NIGHT_END_HOUR, 0, 0, 0);
};

/** За сколько бот предупреждает о непогоде */
const STORM_NOTICE_MS = 30 * MINUTE_MS;

/** Предупреждение нужно, только если игрок о нём просил, а сад не готов */
export const getStormReminders = ({ storm, stormAlert, selectedEquipment: gear }: { storm: Storm | null; stormAlert: boolean; selectedEquipment: StormGear }, plants: PlantState[]): HarvestReminder[] => {
  if (!stormAlert || !storm || !isThreat(storm.kind, getGround(gear.boxId)) || !plants.some((p) => getExposure(storm, p, gear) > SAFE_BELOW)) return [];
  const at = storm.at - STORM_NOTICE_MS;
  return at > getNow() ? [{ at: Math.ceil(at), count: 1, storm: storm.kind }] : [];
};

/** Пока игра закрыта, растения только растут, поэтому время урожая известно заранее. parkedTimes – сроки второго сада */
export const getHarvestReminders = (plants: PlantState[], parkedTimes: number[] = []): HarvestReminder[] => {
  const times = plants
    .filter((p) => p.health > 0 && !isRipe(p))
    .flatMap((p) => {
      const minutes = getMinutesToHarvest(p);
      return minutes === null ? [] : [skipNight((p.lastGrowthUpdate ?? getNow()) + minutes * MINUTE_MS)];
    })
    .concat(parkedTimes.filter((at) => at > getNow()).map(skipNight))
    .sort((a, b) => a - b);

  const reminders: (HarvestReminder & { first: number })[] = [];
  for (const at of times) {
    const last = reminders.at(-1);
    if (last && at - last.first <= GROUP_MS) {
      last.at = at;
      last.count += 1;
    } else {
      reminders.push({ first: at, at, count: 1 });
    }
  }
  return reminders.slice(0, MAX_REMINDERS).map(({ at, count }) => ({ at: Math.ceil(at), count }));
};
