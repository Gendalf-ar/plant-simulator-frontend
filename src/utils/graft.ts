import { expressTrait } from '../config/seeds/genetics';
import type { TraitKey } from '../config/seeds/genetics';
import type { SeedStrain } from '../config/seeds/types';
import { isUnnamed } from '../config/seeds/unnamed';
import type { PlantGraft, PlantNature } from '../types/plant';
import { PlantVariety } from '../types/plant';

/** С этого уровня томаты можно прививать */
export const GRAFT_LEVEL = 5;

/** Самое большое, что могут изменить чужие корни, в процентах */
const LIMITS: PlantNature = { crop: 10, speed: 5, hardy: 15, thrift: 12 };
/** Прищепка и подвой стоят малую долю семени: сам сорт у игрока уже есть */
const PRICE_SHARE = 0.15;
/** Во сколько раз дольше должен расти сорт, чтобы его корни считались самыми сильными */
const STRONGEST = 8;
/** Какая доля пользы остаётся, если срастались совсем в плохих условиях */
const WORST_TAKE = 0.5;
/** Срез не должен высохнуть: с такой влажности он заживает хорошо, а с такой – никак */
export const HEAL_HUMIDITY = 65;
const DRY_CUT = 35;
export const HEAL_TEMP = { min: 20, max: 28, gap: 8 };

export const GRAFT_KEYS = ['crop', 'speed', 'hardy', 'thrift'] as const;

/** Прививают только томаты и только на другой сорт */
export const canGraft = (scion: SeedStrain | undefined, root: SeedStrain | undefined): boolean =>
  !!scion && !!root && !isUnnamed(scion.id) && scion.id !== root.id && scion.category === PlantVariety.TOMATO && root.category === PlantVariety.TOMATO;

/** −1…1, постоянно для пары: одни сорта ладят друг с другом лучше, чем другие */
const getLuck = (pair: string): number => ([...pair].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7) / 9973) * 2 - 1;

/** −1 – корни намного слабее куста, 1 – намного сильнее. Чем дольше растёт сорт, тем мощнее у него корни */
export const getVigor = (scion: SeedStrain, root: SeedStrain): number =>
  Math.max(-1, Math.min(1, Math.log(root.growthMinutes / scion.growthMinutes) / Math.log(STRONGEST)));

/** Что меняют в кусте чужие корни. Сильные дают больше плодов, но куст дольше растит листья. Слабые торопят урожай. Выносливость и экономность приходят от подвоя */
export const getGraftNature = (scion: SeedStrain, root: SeedStrain): PlantNature => {
  const vigor = getVigor(scion, root);
  const gap = (key: TraitKey) => expressTrait(root.genes[key]) - expressTrait(scion.genes[key]);
  const luck = (key: string) => getLuck(`${scion.id}/${root.id}/${key}`);
  const raw: PlantNature = {
    crop: 1 + (vigor > 0 ? 6 : 4) * vigor + 2 * luck('crop'),
    speed: -2.5 * vigor + luck('speed'),
    hardy: 3.5 * gap('hardiness') + 2 * luck('hardy'),
    thrift: 3 * gap('thrift') + 2 * luck('thrift'),
  };
  return Object.fromEntries(GRAFT_KEYS.map((key) => [key, Math.max(-LIMITS[key], Math.min(LIMITS[key], Math.round(raw[key]))) || 0])) as unknown as PlantNature;
};

export const getGraftPrice = (scion: SeedStrain): number => Math.max(5, Math.round(scion.price * PRICE_SHARE));

/** Ключ пары, результат которой игрок уже видел */
export const getPairKey = (scionId: string, rootId: string): string => `${scionId}>${rootId}`;

/** Насколько хорошо прижилось, 0,5–1. Пока не срасталось – худшее */
export const getTake = ({ days, good }: PlantGraft): number => (days > 0 ? WORST_TAKE + (1 - WORST_TAKE) * Math.max(0, Math.min(1, good / days)) : WORST_TAKE);

/** Насколько воздух подходит для срастания, 0–1 */
export const getHealing = (temperature: number, humidity: number): number => {
  const wet = Math.max(0, Math.min(1, (humidity - DRY_CUT) / (HEAL_HUMIDITY - DRY_CUT)));
  const off = Math.max(0, HEAL_TEMP.min - temperature, temperature - HEAL_TEMP.max);
  return wet * Math.max(0, 1 - off / HEAL_TEMP.gap);
};

export const heal = (graft: PlantGraft, days: number, temperature: number, humidity: number): PlantGraft =>
  (days > 0 ? { ...graft, days: graft.days + days, good: graft.good + days * getHealing(temperature, humidity) } : graft);

/** Доля отличия, которую дают корни: 0,05 – на 5% больше */
export const getGraftShare = (graft: PlantGraft | undefined, key: keyof PlantNature): number =>
  (graft ? (Math.max(-LIMITS[key], Math.min(LIMITS[key], graft.nature[key] ?? 0)) / 100) * getTake(graft) : 0);
