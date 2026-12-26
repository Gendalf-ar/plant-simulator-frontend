export type MasteryId = 'crop' | 'workshop' | 'trade' | 'science';
export type Mastery = Partial<Record<MasteryId, number>>;

/** С этого уровня монеты можно вкладывать в мастерство */
export const MASTERY_LEVEL = 10;
export const MAX_RANK = 20;

export interface MasterySkill {
  id: MasteryId;
  name: string;
  /** Что растёт. Прибавка подставляется перед текстом */
  effect: string;
  /** Прибавка за одну ступень */
  step: number;
}

export const MASTERY: MasterySkill[] = [
  { id: 'crop', name: 'Щедрый сад', effect: 'к цене урожая', step: 0.01 },
  { id: 'workshop', name: 'Рука мастера', effect: 'к цене розина', step: 0.01 },
  { id: 'trade', name: 'Свой покупатель', effect: 'к оплате заказов', step: 0.05 },
  { id: 'science', name: 'Опытный агроном', effect: 'к опыту за урожай', step: 0.01 },
];

const FIRST_PRICE = 50_000;
/** Каждая следующая ступень дороже на 40%, поэтому монетам всегда есть применение */
const PRICE_GROWTH = 1.4;

/** Цена следующей ступени, когда rank уже куплено */
export const getMasteryPrice = (rank: number): number => {
  const price = FIRST_PRICE * PRICE_GROWTH ** rank;
  const round = 10 ** (Math.floor(Math.log10(price)) - 1);
  return Math.round(price / round) * round;
};

/** Множитель умения: 1 – без прибавки */
export const getMasteryBonus = (mastery: Mastery, id: MasteryId): number =>
  1 + Math.min(MAX_RANK, mastery[id] ?? 0) * MASTERY.find((s) => s.id === id)!.step;
