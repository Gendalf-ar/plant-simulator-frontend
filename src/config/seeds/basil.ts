import { PlantVariety } from '../../types/plant';
import { genes } from './genetics';
import type { SeedConfig } from './types';

const idealConditions = {
  tempMin: 20, tempMax: 28,
  humidityMin: 50, humidityMax: 70,
  co2Min: 400, co2Max: 1000,
  npk: { n: 3, p: 1, k: 2 },
  photoperiodVeg: 16,
  photoperiodFlower: 16,
  lightPreference: { veg: 0.8, flower: 0.8 },
};

export const basilSeeds: SeedConfig[] = [
  {
    id: 'basil-genovese',
    name: 'Генуэзский',
    category: PlantVariety.BASIL,
    description: 'Классика для соуса песто: крупные ложковидные листья и сильный аромат.',
    growth: 60,
    genes: genes(4, 3, 3, 3, 3, 'green'),
    requiredLevel: 2,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'basil-greek',
    name: 'Греческий',
    category: PlantVariety.BASIL,
    description: 'Маленькие листья и плотный куст. Неприхотлив и хорошо живёт в горшке.',
    growth: 60,
    genes: genes(3, 2, 3, 5, [3, 4], 'green'),
    requiredLevel: 4,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'basil-yerevan',
    name: 'Ереванский',
    category: PlantVariety.BASIL,
    description: 'Фиолетовые листья с пряным запахом гвоздики и чая.',
    growth: 180,
    genes: genes(3, 3, 4, 3, 3, 'purple'),
    requiredLevel: 6,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'basil-thai',
    name: 'Тайский',
    category: PlantVariety.BASIL,
    description: 'Пахнет анисом и не теряет аромат в горячих блюдах.',
    growth: 480,
    genes: genes(3, 4, 4, 2, 3, 'green'),
    requiredLevel: 8,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'basil-dark-opal',
    name: 'Тёмный опал',
    category: PlantVariety.BASIL,
    description: 'Почти чёрные листья. Растёт медленнее зелёных и требует ухода.',
    growth: 480,
    genes: genes(2, 4, 5, 2, 2, 'purple'),
    requiredLevel: 10,
    idealConditions,
    floweringType: 'auto',
  },
];
