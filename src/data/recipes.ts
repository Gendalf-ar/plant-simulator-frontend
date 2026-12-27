import type { KitchenStation } from '../types/equipment';
import { PlantVariety } from '../types/plant';

/** Настройка, которую подбирает повар */
export interface CookDial {
  min: number;
  max: number;
  step: number;
  /** С этого значения начинают. Подсказка после блюда подведёт к лучшему */
  start: number;
  best: number;
  /** Насколько можно ошибиться без потерь */
  tolerance: number;
  /** Что сказать, если значение меньше или больше нужного */
  low: string;
  high: string;
}

export interface Recipe {
  id: string;
  name: string;
  about: string;
  requiredLevel: number;
  station: KitchenStation;
  /** Сколько порций урожая идёт на одно блюдо */
  parts: Partial<Record<PlantVariety, number>>;
  /** Во сколько раз блюдо дороже продуктов, если всё сделано верно */
  share: number;
  heat?: CookDial;
  /** Минуты. Число – время всегда одно */
  minutes: CookDial | number;
}

const { TOMATO, PEPPER, CUCUMBER, CACTUS, STRAWBERRY, BASIL, MINT, SUNFLOWER } = PlantVariety;
const HOUR = 60;

/** Кухня открывается на этом уровне */
export const KITCHEN_LEVEL = 3;

// Режимы взяты из руководств по домашним заготовкам: 82–85 °C для огурцов, 104 °C для варенья, 35–46 °C для трав, 60 °C для овощей
export const RECIPES: Recipe[] = [
  {
    id: 'salad', name: 'Летний салат', about: 'Томаты и огурцы с грядки. Греть ничего не нужно.', requiredLevel: 3, station: 'table',
    parts: { [TOMATO]: 2, [CUCUMBER]: 2 }, share: 1.15, minutes: 5,
  },
  {
    id: 'mint-tea', name: 'Мятный чай', about: 'Листья заливают горячей водой и накрывают крышкой.', requiredLevel: 3, station: 'stove',
    parts: { [MINT]: 2 }, share: 1.2,
    heat: { min: 60, max: 100, step: 1, start: 80, best: 95, tolerance: 4, low: 'Вода остыла раньше, чем мята отдала аромат. Возьмите погорячее.', high: 'Крутой кипяток унёс часть аромата. Возьмите чуть прохладнее.' },
    minutes: { min: 2, max: 20, step: 1, start: 4, best: 8, tolerance: 1, low: 'Чай вышел слабым. Настаивайте дольше.', high: 'Чай начал горчить. Настаивайте меньше.' },
  },
  {
    id: 'tomato-sauce', name: 'Томатный соус', about: 'Томаты медленно уваривают, базилик добавляют в конце.', requiredLevel: 4, station: 'stove',
    parts: { [TOMATO]: 3, [BASIL]: 1 }, share: 1.35,
    heat: { min: 70, max: 115, step: 1, start: 105, best: 94, tolerance: 3, low: 'Соус едва тёплый и не уваривается. Прибавьте огонь.', high: 'Соус бурлил и пригорал. Пусть еле кипит, убавьте огонь.' },
    minutes: { min: 10, max: 90, step: 5, start: 25, best: 45, tolerance: 5, low: 'Соус жидкий. Варите дольше.', high: 'Соус переварился и потерял свежесть. Варите меньше.' },
  },
  {
    id: 'pickles', name: 'Огурцы в банке', about: 'Банки с рассолом прогревают в воде. Кипяток огурцам ни к чему.', requiredLevel: 5, station: 'stove',
    parts: { [CUCUMBER]: 4 }, share: 1.35,
    heat: { min: 70, max: 100, step: 1, start: 92, best: 84, tolerance: 1, low: 'Так огурцы долго не простоят. Нагрейте воду сильнее.', high: 'Огурцы размякли и не хрустят. Нагревайте слабее.' },
    minutes: { min: 5, max: 60, step: 5, start: 20, best: 30, tolerance: 0, low: 'Банки не прогрелись. Держите их дольше.', high: 'Огурцы потеряли хруст. Держите их меньше.' },
  },
  {
    id: 'dried-herbs', name: 'Сушёные травы', about: 'Базилик и мята сохнут в слабом тепле, чтобы не выдохлись.', requiredLevel: 5, station: 'dryer',
    parts: { [BASIL]: 2, [MINT]: 2 }, share: 1.4,
    heat: { min: 25, max: 75, step: 1, start: 55, best: 40, tolerance: 4, low: 'Листья темнеют, пока сохнут. Добавьте тепла.', high: 'Эфирные масла улетучились. Сушите прохладнее.' },
    minutes: { min: HOUR, max: 6 * HOUR, step: 30, start: 2 * HOUR, best: 3 * HOUR, tolerance: 0, low: 'Внутри осталась влага. Сушите дольше.', high: 'Листья пересохли в пыль. Сушите меньше.' },
  },
  {
    id: 'strawberry-jam', name: 'Клубничное варенье', about: 'Готово, когда закипает выше воды: сахар уже загустил сироп.', requiredLevel: 6, station: 'stove',
    parts: { [STRAWBERRY]: 4 }, share: 1.35,
    heat: { min: 96, max: 114, step: 1, start: 100, best: 104, tolerance: 0, low: 'Варенье осталось жидким. Доведите его до большей температуры.', high: 'Сироп темнеет и отдаёт карамелью. Остановитесь раньше.' },
    minutes: { min: 10, max: 60, step: 5, start: 40, best: 25, tolerance: 5, low: 'Ягоды не пропитались сиропом. Варите дольше.', high: 'Цвет и аромат ушли. Варите меньше.' },
  },
  {
    id: 'pesto', name: 'Песто с семечками', about: 'Базилик растирают с семечками. Нагрев ему вредит.', requiredLevel: 6, station: 'table',
    parts: { [BASIL]: 3, [SUNFLOWER]: 1 }, share: 1.2, minutes: 5,
  },
  {
    id: 'lecho', name: 'Лечо', about: 'Сладкий перец тушат в томатах до мягкости.', requiredLevel: 7, station: 'stove',
    parts: { [PEPPER]: 3, [TOMATO]: 2 }, share: 1.35,
    heat: { min: 70, max: 115, step: 1, start: 85, best: 96, tolerance: 3, low: 'Перец остался жёстким. Прибавьте огонь.', high: 'Овощи пригорели ко дну. Убавьте огонь.' },
    minutes: { min: 10, max: 80, step: 5, start: 60, best: 35, tolerance: 5, low: 'Перец ещё хрустит. Тушите дольше.', high: 'Перец разварился. Тушите меньше.' },
  },
  {
    id: 'roasted-seeds', name: 'Жареные семечки', about: 'Семечки калят в духовке и перемешивают.', requiredLevel: 7, station: 'stove',
    parts: { [SUNFLOWER]: 3 }, share: 1.3,
    heat: { min: 100, max: 220, step: 5, start: 185, best: 150, tolerance: 5, low: 'Семечки скорее сохнут, чем жарятся. Прибавьте жар.', high: 'Скорлупа подгорела, а внутри сыро. Убавьте жар.' },
    minutes: { min: 5, max: 60, step: 5, start: 20, best: 35, tolerance: 5, low: 'Вкус ещё сырой. Жарьте дольше.', high: 'Семечки горчат. Жарьте меньше.' },
  },
  {
    id: 'lemonade', name: 'Клубничный лимонад с мятой', about: 'Ягоды и мяту разминают и заливают холодной водой.', requiredLevel: 8, station: 'table',
    parts: { [STRAWBERRY]: 2, [MINT]: 1 }, share: 1.2, minutes: 5,
  },
  {
    id: 'dried-tomatoes', name: 'Вяленые томаты', about: 'Половинки томатов сохнут с базиликом почти весь день или ночь.', requiredLevel: 9, station: 'dryer',
    parts: { [TOMATO]: 4, [BASIL]: 1 }, share: 1.5,
    heat: { min: 40, max: 90, step: 1, start: 75, best: 60, tolerance: 3, low: 'Томаты закисают, пока сохнут. Добавьте тепла.', high: 'Снаружи корка, внутри сырость. Сушите прохладнее.' },
    minutes: { min: 4 * HOUR, max: 14 * HOUR, step: 30, start: 6 * HOUR, best: 9 * HOUR, tolerance: 30, low: 'Томаты ещё сырые. Сушите дольше.', high: 'Томаты стали как чипсы. Сушите меньше.' },
  },
  {
    id: 'candied-cactus', name: 'Цукаты из кактуса', about: 'Очищенный кактус вымачивают в сиропе и подсушивают.', requiredLevel: 10, station: 'dryer',
    parts: { [CACTUS]: 4 }, share: 1.45,
    heat: { min: 35, max: 85, step: 1, start: 45, best: 57, tolerance: 3, low: 'Цукаты остались липкими. Добавьте тепла.', high: 'Сахар потемнел. Сушите прохладнее.' },
    minutes: { min: 3 * HOUR, max: 12 * HOUR, step: 30, start: 10 * HOUR, best: 7 * HOUR, tolerance: 30, low: 'Середина ещё сырая. Сушите дольше.', high: 'Цукаты затвердели. Сушите меньше.' },
  },
];

export const findRecipe = (id: string): Recipe | undefined => RECIPES.find((r) => r.id === id);

export const getDishImage = (id: string): string => `/images/dishes/${id}.webp`;

/** Из этих культур готовят */
export const isEdible = (variety: string): boolean => RECIPES.some((r) => variety in r.parts);
