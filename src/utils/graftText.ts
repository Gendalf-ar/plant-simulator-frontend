import type { SeedStrain } from '../config/seeds/types';
import type { PlantGraft, PlantNature } from '../types/plant';
import { getGraftShare, getVigor, GRAFT_KEYS, HEAL_HUMIDITY, HEAL_TEMP } from './graft';

/** Чего ждать от пары, пока её никто не проверил */
export const describePair = (scion: SeedStrain, root: SeedStrain): string => {
  const vigor = getVigor(scion, root);
  if (vigor > 0.2) return 'Корни сильнее: плодов, скорее всего, больше, но куст поспеет позже';
  if (vigor < -0.2) return 'Корни слабее: куст, скорее всего, поспеет раньше, а плодов даст меньше';
  return 'Корни под стать кусту: всё решат выносливость и экономность подвоя';
};

/** Что мешает срастаться. null – всё хорошо */
export const getHealingProblem = (temperature: number, humidity: number): string | null => {
  if (humidity < HEAL_HUMIDITY - 2) return `Срез подсыхает: нужна влажность воздуха от ${HEAL_HUMIDITY}%.`;
  if (temperature < HEAL_TEMP.min - 1) return `Прохладно: срастается лучше при ${HEAL_TEMP.min}–${HEAL_TEMP.max} °C.`;
  if (temperature > HEAL_TEMP.max + 1) return `Жарко: срастается лучше при ${HEAL_TEMP.min}–${HEAL_TEMP.max} °C.`;
  return null;
};

/** То, что корни дают этому кусту с учётом того, как он прижился */
export const getRealNature = (graft: PlantGraft): PlantNature =>
  Object.fromEntries(GRAFT_KEYS.map((key) => [key, Math.round(getGraftShare(graft, key) * 100) || 0])) as unknown as PlantNature;
