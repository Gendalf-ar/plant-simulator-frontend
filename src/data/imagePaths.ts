// src/data/imagePaths.ts

// ========== Изображения оборудования ==========
export const equipmentImages: Record<string, string> = {
  // Горшки
  'pot-small': '/images/equipment/pots/pot-small.svg',
  'pot-medium': '/images/equipment/pots/pot-medium.svg',
  'pot-large': '/images/equipment/pots/pot-large.svg',
  'pot-xl': '/images/equipment/pots/pot-xl.svg',
  'pot-air': '/images/equipment/pots/pot-air.svg',
  // Лампы
  'light-led': '/images/equipment/items/lamp-led.svg',
  'light-hps': '/images/equipment/items/lamp-hps.svg',
  'light-fluorescent': '/images/equipment/items/lamp-fluorescent.svg',
  // Субстраты
  'substrate-soil': '/images/equipment/items/substrate-soil.svg',
  'substrate-coconut': '/images/equipment/items/substrate-coconut.svg',
  'substrate-hydro': '/images/equipment/items/substrate-clay.svg',
  // Боксы
  'box-open': '/images/equipment/items/box-open.svg',
  'box-growbox': '/images/equipment/items/box-growbox-m.svg',
  'box-greenhouse': '/images/equipment/items/box-greenhouse-s.svg',
  // Вентиляция
  'vent-exhaust-small': '/images/equipment/items/vent-exhaust-small.svg',
  'vent-exhaust-medium': '/images/equipment/items/vent-exhaust-medium.svg',
  'vent-exhaust-large': '/images/equipment/items/vent-exhaust-large.svg',
  'vent-fan-small': '/images/equipment/items/vent-fan-small.svg',
  'vent-fan-medium': '/images/equipment/items/vent-fan-medium.svg',
  'vent-fan-large': '/images/equipment/items/vent-fan-large.svg',
};

// ========== Изображения семян (по сортам) ==========
export const seedImages: Record<string, string> = {
  tomato: '/images/seeds/tomato.svg',
  pepper: '/images/seeds/pepper.svg',
  cucumber: '/images/seeds/cucumber.svg',
  weed: '/images/seeds/weed.svg',
  cactus: '/images/seeds/cactus.svg',
};

// Семейства товаров: первое подходящее начало id определяет картинку
const equipmentFamilies: [prefix: string, image: string][] = [
  ['box-growbox-small', '/images/equipment/items/box-growbox-s.svg'],
  ['box-growbox-large', '/images/equipment/items/box-growbox-l.svg'],
  ['box-growbox-xl', '/images/equipment/items/box-growbox-xl.svg'],
  ['box-greenhouse-orangery', '/images/equipment/items/box-greenhouse-l.svg'],
  ['vent-exhaust', '/images/equipment/items/vent-exhaust-large.svg'],
  ['vent-fan', '/images/equipment/items/vent-fan-large.svg'],
  ['substrate-soil-living', '/images/equipment/items/substrate-soil-rich.svg'],
  ['box-greenhouse-large', '/images/equipment/items/box-greenhouse-l.svg'],
  ['box-growbox', '/images/equipment/items/box-growbox-m.svg'],
  ['box-greenhouse', '/images/equipment/items/box-greenhouse-s.svg'],
  ['led-', '/images/equipment/items/lamp-led.svg'],
  ['hps-', '/images/equipment/items/lamp-hps.svg'],
  ['fluo-', '/images/equipment/items/lamp-fluorescent.svg'],
  ['substrate-soil-rich', '/images/equipment/items/substrate-soil-rich.svg'],
  ['substrate-soil', '/images/equipment/items/substrate-soil.svg'],
  ['substrate-peat', '/images/equipment/items/substrate-peat.svg'],
  ['substrate-clay', '/images/equipment/items/substrate-clay.svg'],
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
  ...['organic', 'root', 'bloom', 'resin'].map((kind): [string, string] => [`booster-${kind}`, `/images/equipment/items/booster-${kind}.svg`]),
  ['fertilizer-veg', '/images/equipment/items/fertilizer-veg.svg'],
  ['fertilizer-bloom', '/images/equipment/items/fertilizer-bloom.svg'],
  ['auto-water', '/images/equipment/items/automation.svg'],
  ['auto-fertilizer', '/images/equipment/items/automation-feed.svg'],
  ['auto-ph', '/images/equipment/items/meter-ph.svg'],
  ['auto-tds', '/images/equipment/items/meter-tds.svg'],
  ['sensor-co2', '/images/equipment/items/sensor-co2.svg'],
  ['sensor-', '/images/equipment/items/sensor.svg'],
  ['tds-meter', '/images/equipment/items/meter-tds.svg'],
  ['press-neo', '/images/equipment/items/press-neo.svg'],
  ['press-basilisk', '/images/equipment/items/press-basilisk.svg'],
  ['press-bag', '/images/equipment/items/press-bag.svg'],
  ['press-paper', '/images/equipment/items/press-paper.svg'],
  ['trichome-sifter', '/images/equipment/items/trichome-sifter.svg'],
  ['wash-machine', '/images/equipment/items/wash-machine.svg'],
  ['wash-ice', '/images/equipment/items/wash-ice.svg'],
  ...([25, 50, 75, 120] as const).map((m): [string, string] => [`wash-bag-${m}`, `/images/equipment/items/wash-bag-${m}.svg`]),
  ['freezer-small', '/images/equipment/items/freezer-small.svg'],
  ['freezer-chest', '/images/equipment/items/freezer-chest.svg'],
  ['drying-net', '/images/equipment/items/drying-net.svg'],
  ['ph-meter', '/images/equipment/items/meter-ph.svg'],
  ['ph-up', '/images/equipment/items/ph-up.svg'],
  ['ph-down', '/images/equipment/items/ph-down.svg'],
];

export const getEquipmentImage = (id: string): string | undefined =>
  equipmentImages[id] ?? equipmentFamilies.find(([prefix]) => id.startsWith(prefix))?.[1];
