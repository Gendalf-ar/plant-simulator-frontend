import { EQUIPMENT_SHOP } from '../config/equipment';

/** Шаг датчика, который совсем не умеет измерять. Простой термометр ошибается на 0,3°, простой гигрометр – на 1% */
export const SENSOR_RANGE = { temperature: 2, humidity: 5, co2: 200, substrate: 20 };

/** Показание датчика: чем он точнее, тем мельче шаг. range – шаг датчика, который совсем не умеет измерять */
export const readSensor = (value: number, sensorId: string | null, range: number): number => {
  const accuracy = EQUIPMENT_SHOP.sensors.find((s) => s.id === sensorId)?.accuracy ?? 1;
  const step = (1 - accuracy) * range;
  return step > 0 ? Math.round(value / step) * step : value;
};

/** Показание прибора с погрешностью в тех же единицах */
export const readMeter = (value: number, meterId: string | null): number => {
  const { phMeters, tdsMeters, autoPHMeters, autoTDSMeters } = EQUIPMENT_SHOP;
  const step = [...phMeters, ...tdsMeters, ...autoPHMeters, ...autoTDSMeters].find((m) => m.id === meterId)?.accuracy;
  return step ? Math.round(value / step) * step : value;
};
