import { PlantVariety } from '../types/plant';

/** С этого уровня открыт экран замеса: к нему уже доступны все простые компоненты */
export const SOIL_LEVEL = 3;

export interface SoilComponent {
  /** Буква в номере смеси. Менять нельзя: по ней узнаются смеси из сохранений */
  code: string;
  /** Товар магазина, у которого берутся свойства */
  id: string;
  name: string;
  about: string;
  /** Монет за литр */
  price: number;
  /** Насколько рыхлит смесь: 1 – как перлит */
  air: number;
  /** Дешёвого мешка мало: чтобы добавлять в смеси, сначала нужно купить его в магазине */
  needsOwned?: boolean;
}

/** Из чего мешают землю. Порядок задаёт и вид экрана, и номер смеси */
export const SOIL_COMPONENTS: SoilComponent[] = [
  { code: 'u', id: 'substrate-soil-universal', name: 'Земля', about: 'Питает растение', price: 1, air: 0 },
  { code: 'r', id: 'substrate-soil-rich', name: 'Плодородная земля', about: 'Питательнее обычной', price: 2, air: 0 },
  { code: 'l', id: 'substrate-soil-living', name: 'Живая земля', about: 'Самая питательная', price: 10, air: 0, needsOwned: true },
  { code: 'c', id: 'substrate-coconut', name: 'Кокос', about: 'Немного рыхлит', price: 1.6, air: 0.3 },
  { code: 't', id: 'substrate-peat', name: 'Торф', about: 'Держит удобрения', price: 2, air: 0 },
  { code: 'v', id: 'substrate-vermiculite', name: 'Вермикулит', about: 'Держит воду', price: 2.4, air: 0.25 },
  { code: 'p', id: 'substrate-perlite', name: 'Перлит', about: 'Даёт воздух', price: 2.4, air: 1 },
  { code: 'k', id: 'substrate-clay', name: 'Керамзит', about: 'Дренаж, до 20%', price: 1.6, air: 1 },
];

/** Керамзит полезен как дренаж. Всё, что сверх этой доли, корням уже не помогает */
export const MAX_CLAY_PARTS = 2;

export interface SoilTaste {
  /** Сколько десятых долей смеси должны рыхлить землю */
  air: [number, number];
  /** Как хорошо смесь должна держать удобрения */
  hold: number;
  /** Проверенный рецепт из простых компонентов */
  recipe: string;
  /** Для кого: «Смесь для томатов» */
  forWhom: string;
}

export const SOIL_TASTES: Record<PlantVariety, SoilTaste> = {
  [PlantVariety.TOMATO]: { air: [2, 3], hold: 21.5, recipe: 'mix-u5-t2-p2-k1', forWhom: 'томатов' },
  [PlantVariety.PEPPER]: { air: [2, 3], hold: 21.5, recipe: 'mix-u5-t2-p2-k1', forWhom: 'перцев' },
  [PlantVariety.CUCUMBER]: { air: [1, 2], hold: 25, recipe: 'mix-u5-t3-p1-k1', forWhom: 'огурцов' },
  [PlantVariety.WEED]: { air: [3, 4], hold: 19.5, recipe: 'mix-u4-t2-p3-k1', forWhom: 'канны' },
  [PlantVariety.CACTUS]: { air: [5, 7], hold: 8, recipe: 'mix-u4-p4-k2', forWhom: 'кактусов' },
  [PlantVariety.STRAWBERRY]: { air: [2, 3], hold: 21.5, recipe: 'mix-u5-t2-p2-k1', forWhom: 'клубники' },
  [PlantVariety.BASIL]: { air: [2, 3], hold: 21.5, recipe: 'mix-u5-t2-p2-k1', forWhom: 'базилика' },
  [PlantVariety.MINT]: { air: [1, 2], hold: 25, recipe: 'mix-u5-t3-p1-k1', forWhom: 'мяты' },
  [PlantVariety.SUNFLOWER]: { air: [2, 3], hold: 21.5, recipe: 'mix-u5-t2-p2-k1', forWhom: 'подсолнухов' },
};
