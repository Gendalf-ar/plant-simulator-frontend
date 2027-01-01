import type { SeedStrain } from '../config/seeds/types';
import { formatMinutes } from './growthTime';
import { getSeedMinutes, getSproutSpeed } from './sprouting';
import type { Tray } from './sprouting';

/** Что происходит с семенем. Отчего оно медлит, игрок выясняет сам */
export const describeSprout = (done: number, strain: SeedStrain, tray: Tray): string => {
  if (done >= 1) return 'Корешок готов, можно сажать. Он подождёт сколько нужно.';
  const speed = getSproutSpeed(strain, tray);
  const state = done < 0.35 ? 'Набухает' : done < 0.6 ? 'Кожура лопнула' : 'Корешок растёт';
  if (speed === 0) return 'Спит: без воды семя не проснётся.';
  const left = formatMinutes(Math.max(1, Math.ceil(((1 - done) * getSeedMinutes(strain)) / speed)));
  const pace = speed > 1.2 ? 'быстро' : speed > 0.6 ? 'не спеша' : 'очень медленно';
  return `${state} ${pace}. Осталось ${left}.`;
};
