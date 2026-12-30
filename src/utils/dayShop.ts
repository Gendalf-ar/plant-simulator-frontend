import { EQUIPMENT_SHOP } from '../config/equipment';
import { SEED_STRAINS } from '../config/seeds';
import { PlantVariety } from '../types/plant';

export interface DayOffer {
  itemId: string;
  /** seed или тип оборудования для buyEquipment */
  type: string;
  count: number;
  fullPrice: number;
  price: number;
  isBought: boolean;
}

// Лишнее продаётся за половину цены, поэтому скидка всегда меньше 50%, иначе её можно было бы перепродавать
const SEED_DISCOUNT = 0.4;
const SUPPLY_DISCOUNT = 0.4;
const GEAR_DISCOUNT = 0.2;
/** Семена дня можно купить чуть раньше, чем они откроются в магазине */
const EARLY_LEVELS = 2;

/** Случайные числа, одинаковые для одной и той же даты */
const createRandom = (text: string) => {
  let state = 2166136261;
  for (const char of text) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

interface Good {
  id: string;
  price: number;
  requiredLevel?: number;
  retired?: boolean;
}

const withType = (type: string, items: readonly Good[]) => items.map((item) => ({ ...item, type }));

const SUPPLIES = [
  ...withType('fertilizer', EQUIPMENT_SHOP.fertilizers),
  ...withType('booster', EQUIPMENT_SHOP.boosters),
  ...withType('treatment', EQUIPMENT_SHOP.treatments),
];
const PRESS_SUPPLIES = withType('pressSupply', EQUIPMENT_SHOP.pressSupplies);

const GEAR = [
  ...withType('pot', EQUIPMENT_SHOP.pots),
  ...withType('pot', EQUIPMENT_SHOP.hydroSystems),
  ...withType('light', EQUIPMENT_SHOP.lights),
  ...withType('box', EQUIPMENT_SHOP.boxes),
  ...withType('ventilation', EQUIPMENT_SHOP.ventilations),
  ...withType('automation', EQUIPMENT_SHOP.automations),
  ...withType('cooler', EQUIPMENT_SHOP.coolers),
  ...withType('heater', EQUIPMENT_SHOP.heaters),
  ...withType('co2', EQUIPMENT_SHOP.co2Generators),
  ...withType('timer', EQUIPMENT_SHOP.timers),
  ...withType('sensor', EQUIPMENT_SHOP.sensors),
  ...withType('climate', EQUIPMENT_SHOP.climateControllers),
  ...withType('filter', EQUIPMENT_SHOP.carbonFilters),
  ...withType('humidifier', EQUIPMENT_SHOP.humidifiers),
  ...withType('press', EQUIPMENT_SHOP.presses),
  ...withType('drying', EQUIPMENT_SHOP.dryingRacks),
  ...withType('freezer', EQUIPMENT_SHOP.freezers),
  ...withType('kitchen', EQUIPMENT_SHOP.kitchen),
  ...withType('extraction', EQUIPMENT_SHOP.extraction.filter((i) => i.id !== 'wash-ice')),
].filter((i) => !i.retired && i.price > 0);

interface Buyer {
  level: number;
  coins: number;
  inventory: { id: string; quantity: number }[];
}

/** Товары дня: семена канны, другие семена, расходники и вещь, которой у игрока ещё нет */
export const createDayOffers = (date: string, { level, coins, inventory }: Buyer): DayOffer[] => {
  const random = createRandom(date);
  const pick = <T,>(list: T[]): T | undefined => list[Math.floor(random() * list.length)];
  const owned = new Set(inventory.filter((i) => i.quantity > 0).map((i) => i.id));
  const offer = (item: (Good & { type: string }) | undefined, count: number, discount: number): DayOffer[] =>
    item ? [{ itemId: item.id, type: item.type, count, fullPrice: item.price * count, price: Math.ceil(item.price * count * (1 - discount)), isBought: false }] : [];

  const seeds = withType('seed', SEED_STRAINS.filter((s) => s.requiredLevel <= level + EARLY_LEVELS && s.price >= 30));
  const isWeed = (item: Good) => item.id.startsWith(`${PlantVariety.WEED}-`);
  const hasPress = EQUIPMENT_SHOP.presses.some((p) => owned.has(p.id));
  const supplies = [...SUPPLIES, ...(hasPress ? PRESS_SUPPLIES : [])].filter((i) => (i.requiredLevel ?? 1) <= level);
  // Вещь по карману или такая, на которую можно быстро накопить
  const gear = GEAR.filter((i) => (i.requiredLevel ?? 1) <= level && !owned.has(i.id));
  const affordable = gear.filter((i) => i.price <= Math.max(3000, coins * 2));

  return [
    ...offer(pick(seeds.filter(isWeed)), 3, SEED_DISCOUNT),
    ...offer(pick(seeds.filter((s) => !isWeed(s))), 3, SEED_DISCOUNT),
    ...offer(pick(supplies), 2, SUPPLY_DISCOUNT),
    ...offer(pick(affordable.length ? affordable : gear), 1, GEAR_DISCOUNT),
  ];
};
