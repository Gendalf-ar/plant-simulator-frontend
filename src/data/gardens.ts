export interface GardenStep {
  /** Сколько растений поместится во втором саду */
  places: number;
  level: number;
  price: number;
}

/** Второй сад и его расширения. То же самое на сервере, в src/gardens.ts */
export const GARDEN_STEPS: GardenStep[] = [
  { places: 4, level: 18, price: 500_000 },
  { places: 6, level: 21, price: 1_000_000 },
  { places: 8, level: 24, price: 2_000_000 },
];

export const GARDEN_LEVEL = GARDEN_STEPS[0].level;
export const MAX_GARDEN_NAME = 14;
/** Подсказки для названия */
export const GARDEN_NAMES = ['Канна', 'Томаты', 'Теплица', 'Опыты'];

/** Что можно купить следующим. undefined – всё уже куплено */
export const getNextStep = (places: number): GardenStep | undefined => GARDEN_STEPS.find((s) => s.places > places);
