import { SIMULATION } from '../config/simulation';

export interface Air { temperature: number; humidity: number; co2: number }

const { air: AIR, baseBoxVolume } = SIMULATION;

/** Сколько пара помещается в воздухе при такой температуре. Тёплый воздух вмещает больше, поэтому при нагреве он становится суше */
const getSaturation = (temperature: number): number => Math.exp((17.62 * temperature) / (243.12 + temperature));

/** Относительная влажность того же воздуха после нагрева или охлаждения */
export const warmHumidity = (humidity: number, from: number, to: number): number =>
  (humidity * getSaturation(from)) / getSaturation(to);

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
  seconds: number;
}

/** Значение стремится к равновесию: быстро, пока разница велика, и всё медленнее потом */
const settle = (value: number, balance: number, rate: number, seconds: number): number =>
  balance + (value - balance) * Math.exp(-rate * seconds);

/** Воздух в боксе через несколько секунд. Вытяжка не «убавляет» влагу, тепло и CO₂, а меняет воздух на тот, что снаружи */
export const stepAir = (air: Air, { outside, exchange, wallLoss, heat, transpiration, mist, co2Flow, seconds }: AirChange): Air => {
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
    co2: Math.min(AIR.co2Max, Math.max(AIR.co2Min, settle(air.co2, outside.co2 + co2Flow / exchange, exchange, seconds))),
  };
};
