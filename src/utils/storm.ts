import { EQUIPMENT_SHOP } from '../config/equipment';
import type { IconName } from '../config/icons';
import type { Season } from '../types/game';
import type { PlantState } from '../types/plant';
import { SEASON_DAYS } from '../data/seasons';
import { DAY_DURATION_SECONDS } from './constants';
import { isDead } from './flooding';
import { isRipe } from './plantNeeds';
import { getSeasonAfter } from './weather';
import type { WeatherKind } from './weather';

export type StormKind = 'frost' | 'heat' | 'rain' | 'wind';
/** Чем встречают непогоду. Первые четыре покупают один раз, мульчу кладут каждый раз заново */
export type ShelterId = 'cover' | 'net' | 'canopy' | 'stakes' | 'mulch';

export interface Storm {
  kind: StormKind;
  at: number;
  until: number;
  /** Что игрок уже приготовил */
  done: ShelterId[];
  /** Влажность земли в начале непогоды: сухой земле не страшен ливень, политой – жара */
  water?: Record<string, number>;
}

export const STORM_LEVEL = 5;
const MINUTE = 60_000;
/** Сезон в игре длится 35 минут, и непогода умещается в один сезон */
export const STORM_MINUTES = 25;
const SEASON_START = 4 * MINUTE;
/** За сколько часов игра предупреждает */
const WARN_HOURS = 6;
/** Раньше чем через столько минут непогода не начнётся: нужно успеть приготовиться */
const MIN_NOTICE = 40;
const [DAY_START, DAY_END] = [10, 20];

interface StormInfo {
  name: string;
  /** «Скоро …», «Прошёл …» */
  danger: string;
  weather: WeatherKind;
  shelters: ShelterId[];
}

export const STORMS: Record<StormKind, StormInfo> = {
  frost: { name: 'Заморозок', danger: 'На холоде рост останавливается, листья темнеют.', weather: 'frost', shelters: ['cover', 'mulch'] },
  heat: { name: 'Сильная жара', danger: 'Земля сохнет в два-три раза быстрее, растения растут вдвое медленнее.', weather: 'heat', shelters: ['net', 'mulch'] },
  rain: { name: 'Ливень', danger: 'Земля намокает, на сырых листьях легче появляется грибок.', weather: 'rain', shelters: ['canopy', 'mulch'] },
  wind: { name: 'Сильный ветер', danger: 'Высокие кусты гнутся, ветки ломаются.', weather: 'cloudy', shelters: ['stakes'] },
};

export const getStormIcon = (kind: StormKind): IconName => (kind === 'wind' ? 'weather.wind' : `weather.${STORMS[kind].weather}`);

export const SHELTERS: Record<ShelterId, { name: string; action: string; price: number }> = {
  cover: { name: 'Укрывной материал', action: 'Накрыть грядки', price: 400 },
  net: { name: 'Притеняющая сетка', action: 'Натянуть сетку', price: 500 },
  canopy: { name: 'Навес', action: 'Поставить навес', price: 800 },
  stakes: { name: 'Колышки', action: 'Подвязать кусты', price: 250 },
  mulch: { name: 'Мульча', action: 'Замульчировать', price: 0 },
};
/** Литров ботвы на растение, а если ботвы нет – монет за солому */
export const MULCH_LEAVES = 0.3;
export const STRAW_PRICE = 15;

/** Какую часть опасности снимает каждое средство */
const SHARES: Record<StormKind, Partial<Record<ShelterId | 'watered' | 'dry', number>>> = {
  frost: { cover: 1, mulch: 0.3 },
  heat: { net: 0.7, mulch: 0.3, watered: 0.4 },
  rain: { canopy: 0.8, mulch: 0.3, dry: 0.4 },
  wind: { stakes: 1 },
};
const WATERED = 60;
const DRY = 60;
/** Стёкла теплицы от ветра и ливня спасают, от мороза и жары – только отчасти */
const GLASS: Record<StormKind, number> = { frost: 0.6, heat: 0.6, rain: 0, wind: 0 };
/** Меньше этой доли – растение под защитой */
export const SAFE_BELOW = 0.35;
const HARD_SHARE = 0.25;
export const MAX_HARD = 2;
/** Единиц качества за непогоду, проведённую совсем без защиты, и предел за всю жизнь */
const QUALITY_LOSS = 4;
const MAX_LOSS = 6;

export type Ground = 'open' | 'glass' | 'inside';
export interface StormGear { boxId: string | null; heaterId?: string | null; heaterMode?: string; exhaustId?: string | null; variableExhaustId?: string | null; exhaustMode?: string; coolerId?: string | null; coolerMode?: string }

/** Где стоит сад. Бокс непогоды не замечает */
export const getGround = (boxId: string | null | undefined): Ground => {
  const type = EQUIPMENT_SHOP.boxes.find((b) => b.id === boxId)?.type;
  return type === 'open' ? 'open' : type === 'greenhouse' ? 'glass' : 'inside';
};

export const isStormOn = (storm: Storm | null | undefined, now: number): boolean => !!storm && now >= storm.at && now < storm.until;
export const isAnnounced = (storm: Storm | null | undefined, now: number): storm is Storm => !!storm && now < storm.until && storm.at - now <= WARN_HOURS * 60 * MINUTE;
/** Опасна ли эта непогода там, где стоит сад */
export const isThreat = (kind: StormKind, ground: Ground): boolean => ground === 'open' || (ground === 'glass' && GLASS[kind] > 0);

/** Хватает ли в теплице приборов, которые справятся сами */
export const isGlassReady = (kind: StormKind, gear: StormGear): boolean =>
  kind === 'frost' ? !!gear.heaterId && (gear.heaterMode ?? 'on') !== 'off'
    : kind === 'heat' ? !!gear.exhaustId || (!!gear.variableExhaustId && gear.exhaustMode !== 'off') || (!!gear.coolerId && (gear.coolerMode ?? 'on') === 'on')
      : true;

/** Насколько растение беззащитно: 0 – в безопасности, 1 – принимает всё на себя */
export const getExposure = (storm: Storm, plant: PlantState, gear: StormGear): number => {
  const ground = getGround(gear.boxId);
  if (ground === 'inside' || isDead(plant) || isRipe(plant)) return 0;
  if (ground === 'glass' && (GLASS[storm.kind] === 0 || isGlassReady(storm.kind, gear))) return 0;
  // Семя в земле, а невысокому ростку и подвязанному кусту ветер не страшен
  if (plant.stage === 'seed' || (storm.kind === 'wind' && (plant.stage === 'sprout' || plant.training?.tied))) return 0;
  const shares = SHARES[storm.kind];
  const water = storm.water?.[plant.plantId] ?? plant.waterLevel;
  const safe = storm.done.reduce((sum, id) => sum + (shares[id] ?? 0), 0)
    + (water >= WATERED ? shares.watered ?? 0 : 0) + (water < DRY ? shares.dry ?? 0 : 0);
  const left = Math.max(0, 1 - safe) * (ground === 'glass' ? GLASS[storm.kind] : 1);
  return left * (1 - HARD_SHARE * Math.min(MAX_HARD, plant.storms?.hard ?? 0));
};

/** Что непогода делает с растением при такой беззащитности */
const AIR: Record<StormKind, { temperature?: number; humidity?: number; shift?: number; growth: number; thirst: number }> = {
  frost: { temperature: 1, growth: 1, thirst: 0.5 },
  heat: { temperature: 39, humidity: 30, growth: 0.5, thirst: -1.5 },
  rain: { shift: -5, humidity: 92, growth: 0.3, thirst: 1 },
  wind: { shift: -3, growth: 0.3, thirst: -0.3 },
};
const towards = (from: number, to: number | undefined, share: number) => (to === undefined ? from : from + (to - from) * share);

export const getStormAir = <T extends { temperature: number; humidity: number }>(kind: StormKind, air: T, share: number): T => ({
  ...air, temperature: towards(air.temperature, AIR[kind].temperature, share) + (AIR[kind].shift ?? 0) * share, humidity: towards(air.humidity, AIR[kind].humidity, share),
});
export const getStormGrowth = (kind: StormKind, exposure: number): number => 1 - AIR[kind].growth * exposure;
/** Во сколько раз меняется расход воды */
export const getStormThirst = (kind: StormKind, exposure: number): number => 1 - AIR[kind].thirst * exposure;
/** Сколько процентов влаги в минуту приносит ливень */
export const RAIN_PER_MINUTE = 4;

/** Какая часть непогоды прошла за шаг */
export const getStormShare = (storm: Storm, seconds: number): number => (seconds * 1000) / (storm.until - storm.at);

/** Непогода в оценке качества: закалка прибавляет, пережитое без защиты отнимает */
export const getStormQuality = ({ storms }: Pick<PlantState, 'storms'>): number =>
  Math.min(MAX_HARD, storms?.hard ?? 0) - Math.min(MAX_LOSS, Math.round((storms?.hit ?? 0) * QUALITY_LOSS));

/** Закаляются молодые растения: взрослому привыкать поздно */
export const canHarden = (plant: PlantState): boolean =>
  !isDead(plant) && (plant.stage === 'sprout' || plant.stage === 'vegetative') && (plant.storms?.hard ?? 0) < MAX_HARD;

const KINDS: Partial<Record<Season, StormKind[]>> = {
  spring: ['frost', 'frost', 'rain', 'wind'],
  summer: ['heat', 'heat', 'rain', 'wind'],
  autumn: ['rain', 'rain', 'frost', 'wind'],
};

export interface Calendar { season: Season; day: number; lastSyncTime: number }

/** Непогода на сегодня: случайный час днём, но не раньше, чем игрок успеет приготовиться. null – сегодня уже поздно */
export const planStorm = ({ season, day, lastSyncTime }: Calendar, ground: Ground, now: number, random: () => number = Math.random): Storm | null => {
  const from = new Date(now).setHours(DAY_START, 0, 0, 0);
  const to = new Date(now).setHours(DAY_END, 0, 0, 0);
  const wish = Math.max(from + random() * (to - from), now + MIN_NOTICE * MINUTE);
  const seasonMs = SEASON_DAYS * DAY_DURATION_SECONDS * 1000;
  // Зимой открытый грунт стоит дома, а мороз в теплице бывает и без того
  for (let n = 1; n < 400; n++) {
    const left = SEASON_DAYS * n - (day % SEASON_DAYS);
    const at = lastSyncTime * 1000 + left * DAY_DURATION_SECONDS * 1000 + SEASON_START;
    if (at < wish) continue;
    if (at > wish + 5 * seasonMs || new Date(at).getHours() >= 23 || new Date(at).getDate() !== new Date(now).getDate()) return null;
    const kinds = KINDS[getSeasonAfter(season, day, left)]?.filter((kind) => isThreat(kind, ground));
    if (!kinds?.length) continue;
    return { kind: kinds[Math.floor(random() * kinds.length)], at, until: at + STORM_MINUTES * MINUTE, done: [] };
  }
  return null;
};
