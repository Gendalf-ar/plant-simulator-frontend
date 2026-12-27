import type { HydroPart, HydroSystem } from '../../types/equipment';

/**
 * Системы без земли. Ставятся вместо горшка и сами качают раствор из бака.
 * Прибавку к росту дают, только пока ppm и pH в баке подходят растению: расчёт в utils/hydro.ts
 */
export const hydroSystems: HydroSystem[] = [
  {
    id: 'pot-flow', name: 'Проточная система', size: 'large', bonusHealth: 20, bonusGrowth: 1.2, volumeMultiplier: 1,
    hydro: { bonus: 0.1, strictness: 1.5, parts: ['hydro-clay', 'hydro-perlite', 'hydro-wool'] },
    description: 'Насос гонит раствор через наполнитель и возвращает его в бак. Прощает небольшие ошибки, с неё легко начать.',
    price: 3000, requiredLevel: 7,
  },
  {
    id: 'pot-dwc', name: 'DWC: корни в растворе', size: 'large', bonusHealth: 24, bonusGrowth: 1.25, volumeMultiplier: 1,
    hydro: { bonus: 0.2, strictness: 2, parts: ['hydro-stone'] },
    description: 'Корни висят в растворе, а компрессор насыщает его воздухом. Растёт быстрее, но за ppm и pH нужно следить.',
    price: 12000, requiredLevel: 12,
  },
  {
    id: 'pot-aero', name: 'Аэропоника', size: 'large', bonusHealth: 30, bonusGrowth: 1.3, volumeMultiplier: 1,
    hydro: { bonus: 0.3, strictness: 3, parts: ['hydro-nozzle'] },
    description: 'Форсунки распыляют раствор туманом прямо на корни. Самый быстрый рост и самая высокая цена ошибки.',
    price: 24000, requiredLevel: 18,
  },
];

/** Наполнители и сменные детали. retention – сколько раствора держится у корней: чем больше, тем меньше его уходит */
export const hydroParts: HydroPart[] = [
  { id: 'hydro-wool', name: 'Минеральная вата', use: 'harvest', packSize: 5, retention: 0.9, price: 400, requiredLevel: 7, description: 'Кубики на один урожай. Долго держат раствор, поэтому его уходит меньше всего.' },
  { id: 'hydro-perlite', name: 'Перлит для гидропоники', use: 'harvest', packSize: 10, retention: 0.65, price: 500, requiredLevel: 7, description: 'Дешевле ваты, но раствора уходит больше. Одна порция на урожай.' },
  { id: 'hydro-clay', name: 'Стеклянные шарики', use: 'forever', packSize: 1, retention: 0.5, price: 2400, requiredLevel: 7, description: 'Моются и служат вечно, один набор на одну систему. Раствор почти не держат, его уходит больше всего.' },
  { id: 'hydro-stone', name: 'Распылитель для компрессора', use: 'hours', packSize: 48, retention: 0.85, price: 280, requiredLevel: 12, description: 'Насыщает раствор пузырьками. Со временем забивается: одного хватает на 48 часов роста.' },
  { id: 'hydro-nozzle', name: 'Набор форсунок', use: 'hours', packSize: 48, retention: 0.75, price: 380, requiredLevel: 18, description: 'Превращают раствор в туман. Изнашиваются: набора хватает на 48 часов роста.' },
];
