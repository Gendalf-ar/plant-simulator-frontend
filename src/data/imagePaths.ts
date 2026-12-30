// src/data/imagePaths.ts
import { getSeedPacket } from '../components/Art/plantFrames';

// ========== Пакеты семян по культурам ==========
export const seedImages: Record<string, string> = Object.fromEntries(
  ['tomato', 'pepper', 'cucumber', 'weed', 'cactus', 'strawberry', 'basil', 'mint', 'sunflower'].map((variety) => [variety, getSeedPacket(variety)]),
);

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
  'hydro-perlite': 'substrate-perlite',
  'substrate-hydro': 'substrate-clay',
  'box-growbox': 'box-growbox-medium',
  'box-greenhouse': 'box-greenhouse-small',
};

/** Начала id тех товаров, для которых есть снимок */
const FAMILIES = [
  'pot-', 'hydro-', 'box-', 'vent-', 'filter-', 'substrate-', 'humidifier-', 'cooler-', 'heater-', 'co2-', 'climate-', 'timer-', 'treatment-', 'booster-', 'fertilizer-',
  'auto-', 'can-', 'sensor-', 'tds-meter-', 'ph-', 'press-', 'trichome-sifter', 'wash-', 'freezer-', 'drying-', 'curing-', 'kitchen-',
];

export const getEquipmentImage = (id: string): string | undefined => {
  if (/^(led|hps|fluo|light)-/.test(id)) return `${SHOP_IMAGES}/lamp-${getLampModel(id)}.webp`;
  if (id.startsWith('vexhaust-')) return `${SHOP_IMAGES}/variable-exhaust.webp`;
  if (id.startsWith('press-bag-')) return `${SHOP_IMAGES}/press-bag.webp`;
  return FAMILIES.some((prefix) => id.startsWith(prefix)) ? `${SHOP_IMAGES}/${RENAMED[id] ?? id}.webp` : undefined;
};
