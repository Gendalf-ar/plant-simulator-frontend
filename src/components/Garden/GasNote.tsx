import { useGameStore } from '../../store/gameStore';
import { getNow } from '../../utils/clock';
import { CO2_WITHOUT_SENSOR } from '../../utils/growthCalculator';
import { getDaylight, getLightHours, isLightCurrentlyOn } from '../../utils/lighting';
import { readSensor, SENSOR_RANGE } from '../../utils/sensors';

/** Что сейчас делает баллон и хватит ли его против вентиляции */
export const GasNote = ({ target }: { target: number | null }) => {
  const climate = useGameStore((s) => s.climate);
  const gear = useGameStore((s) => s.selectedEquipment);
  const { sensorCo2Id, climateControllerId, co2Mode, co2Remaining } = gear;
  if (co2Mode === 'off' || !co2Remaining) return null;
  const isManual = co2Mode === 'on';
  // То же условие, по которому автоматика открывает клапан
  const isDark = !isLightCurrentlyOn(gear) && (getLightHours(gear) !== null || !getDaylight(new Date(getNow()).getHours()));
  const isNight = isDark && !isManual;
  const aim = sensorCo2Id && climateControllerId && target !== null ? target : CO2_WITHOUT_SENSOR;
  const level = sensorCo2Id ? ` Сейчас ${Math.round(readSensor(climate.co2, sensorCo2Id, SENSOR_RANGE.co2))} ppm${isManual ? '' : `, цель${isNight ? ' на день' : ''} ${aim}`}.` : '';
  const { gasCeiling } = climate;
  const isWeak = gasCeiling !== undefined && !isManual && !isNight && gasCeiling < aim - 5;

  const getNightText = () => {
    if (!gear.lightId) return 'Сейчас темно: ночью газ не нужен. Клапан откроется в 8:00.';
    if (gear.lightManualOverride === 'off') return 'Лампа выключена вручную, а в темноте газ не нужен. Клапан откроется, когда вы её включите.';
    return `Лампа выключена: ночью газ не нужен. Клапан откроется, когда она включится в ${gear.timerId ? gear.timerOnHour ?? 8 : 8}:00.`;
  };

  return (
    <p className={`mt-2 text-xs ${isWeak ? 'font-medium text-amber-700 dark:text-amber-300' : 'text-surface-600 dark:text-surface-300'}`} role="status">
      {isNight ? `${getNightText()}${level}`
        : gasCeiling === undefined ? `${climate.co2 >= aim - 1 ? 'Газа хватает, клапан закрыт.' : 'Клапан открывается.'}${level}`
        : isWeak ? `Вентиляция уносит газ: выше ${Math.floor(gasCeiling / 10) * 10} ppm он не поднимется. Нужна вытяжка слабее или цель ниже.${level}`
        : `Газ идёт.${level}`}
    </p>
  );
};
