import { BAG } from '../api/wheelApi';
import type { WheelInfo, WheelSector } from '../api/wheelApi';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { findStrain } from '../config/seeds/registry';
import type { IconName } from '../config/icons';
import { formatCoins } from '../utils/formatCoins';

export const findGear = (id: string) => Object.values(EQUIPMENT_SHOP).flat().find((item) => item.id === id);

const countTokens = (count: number) => (count === 1 ? '1 жетон' : `${count} жетона`);

/** Как сектор подписан на колесе и в списке шансов */
export const describeSector = ({ coins, tokens, supplies }: WheelSector): { icon: IconName; short: string; label: string } => {
  if (coins) return { icon: 'common.coins', short: formatCoins(coins), label: `${formatCoins(coins)} монет` };
  if (tokens) return { icon: 'common.token', short: String(tokens), label: countTokens(tokens) };
  if (supplies) return { icon: 'action.fertilize', short: 'Припасы', label: 'Семена, удобрения или лечение' };
  return { icon: 'nav.rewards', short: 'Приз', label: 'Главный приз: дорогая вещь на выбор' };
};

/** Что игрок получил за вращение. null – главный приз ещё не выбран */
export const describeWin = ({ coins, tokens, item, chosen, bag }: NonNullable<WheelInfo['last']>): string | null => {
  if (coins) return `${formatCoins(coins)} монет`;
  if (tokens) return countTokens(tokens);
  if (item) {
    if (item.type === 'seed') return `семена «${findStrain(item.id)?.name}», ${item.count} шт.`;
    return `${findGear(item.id)?.name}, ${item.type === 'fertilizer' ? `${item.count / 1000} л` : `${item.count} шт.`}`;
  }
  if (!chosen) return null;
  return chosen === BAG ? `${formatCoins(bag!)} монет` : findGear(chosen)?.name ?? 'главный приз';
};

/** На сколько повернуть колесо, чтобы под стрелкой остановился сектор index. shift от -0.4 до 0.4 – место внутри сектора */
export const getStopAngle = (from: number, index: number, count: number, turns: number, shift: number): number => {
  const step = 360 / count;
  const rest = (((-(index + shift) * step - from) % 360) + 360) % 360;
  return from + turns * 360 + rest;
};
/** Какой сектор сейчас под стрелкой */
export const getSectorAt = (angle: number, count: number): number => ((Math.round(-angle / (360 / count)) % count) + count) % count;
