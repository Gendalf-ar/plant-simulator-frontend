import { PlantVariety } from '../../types/plant';
import { buildStrain } from './build';
import { genes } from './genetics';
import type { SeedConfig, SeedStrain } from './types';

const VEGETABLE = {
  tempMin: 20, tempMax: 28,
  humidityMin: 60, humidityMax: 80,
  co2Min: 400, co2Max: 1200,
  npk: { n: 2, p: 1, k: 3 },
  photoperiodVeg: 16,
  photoperiodFlower: 12,
  lightPreference: { veg: 0.8, flower: 0.9 },
};
const WEED = {
  tempMin: 22, tempMax: 28,
  humidityMin: 40, humidityMax: 60,
  co2Min: 400, co2Max: 1500,
  npk: { n: 3, p: 1, k: 2 },
  photoperiodVeg: 18,
  photoperiodFlower: 12,
  lightPreference: { veg: 0.9, flower: 1 },
};

const configs: SeedConfig[] = [
  {
    id: 'tomato-comet', name: 'Комета', category: PlantVariety.TOMATO,
    description: 'Фиолетовый томат в полоску. Растёт быстро и редко болеет.',
    growth: 180, genes: genes(4, 3, 5, 4, 3, 'purple'), form: 'striped', requiredLevel: 3,
    idealConditions: VEGETABLE, floweringType: 'auto',
  },
  {
    id: 'pepper-lantern', name: 'Фонарик', category: PlantVariety.PEPPER,
    description: 'Жёлтые перцы, похожие на бумажные фонарики. Сорт выносливый, плоды дорогие.',
    growth: 180, genes: genes(3, 4, 5, 5, 3, 'yellow'), form: 'habanero', requiredLevel: 3,
    idealConditions: VEGETABLE, floweringType: 'auto',
  },
  {
    id: 'cucumber-pearl', name: 'Жемчужина', category: PlantVariety.CUCUMBER,
    description: 'Круглые белые огурчики. Воды и питания просит мало.',
    growth: 180, genes: genes(3, 4, 4, 3, 5, 'white'), form: 'lemon', requiredLevel: 3,
    idealConditions: VEGETABLE, floweringType: 'auto',
  },
  {
    id: 'strawberry-snow-maiden', name: 'Снегурочка', category: PlantVariety.STRAWBERRY,
    description: 'Белая клубника с крупными ягодами. Прохлады не боится и плодоносит волнами. Семена дарят на Новый год.',
    growth: 180, genes: genes(4, 4, 5, 4, 3, 'white'), requiredLevel: 3,
    idealConditions: {
      tempMin: 16, tempMax: 24,
      humidityMin: 50, humidityMax: 70,
      co2Min: 400, co2Max: 1000,
      npk: { n: 2, p: 1, k: 3 },
      photoperiodVeg: 16,
      photoperiodFlower: 16,
      lightPreference: { veg: 0.8, flower: 0.9 },
    },
    floweringType: 'auto',
  },
  {
    id: 'cactus-ruby', name: 'Рубин', category: PlantVariety.CACTUS,
    description: 'Семейка кактусов с красными цветками. Почти не требует ухода.',
    growth: 480, genes: genes(3, 4, 5, 4, 5, 'red'), form: 'cluster', requiredLevel: 3,
    idealConditions: {
      tempMin: 25, tempMax: 35,
      humidityMin: 10, humidityMax: 30,
      co2Min: 300, co2Max: 800,
      npk: { n: 1, p: 2, k: 1 },
      photoperiodVeg: 14,
      photoperiodFlower: 10,
      lightPreference: { veg: 0.9, flower: 1 },
    },
    floweringType: 'auto',
  },
  {
    id: 'weed-amethyst', name: 'Аметист', category: PlantVariety.WEED,
    isAutoflower: true, thcContent: '19–23%', habit: 'indica', resin: 5,
    description: 'Приземистый куст с тёмно-фиолетовыми шишками. Смолы много, поэтому розина выходит больше.',
    growth: 480, genes: genes(3, 4, 5, 4, 3, 'purple'), aroma: ['berry', 'spice'], requiredLevel: 3,
    idealConditions: WEED, floweringType: 'auto',
  },
  {
    id: 'weed-amber', name: 'Янтарь', category: PlantVariety.WEED,
    isAutoflower: true, thcContent: '17–21%', habit: 'sativa', resin: 5,
    description: 'Высокий куст с оранжевыми шишками. Зреет быстро, смолы много.',
    growth: 480, genes: genes(4, 4, 4, 4, 3, 'orange'), aroma: ['fruit', 'citrus'], requiredLevel: 3,
    idealConditions: WEED, floweringType: 'auto',
  },
];

/** Сорта из лавки редкостей и новогодний подарок. В магазине, альбоме и заказах их нет */
export const RARE_STRAINS: SeedStrain[] = configs.map(buildStrain);
