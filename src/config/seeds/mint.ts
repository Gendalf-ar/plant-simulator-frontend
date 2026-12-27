import { PlantVariety } from '../../types/plant';
import { genes } from './genetics';
import type { SeedConfig } from './types';

const idealConditions = {
  tempMin: 15, tempMax: 25,
  humidityMin: 55, humidityMax: 75,
  co2Min: 400, co2Max: 1000,
  npk: { n: 3, p: 1, k: 2 },
  photoperiodVeg: 16,
  photoperiodFlower: 16,
  lightPreference: { veg: 0.6, flower: 0.7 },
};

export const mintSeeds: SeedConfig[] = [
  {
    id: 'mint-spearmint',
    name: 'Кудрявая мята',
    category: PlantVariety.MINT,
    description: 'Мягкий вкус без холодка. Её кладут в чай и лимонад.',
    growth: 60,
    genes: genes(4, 3, 2, 4, 2, 'green'),
    requiredLevel: 3,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'mint-peppermint',
    name: 'Перечная мята',
    category: PlantVariety.MINT,
    description: 'Самая холодящая: в листьях много ментола.',
    growth: 180,
    genes: genes(3, 3, 4, 4, 2, 'green'),
    requiredLevel: 5,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'mint-apple',
    name: 'Яблочная мята',
    category: PlantVariety.MINT,
    description: 'Пушистые листья с запахом яблока и мяты.',
    growth: 180,
    genes: genes(3, 4, 3, 5, 2, 'green'),
    requiredLevel: 7,
    idealConditions,
    floweringType: 'auto',
  },
  {
    id: 'mint-chocolate',
    name: 'Шоколадная мята',
    category: PlantVariety.MINT,
    description: 'Пахнет мятной шоколадкой. Хороша для десертов.',
    growth: 480,
    genes: genes(3, 3, 5, 3, 3, 'green'),
    requiredLevel: 10,
    idealConditions,
    floweringType: 'auto',
  },
];
