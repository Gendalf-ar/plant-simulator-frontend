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
  nutritionBonus: ['Питание', times],
  waterRetention: ['Удержание воды', share],
  insulation: ['Теплоизоляция', share],
  protection: ['Защита', percent],
  plantSlots: ['Мест для растений', plain],
  coolingPower: ['Охлаждение', plain],
  co2Boost: ['CO₂', (v) => `+${v} ppm`],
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
  freezerPlaces: ['Помещается урожаев', plain],
  dryingMinutes: ['Время сушки', (v) => `${v} мин`],
  // У датчиков точность – доля, у приборов для воды – погрешность в единицах измерения
  accuracy: ['Точность', (v) => `±${v}`],
};

const FLAGS: Record<string, string> = {
  dimmable: 'Регулировка яркости',
  speedControl: 'Регулировка скорости',
  climateControl: 'Держит климат',
  heats: 'Греет в холод',
  autoTargets: 'Сам подбирает климат',
  autoRefill: 'Сам набирает воду',
};

const SPECTRUM: Record<string, string> = { veg: 'для роста', flower: 'для цветения', full: 'полный' };

export const getEquipmentSpecs = (equipment: object): { label: string; value: string }[] => {
  const data = equipment as Record<string, unknown>;
  const specs = Object.entries(NUMBERS).flatMap(([key, [label, format]]) => {
    const value = data[key];
    if (key === 'accuracy' && 'type' in data) return [{ label, value: share(value as number) }];
    return typeof value === 'number' && value !== 0 ? [{ label, value: format(value) }] : [];
  });
  if (typeof data.spectrumType === 'string' && SPECTRUM[data.spectrumType]) {
    specs.push({ label: 'Спектр', value: SPECTRUM[data.spectrumType] });
  }
  if (typeof data.plates === 'string') specs.push({ label: 'Плиты', value: data.plates });
  for (const [key, label] of Object.entries(FLAGS)) if (data[key] === true) specs.push({ label, value: 'да' });
  return specs;
};
