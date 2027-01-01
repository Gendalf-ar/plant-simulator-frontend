import { EQUIPMENT_SHOP } from '../config/equipment';
import { getAirflow } from './airFilter';
import { isGreenhouse } from './place';

export type AirTrouble = 'hot' | 'cold' | 'damp' | 'arid';

export interface AirGear {
  boxId: string | null;
  exhaustId?: string | null;
  variableExhaustId?: string | null;
  exhaustMode?: 'off' | 'on' | 'auto';
  exhaustCurrentPower?: number | null;
  coolerId: string | null;
  coolerMode?: 'on' | 'off';
  heaterId?: string | null;
  heaterMode?: 'on' | 'off';
  humidifierId?: string | null;
  humidifierMode?: 'auto' | 'on' | 'off';
  humidifierWater?: number | null;
  climateControllerId: string | null;
  sensorHumidityId: string | null;
  targetHumidity: number | null;
}

const isPro = (id: string | null) => !!EQUIPMENT_SHOP.climateControllers.find((c) => c.id === id)?.autoTargets;

/** Что сделать с воздухом именно в этом саду: смотрим, какие приборы уже стоят и работают ли они. limit – крайняя температура, которую терпит сорт */
export const getAirAdvice = (trouble: AirTrouble, gear: AirGear, roomTemperature: number, limit: number): string => {
  const isOpen = (EQUIPMENT_SHOP.boxes.find((b) => b.id === gear.boxId)?.type ?? 'open') === 'open';
  const hasExhaust = !!gear.exhaustId || !!gear.variableExhaustId;
  const isBlowing = getAirflow(gear) > 0;
  const cooler = EQUIPMENT_SHOP.coolers.find((c) => c.id === gear.coolerId);
  const isCooling = !!cooler && (gear.coolerMode ?? 'on') === 'on';

  switch (trouble) {
    case 'hot':
      // Вытяжка берёт воздух из комнаты: холоднее, чем там, она не сделает
      if (!isOpen && !hasExhaust && roomTemperature < limit) return 'Поставьте вытяжку: она унесёт жар лампы';
      if (!isOpen && hasExhaust && !isBlowing) return 'Включите вытяжку: она унесёт жар лампы';
      if (!cooler) return roomTemperature >= limit ? `${isGreenhouse(gear.boxId) ? 'На улице' : 'В комнате'} тоже жарко, одной вытяжки мало. Поможет кондиционер` : 'Прибавьте вытяжку или возьмите лампу послабее';
      return isCooling ? 'Поставьте кондиционеру температуру пониже' : 'Включите кондиционер';
    case 'cold':
      if (gear.heaterId) return (gear.heaterMode ?? 'on') === 'off' ? 'Включите обогреватель' : hasExhaust && isGreenhouse(gear.boxId) && isBlowing && gear.exhaustId ? 'Обогреватель не справляется: вытяжка выдувает тепло. Снимите её на зиму или поставьте регулируемую' : 'Поставьте обогревателю температуру повыше';
      if (cooler?.heats) return isCooling ? 'Поставьте сплит-системе температуру повыше' : 'Включите сплит-систему, она греет в холод';
      return isGreenhouse(gear.boxId) ? 'Поставьте в теплицу обогреватель: стёкла от мороза не спасут' : 'Поставьте обогреватель. Обычный кондиционер только охлаждает';
    case 'damp':
      if (isOpen) return 'На улице сыро. В боксе или теплице влагу унесёт вытяжка';
      if (gear.humidifierId && gear.humidifierMode === 'on') return 'Выключите увлажнитель';
      if (!hasExhaust) return 'Поставьте вытяжку: она уносит влагу';
      if (!isBlowing) return 'Включите вытяжку: она уносит влагу';
      if (gear.climateControllerId && gear.sensorHumidityId && (isPro(gear.climateControllerId) || gear.targetHumidity !== null)) {
        if (!cooler) return 'Снаружи тоже сыро, и вытяжки мало. Поставьте кондиционер: он сушит воздух';
        if (!isCooling) return 'Включите кондиционер: он сушит воздух';
        if (gear.variableExhaustId && gear.exhaustMode !== 'auto') return 'Переключите вытяжку на «Авто»';
        return 'Климат-контроль уже сушит воздух, подождите немного';
      }
      return gear.variableExhaustId && (gear.exhaustCurrentPower ?? 0) >= 100 ? 'Вытяжка уже на полной. Поможет кондиционер с климат-контролем: он сушит воздух' : 'Прибавьте вытяжку';
    case 'arid':
      if (isOpen) return 'На открытом воздухе увлажнитель почти не помогает. Перенесите растения в бокс или теплицу';
      if (!gear.humidifierId) return 'Поставьте увлажнитель';
      if ((gear.humidifierWater ?? 0) <= 0) return 'Долейте воду в увлажнитель';
      if (gear.humidifierMode === 'on') return 'Увлажнитель не справляется: убавьте вытяжку';
      if (gear.humidifierMode === 'auto' && gear.climateControllerId && gear.sensorHumidityId && (isPro(gear.climateControllerId) || gear.targetHumidity !== null)) {
        return isPro(gear.climateControllerId) ? 'Увлажнитель не справляется: возьмите мощнее' : 'Поднимите влажность в климат-контроле';
      }
      return 'Включите увлажнитель кнопкой «Вкл»';
  }
};

interface Controlled { label: string; state: 'on' | 'off' | 'missing'; text: string }

/** Чем управляет климат-контроль и чего ему не хватает */
export const getControlled = (gear: AirGear & { sensorTempId: string | null; sensorCo2Id: string | null; co2GeneratorId: string | null; co2Mode?: 'auto' | 'on' | 'off' }): Controlled[] => {
  const sensor = (label: string, id: string | null): Controlled => (id ? { label, state: 'on', text: '✓ есть' } : { label, state: 'missing', text: 'не хватает' });
  const device = (label: string, id: string | null | undefined, isAuto: boolean, job: string, hint = 'включите «Авто»'): Controlled =>
    !id ? { label, state: 'off', text: 'нет' } : isAuto ? { label, state: 'on', text: `✓ ${job}` } : { label, state: 'missing', text: hint };
  return [
    sensor('Датчик температуры', gear.sensorTempId),
    sensor('Датчик влажности', gear.sensorHumidityId),
    device('Регулируемая вытяжка', gear.variableExhaustId, (gear.exhaustMode ?? 'auto') === 'auto', 'остужает, сушит'),
    // Обычная вытяжка без регулировки контроллеру не подчиняется и сушит воздух, даже когда это лишнее
    ...(gear.exhaustId ? [{ label: 'Обычная вытяжка', state: 'off' as const, text: 'дует всегда' }] : []),
    device('Увлажнитель', gear.humidifierId, (gear.humidifierMode ?? 'auto') === 'auto', 'увлажняет'),
    device('Кондиционер', gear.coolerId, (gear.coolerMode ?? 'on') === 'on', EQUIPMENT_SHOP.coolers.find((c) => c.id === gear.coolerId)?.heats ? 'остужает, греет' : 'остужает', 'выключен'),
    device('Обогреватель', gear.heaterId, (gear.heaterMode ?? 'on') === 'on', 'греет', 'выключен'),
    ...(gear.co2GeneratorId ? [
      sensor('Датчик CO₂', gear.sensorCo2Id),
      device('Генератор CO₂', gear.co2GeneratorId, (gear.co2Mode ?? 'auto') === 'auto', 'даёт CO₂'),
    ] : []),
  ];
};

/** Почему увлажнитель молчит в режиме «Авто» */
export const getHumidifierNote = (gear: AirGear, target: number | null): string => {
  if (gear.humidifierMode === 'off') return 'Не работает.';
  if ((gear.humidifierWater ?? 0) <= 0) return 'Вода кончилась, долейте её.';
  if (gear.humidifierMode === 'on') return 'Работает без остановки, пока есть вода.';
  if (!gear.climateControllerId || !gear.sensorHumidityId) return 'В режиме «Авто» не включится: нужны климат-контроль и датчик влажности. Без них нажмите «Вкл».';
  return target === null ? 'Задайте влажность в климат-контроле, иначе он не включится.' : `Включается сам, когда влажность ниже ${target}%.`;
};
