import { useGameStore } from '../../store/gameStore';
import { CO2_WITHOUT_SENSOR } from '../../utils/growthCalculator';
import { readSensor, SENSOR_RANGE } from '../../utils/sensors';

/** Что сейчас делает баллон и хватит ли его против вентиляции */
export const GasNote = ({ target }: { target: number | null }) => {
  const climate = useGameStore((s) => s.climate);
  const { sensorCo2Id, climateControllerId, co2Mode, co2Remaining } = useGameStore((s) => s.selectedEquipment);
  if (co2Mode === 'off' || !co2Remaining) return null;
  const isManual = co2Mode === 'on';
  const aim = sensorCo2Id && climateControllerId && target !== null ? target : CO2_WITHOUT_SENSOR;
  const level = sensorCo2Id ? ` Сейчас ${Math.round(readSensor(climate.co2, sensorCo2Id, SENSOR_RANGE.co2))} ppm${isManual ? '' : `, цель ${aim}`}.` : '';
  const { gasCeiling } = climate;
  const isWeak = gasCeiling !== undefined && !isManual && gasCeiling < aim - 5;

  return (
    <p className={`mt-2 text-xs ${isWeak ? 'font-medium text-amber-700 dark:text-amber-300' : 'text-surface-600 dark:text-surface-300'}`} role="status">
      {gasCeiling === undefined ? `Клапан закрыт: газа хватает или растения в темноте.${level}`
        : isWeak ? `Вентиляция уносит газ: выше ${Math.floor(gasCeiling / 10) * 10} ppm он не поднимется. Нужна вытяжка слабее или цель ниже.${level}`
        : `Газ идёт.${level}`}
    </p>
  );
};
