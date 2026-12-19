// src/data/imagePaths.ts

// ========== Изображения оборудования ==========
export const equipmentImages: Record<string, string> = {
  // Горшки
  'pot-small': '/images/equipment/pots/pot-small.svg',
  'pot-medium': '/images/equipment/pots/pot-medium.svg',
  'pot-large': '/images/equipment/pots/pot-large.svg',
  // Лампы
  'light-led': '/images/equipment/lights/led.png',
  'light-hps': '/images/equipment/lights/hps.png',
  'light-fluorescent': '/images/equipment/lights/fluorescent.png',
  // Субстраты
  'substrate-soil': '/images/equipment/substrates/soil.png',
  'substrate-coconut': '/images/equipment/substrates/coconut.png',
  'substrate-hydro': '/images/equipment/substrates/hydro.png',
  // Боксы
  'box-open': '/images/equipment/boxes/open.png',
  'box-growbox': '/images/equipment/boxes/growbox.png',
  'box-greenhouse': '/images/equipment/boxes/greenhouse.png',
  // Вентиляция
  'vent-exhaust-small': '/images/equipment/ventilations/vent-exhaust-small.png',
  'vent-exhaust-medium': '/images/equipment/ventilations/vent-exhaust-medium.png',
  'vent-exhaust-large': '/images/equipment/ventilations/vent-exhaust-large.png',
  'vent-fan-small': '/images/equipment/ventilations/vent-fan-small.png',
  'vent-fan-medium': '/images/equipment/ventilations/vent-fan-medium.png',
  'vent-fan-large': '/images/equipment/ventilations/vent-fan-large.png',
};

// ========== Изображения семян (по сортам) ==========
export const seedImages: Record<string, string> = {
  tomato: '/images/seeds/tomato.png',
  pepper: '/images/seeds/pepper.png',
  cucumber: '/images/seeds/cucumber.png',
  weed: '/images/seeds/weed.png',
  cactus: '/images/seeds/cactus.png',
};

// Семейства товаров: первое подходящее начало id определяет картинку
const equipmentFamilies: [prefix: string, image: string][] = [
  ['box-growbox', '/images/equipment/boxes/growbox.png'],
  ['box-greenhouse', '/images/equipment/boxes/greenhouse.png'],
  ['led-', '/images/equipment/lights/led.png'],
  ['hps-', '/images/equipment/lights/hps.png'],
  ['fluo-', '/images/equipment/lights/fluorescent.png'],
  ['substrate-soil', '/images/equipment/substrates/soil.png'],
  ['substrate-peat', '/images/equipment/substrates/soil.png'],
  ['substrate-clay', '/images/equipment/substrates/hydro.png'],
  ['substrate-perlite', '/images/equipment/items/substrate-perlite.svg'],
  ['substrate-vermiculite', '/images/equipment/items/substrate-vermiculite.svg'],
  ['vexhaust-', '/images/equipment/items/variable-exhaust.svg'],
  ['humidifier-', '/images/equipment/items/humidifier.svg'],
  ['cooler-', '/images/equipment/items/cooler.svg'],
  ['co2-bag', '/images/equipment/items/co2-bag.svg'],
  ['co2-', '/images/equipment/items/co2-cylinder.svg'],
  ['climate-', '/images/equipment/items/climate.svg'],
  ['timer-', '/images/equipment/items/timer.svg'],
  ['treatment-fungicide', '/images/equipment/items/treatment-fungicide.svg'],
  ['treatment-insecticide', '/images/equipment/items/treatment-insecticide.svg'],
  ['fertilizer-veg', '/images/equipment/items/fertilizer-veg.svg'],
  ['fertilizer-bloom', '/images/equipment/items/fertilizer-bloom.svg'],
  ['auto-water', '/images/equipment/items/automation.svg'],
  ['auto-fertilizer', '/images/equipment/items/automation-feed.svg'],
  ['auto-ph', '/images/equipment/items/meter-ph.svg'],
  ['auto-tds', '/images/equipment/items/meter-tds.svg'],
  ['sensor-co2', '/images/equipment/items/sensor-co2.svg'],
  ['sensor-', '/images/equipment/items/sensor.svg'],
  ['tds-meter', '/images/equipment/items/meter-tds.svg'],
  ['ph-meter', '/images/equipment/items/meter-ph.svg'],
  ['ph-up', '/images/equipment/items/ph-up.svg'],
  ['ph-down', '/images/equipment/items/ph-down.svg'],
];

export const getEquipmentImage = (id: string): string | undefined =>
  equipmentImages[id] ?? equipmentFamilies.find(([prefix]) => id.startsWith(prefix))?.[1];
