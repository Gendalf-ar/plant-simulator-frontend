import { PlantVariety } from '../../types/plant';
import { genes } from './genetics';
import type { SeedConfig } from './types';

const idealConditions = {
  tempMin: 18, tempMax: 24,
  humidityMin: 50, humidityMax: 70,
  co2Min: 400, co2Max: 1000,
  npk: { n: 2, p: 1, k: 3 },
  photoperiodVeg: 16,
  photoperiodFlower: 16,
  lightPreference: { veg: 0.8, flower: 0.9 },
};

export const strawberrySeeds: SeedConfig[] = [
  {
    id: 'strawberry-elizabeth',
    name: 'Королева Елизавета II',
    category: PlantVariety.STRAWBERRY,
    description: 'Ремонтантная: плодоносит волнами всё лето. Ягоды крупные и плотные.',
    growth: 180,
    genes: genes([3, 4], 4, 2, 3, 3, 'red'),
    requiredLevel: 4,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'strawberry-alexandrina',
    name: 'Александрина',
    category: PlantVariety.STRAWBERRY,
    description: 'Лесная земляника без усов. Ягоды мелкие, зато очень душистые.',
    growth: 60,
    genes: genes([4, 5], 2, 4, 4, 3, 'red'),
    form: 'wild',
    requiredLevel: 5,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'strawberry-albion',
    name: 'Альбион',
    category: PlantVariety.STRAWBERRY,
    description: 'Цветёт при любой длине дня. Ягоды конусом, сладкие и не мнутся.',
    growth: 480,
    genes: genes(3, 4, 4, 3, 2, 'red'),
    requiredLevel: 7,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'strawberry-white-soul',
    name: 'Белая душа',
    category: PlantVariety.STRAWBERRY,
    description: 'Земляника с кремовыми ягодами. Пахнет ананасом, а птицы её не замечают.',
    growth: 180,
    genes: genes(3, 2, 5, 4, 3, 'white'),
    form: 'wild',
    requiredLevel: 9,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'strawberry-monterey',
    name: 'Монтерей',
    category: PlantVariety.STRAWBERRY,
    description: 'Сильный куст и крупные ягоды. Просит много света и подкормок.',
    growth: 1440,
    genes: genes(2, 5, 4, 3, 1, 'red'),
    requiredLevel: 12,
    idealConditions,
    floweringType: 'auto',
  },
];
