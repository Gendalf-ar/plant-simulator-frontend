// src/data/imagePaths.ts

// ========== Изображения семян (по сортам) ==========
export const seedImages: Record<string, string> = {
  tomato: '/images/seeds/tomato.svg',
  pepper: '/images/seeds/pepper.svg',
  cucumber: '/images/seeds/cucumber.svg',
  weed: '/images/seeds/weed.svg',
  cactus: '/images/seeds/cactus.svg',
};

// ========== Изображения оборудования ==========
// Снимки объёмных моделей. Имя файла совпадает с id товара, исключения перечислены ниже
const SHOP_IMAGES = '/images/equipment/real';

const LAMPS: Record<string, string> = {
  'hps-t2': 'hps-1', 'hps-t3': 'hps-2', 'hps-t4': 'hps-3',
  'light-led': 'led-1', 'light-hps': 'hps-1', 'light-fluorescent': 'fluo-1',
};

/** Модель лампы для магазина и сада: led-t3 → led-3 */
export const getLampModel = (id: string): string => LAMPS[id] ?? id.replace('-t', '-');

const RENAMED: Record<string, string> = {
  'substrate-soil': 'substrate-soil-universal',
  'substrate-hydro': 'substrate-clay',
  'box-growbox': 'box-growbox-medium',
  'box-greenhouse': 'box-greenhouse-small',
};

/** Начала id тех товаров, для которых есть снимок */
const FAMILIES = [
  'pot-', 'box-', 'vent-', 'substrate-', 'humidifier-', 'cooler-', 'co2-', 'climate-', 'timer-', 'treatment-', 'booster-', 'fertilizer-',
  'auto-', 'sensor-', 'tds-meter-', 'ph-', 'press-', 'trichome-sifter', 'wash-', 'freezer-', 'drying-net',
];

export const getEquipmentImage = (id: string): string | undefined => {
  if (/^(led|hps|fluo|light)-/.test(id)) return `${SHOP_IMAGES}/lamp-${getLampModel(id)}.webp`;
  if (id.startsWith('vexhaust-')) return `${SHOP_IMAGES}/variable-exhaust.webp`;
  if (id.startsWith('press-bag-')) return `${SHOP_IMAGES}/press-bag.webp`;
  return FAMILIES.some((prefix) => id.startsWith(prefix)) ? `${SHOP_IMAGES}/${RENAMED[id] ?? id}.webp` : undefined;
};
