import { AILMENTS } from '../data/ailments';
import type { AilmentId } from '../data/ailments';
import type { HydroPart, HydroSystem } from '../types/equipment';
import { getHydroQuality, getPartUnit } from './hydro';

type Format = (value: number) => string;

const times: Format = (v) => `×${v}`;
const percent: Format = (v) => `${v}%`;
const share: Format = (v) => `${Math.round(v * 100)}%`;
const plain: Format = (v) => String(v);

/** Понятные игроку характеристики. Служебные поля в список не попадают */
const NUMBERS: Record<string, [string, Format]> = {
  power: ['Мощность', plain],
  lightEfficiency: ['Эффективность света', times],
  uvIntensity: ['УФ-свет', percent],
  irIntensity: ['ИК-свет', percent],
  bonusHealth: ['Здоровье', (v) => `+${v}`],
  bonusGrowth: ['Скорость роста', times],
  bonusCrop: ['Вес урожая', (v) => `+${v}%`],
  volumeMultiplier: ['Земли входит', (v) => `${Math.round(v * 10)} л`],
  bonusQuality: ['Качество урожая', (v) => `+${v}%`],
  airflow: ['Очищает воздуха', (v) => `до ${v} м³/ч`],
  nutritionBonus: ['Питание', times],
  waterRetention: ['Удержание воды', share],
  insulation: ['Теплоизоляция', share],
  protection: ['Защита', percent],
  plantSlots: ['Мест для растений', plain],
  coolingPower: ['Охлаждение', plain],
  heatingPower: ['Мощность', (v) => `${v / 1000} кВт`],
  co2Boost: ['Подача CO₂', (v) => `до ${v} ppm в секунду в боксе на 200 л`],
  durationHours: ['Работает', (v) => `${v} ч`],
  capacity: ['Бак', (v) => `${v} л`],
  tankLiters: ['Бак', (v) => `${v} л`],
  minPower: ['Мощность от', plain],
  maxPower: ['Мощность до', plain],
  maxTons: ['Усилие', (v) => `${v} т`],
  loadGrams: ['Помещается за раз', (v) => `до ${v} г`],
  tempError: ['Погрешность температуры', (v) => `±${v} °C`],
  micron: ['Сетка', (v) => `${v} мкм`],
  packSize: ['В упаковке', (v) => `${v} шт.`],
  dryingPlaces: ['Сохнет сразу', plain],
  curingPlaces: ['Помещается урожаев', plain],
  stepsPerAiring: ['Проветривать', (v) => (v > 1 ? 'раз в час' : 'раз в полчаса')],
  freezerPlaces: ['Помещается урожаев', plain],
  cookingPlaces: ['Готовится сразу', plain],
  dishesPerPlace: ['Блюд на одном месте', plain],
  dryingMinutes: ['Время сушки', (v) => `${v} мин`],
  // У датчиков точность – доля, у приборов для воды – погрешность в единицах измерения
  accuracy: ['Точность', (v) => `±${v}`],
};

const FLAGS: Record<string, string> = {
  dimmable: 'Регулировка яркости',
  speedControl: 'Регулировка скорости',
  heats: 'Греет в холод',
  autoTargets: 'Сам подбирает климат',
  climateSet: 'Настройка климата',
  autoRefill: 'Сам набирает воду',
};

const CURED: Record<AilmentId, string> = { phytophthora: 'фитофторы', mildew: 'мучнистой росы', aphids: 'тли', mites: 'паутинного клеща', whitefly: 'белокрылки' };

const SPECTRUM: Record<string, string> = { veg: 'для роста', flower: 'для цветения', full: 'полный' };

export const getEquipmentSpecs = (equipment: object): { label: string; value: string }[] => {
  const data = equipment as Record<string, unknown>;
  const specs = Object.entries(NUMBERS).flatMap(([key, [label, format]]) => {
    const value = data[key];
    if (key === 'volumeMultiplier' && data.hydro) return [];
    if (key === 'accuracy' && typeof value === 'number' && 'type' in data) return [{ label, value: share(value as number) }];
    return typeof value === 'number' && value !== 0 ? [{ label, value: format(value) }] : [];
  });
  if (typeof data.spectrumType === 'string' && SPECTRUM[data.spectrumType]) {
    specs.push({ label: 'Спектр', value: SPECTRUM[data.spectrumType] });
  }
  const cured = AILMENTS.filter((a) => a.cure === data.type).map((a) => CURED[a.id]);
  if (cured.length > 0) specs.push({ label: 'Помогает от', value: cured.join(' и ') });
  if (data.type === 'greenhouse') specs.push({ label: 'Зимой', value: 'нужен обогреватель' });
  if (data.heatingPower) specs.push({ label: 'Греет', value: 'теплицу, бокс и комнату' });
  if (data.climateControl === true) specs.push({ label: 'Рост под крышей', value: '+10%' });
  if ('airflow' in data) specs.push({ label: 'Работает', value: 'вместе с вытяжкой' });
  if (data.id === 'timer-basic') specs.push({ label: 'С лампой и верными часами', value: 'рост +5%' });
  if (typeof data.id === 'string' && data.id.startsWith('climate-')) specs.push({ label: 'Управляет', value: 'вытяжкой, увлажнителем, кондиционером, обогревателем, CO₂' }, { label: 'Нужны', value: 'датчики температуры и влажности' });
  if (data.npkPercent && typeof data.tier === 'number') {
    const { n, p, k } = data.npkPercent as { n: number; p: number; k: number };
    specs.push(
      { label: 'Состав N-P-K', value: [n, p, k].map((v) => v.toLocaleString('ru-RU')).join(' – ') + '%' },
      { label: 'Норма на литр', value: `около ${Math.round(30 / (n + p + k))} мл` },
      { label: 'Микроэлементы', value: ['базовые', 'расширенные', 'полный набор'][data.tier - 1] },
      { label: 'pH воды', value: data.phEffect ? 'немного снижает' : 'не меняет, нужен PH-' },
    );
  }
  if (data.hydro) {
    const { bonus, strictness } = data.hydro as HydroSystem['hydro'];
    specs.push(
      { label: 'С точным раствором', value: `рост ещё +${Math.round(bonus * 100)}%` },
      { label: 'Цена ошибки в ppm и pH', value: times(strictness) },
      { label: 'Качество урожая', value: `−${Math.abs(getHydroQuality(String(data.id)))}` },
      { label: 'Полив', value: 'сама, из бака' },
    );
  }
  if (typeof data.retention === 'number') {
    const part = data as unknown as HydroPart;
    specs.length = 0;
    specs.push(
      { label: 'В упаковке', value: getPartUnit(part, part.packSize) },
      { label: 'Хватает', value: { harvest: 'на урожай каждой', forever: 'навсегда', hours: 'на часы роста' }[part.use] },
      { label: 'Расход раствора', value: part.retention >= 0.85 ? 'малый' : part.retention >= 0.6 ? 'средний' : 'большой' },
    );
  }
  if (typeof data.strength === 'number') specs.push({ label: 'Сила', value: `${data.strength.toLocaleString('ru-RU')} pH за мл` });
  if (typeof data.plates === 'string') specs.push({ label: 'Плиты', value: data.plates });
  for (const [key, label] of Object.entries(FLAGS)) if (data[key] === true) specs.push({ label, value: 'да' });
  return specs;
};
