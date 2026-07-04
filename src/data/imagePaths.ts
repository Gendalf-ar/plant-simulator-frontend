// src/data/imagePaths.ts

// ========== Изображения растений (по сортам) ==========
export const plantStageImages: Record<string, string> = {
  seed: '/images/plants/seed.png',
  sprout: '/images/plants/sprout.png',
  young: '/images/plants/young.png',
  mature: '/images/plants/mature.png',
  flowering: '/images/plants/flowering.png',
  fruiting: '/images/plants/fruiting.png',
};

// Изображения стадий для каждого сорта
export const plantStageImagesByVariety: Record<string, Record<string, string>> = {
  tomato: {
    seed: '/images/plants/tomato/seed.png',
    sprout: '/images/plants/tomato/sprout.png',
    young: '/images/plants/tomato/young.png',
    mature: '/images/plants/tomato/mature.png',
    flowering: '/images/plants/tomato/flowering.png',
    fruiting: '/images/plants/tomato/fruiting.png',
  },
  pepper: {
    seed: '/images/plants/pepper/seed.png',
    sprout: '/images/plants/pepper/sprout.png',
    young: '/images/plants/pepper/young.png',
    mature: '/images/plants/pepper/mature.png',
    flowering: '/images/plants/pepper/flowering.png',
    fruiting: '/images/plants/pepper/fruiting.png',
  },
  cucumber: {
    seed: '/images/plants/cucumber/seed.png',
    sprout: '/images/plants/cucumber/sprout.png',
    young: '/images/plants/cucumber/young.png',
    mature: '/images/plants/cucumber/mature.png',
    flowering: '/images/plants/cucumber/flowering.png',
    fruiting: '/images/plants/cucumber/fruiting.png',
  },
  weed: {
    seed: '/images/plants/weed/seed.png',
    sprout: '/images/plants/weed/sprout.png',
    young: '/images/plants/weed/young.png',
    mature: '/images/plants/weed/mature.png',
    flowering: '/images/plants/weed/flowering.png',
    fruiting: '/images/plants/weed/fruiting.png',
  },
  cactus: {
    seed: '/images/plants/cactus/seed.png',
    sprout: '/images/plants/cactus/sprout.png',
    young: '/images/plants/cactus/young.png',
    mature: '/images/plants/cactus/mature.png',
    flowering: '/images/plants/cactus/flowering.png',
    fruiting: '/images/plants/cactus/fruiting.png',
  },
};

// ========== Изображения оборудования ==========
export const equipmentImages: Record<string, string> = {
  // Горшки
  'pot-small': '/images/equipment/pots/pot-small.png',
  'pot-medium': '/images/equipment/pots/pot-medium.png',
  'pot-large': '/images/equipment/pots/pot-large.png',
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