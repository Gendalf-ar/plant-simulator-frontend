import { SIMULATION } from '../config/simulation';

export interface Air { temperature: number; humidity: number; co2: number }

const { air: AIR, baseBoxVolume } = SIMULATION;

/** Сколько пара помещается в воздухе при такой температуре. Тёплый воздух вмещает больше, поэтому при нагреве он становится суше */
const getSaturation = (temperature: number): number => Math.exp((17.62 * temperature) / (243.12 + temperature));

/** Относительная влажность того же воздуха после нагрева или охлаждения */
export const warmHumidity = (humidity: number, from: number, to: number): number =>
  (humidity * getSaturation(from)) / getSaturation(to);

/** Дефицит влаги в воздухе (VPD), кПа: сколько пара воздух ещё может забрать у листьев и земли */
export const getVpd = (temperature: number, humidity: number): number =>
  0.6112 * getSaturation(temperature) * (1 - Math.min(100, humidity) / 100);

/** Воздух, при котором растение пьёт обычно: тёплая комната днём, 26 °C и 55% */
const USUAL_VPD = getVpd(26, 55);

/** Во сколько раз быстрее обычного уходит вода. Жители сухих мест бережнее: они привыкли к такому воздуху */
export const getThirst = (air: Pick<Air, 'temperature' | 'humidity'>, home: { tempMin: number; tempMax: number; humidityMin: number; humidityMax: number }): number => {
  const homeVpd = getVpd((home.tempMin + home.tempMax) / 2, (home.humidityMin + home.humidityMax) / 2);
  return Math.min(AIR.thirstMax, Math.max(AIR.thirstMin, getVpd(air.temperature, air.humidity) / Math.max(USUAL_VPD, homeVpd)));
};

interface Room { volume: number; insulation: number; isOpen: boolean }

/** Какая доля воздуха меняется за секунду сама собой, через щели и клапаны. У открытого грунта стен нет */
export const getLeak = ({ volume, insulation, isOpen }: Room): number =>
  isOpen ? AIR.openExchange : (AIR.leak * (1 - insulation) * baseBoxVolume) / volume;

/** Какую долю воздуха меняет вытяжка за секунду: чем она мощнее и чем меньше бокс, тем больше */
export const getExhaustExchange = (power: number, { volume, isOpen }: Room): number =>
  isOpen ? 0 : (AIR.exhaustPer100 * (power / 100) * baseBoxVolume) / volume;

/** Сколько тепла уходит через стенки за секунду. Поверхность растёт медленнее объёма, поэтому большой бокс держит тепло дольше */
export const getWallLoss = ({ volume, insulation, isOpen }: Room): number =>
  isOpen ? 0 : AIR.wallLoss * (1 - insulation) * Math.cbrt(baseBoxVolume / volume);

interface Thermostat { target: number; temperature: number; outside: number; heatRate: number; heat: number; maxHeat: number; maxCool: number }

/** Сколько тепла в секунду добавить (или забрать, если меньше нуля), чтобы в теплице держалась заданная температура. Больше своей мощности прибор не даст */
export const getThermostatHeat = ({ target, temperature, outside, heatRate, heat, maxHeat, maxCool }: Thermostat): number =>
  Math.max(-maxCool, Math.min(maxHeat, heatRate * (target - outside) - heat + (target - temperature) * AIR.thermostat));

/** Какой обмен воздуха удержит температуру. Ближе градуса к воздуху снаружи вытяжка всё равно не подведёт */
export const getVentForHeat = ({ target, seen, gain = 1, outside, heat, wallLoss }: { target: number; seen: number; gain?: number; outside: number; heat: number; wallLoss: number }): number =>
  heat / Math.max(1, target - outside) - wallLoss + (seen - target) * AIR.ventPerDegree * gain;

/** Какой обмен воздуха удержит влажность. fresh – влажность свежего воздуха, когда он нагреется в боксе */
export const getVentForDamp = ({ target, seen, gain = 1, fresh, moisture }: { target: number; seen: number; gain?: number; fresh: number; moisture: number }): number =>
  (moisture * (1 - target / 100)) / Math.max(2, target - fresh) + (seen - target) * AIR.ventPerPercent * gain;

export interface GasFlow { target: number; maxFlow: number }

export interface AirChange {
  /** Воздух вокруг бокса */
  outside: Air;
  /** Доля воздуха, которая меняется за секунду */
  exchange: number;
  wallLoss: number;
  /** Нагрев от лампы, °C в секунду */
  heat: number;
  /** Испарение листьев, % в секунду в совсем сухом воздухе. Чем воздух влажнее, тем оно слабее */
  transpiration: number;
  /** Увлажнитель, % в секунду */
  mist: number;
  /** Растения: меньше нуля – забирают CO₂, больше – выдыхают, ppm в секунду */
  co2Flow: number;
  /** Открытый баллон: до какого уровня и не больше скольких ppm в секунду он даёт */
  gas?: GasFlow;
  seconds: number;
}

/** Значение стремится к равновесию: быстро, пока разница велика, и всё медленнее потом */
const settle = (value: number, balance: number, rate: number, seconds: number): number =>
  balance + (value - balance) * Math.exp(-rate * seconds);

/** Выше этого газ не поднимется: столько же вытяжка и щели уносят, сколько даёт баллон */
export const getGasCeiling = (outside: number, exchange: number, co2Flow: number, maxFlow: number): number =>
  Math.min(AIR.co2Max, outside + (maxFlow + co2Flow) / exchange);

/** CO₂ через несколько секунд. Клапан возмещает то, что уносит вентиляция, и прикрывается у цели, поэтому газ набирается постепенно */
const stepCo2 = (co2: number, { outside, exchange, co2Flow, gas, seconds }: Pick<AirChange, 'outside' | 'exchange' | 'co2Flow' | 'gas' | 'seconds'>): number => {
  if (!gas) return settle(co2, outside.co2 + co2Flow / exchange, exchange, seconds);
  let level = co2;
  // Клапан всё время подстраивается, поэтому длинный шаг делим на секунды
  for (let left = seconds; left > 0; left -= 1) {
    const need = exchange * (gas.target - outside.co2) - co2Flow + (gas.target - level) * AIR.co2Valve;
    const flow = Math.min(gas.maxFlow, Math.max(0, need));
    level = settle(level, outside.co2 + (co2Flow + flow) / exchange, exchange, Math.min(1, left));
  }
  return level;
};

/** Воздух в боксе через несколько секунд. Вытяжка не «убавляет» влагу, тепло и CO₂, а меняет воздух на тот, что снаружи */
export const stepAir = (air: Air, { outside, exchange, wallLoss, heat, transpiration, mist, co2Flow, gas, seconds }: AirChange): Air => {
  const heatRate = exchange + wallLoss;
  const temperature = settle(air.temperature, outside.temperature + heat / heatRate, heatRate, seconds);

  const drying = exchange + transpiration / 100;
  const incoming = Math.min(100, warmHumidity(outside.humidity, outside.temperature, temperature));
  const humidity = settle(
    warmHumidity(air.humidity, air.temperature, temperature),
    (exchange * incoming + transpiration + mist) / drying,
    drying, seconds,
  );
  return {
    temperature,
    humidity: Math.min(100, Math.max(0, humidity)),
    co2: Math.min(AIR.co2Max, Math.max(AIR.co2Min, stepCo2(air.co2, { outside, exchange, co2Flow, gas, seconds }))),
  };
};
