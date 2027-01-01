import { getEquipmentImage } from '../../data/imagePaths';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { getPpm } from '../../utils/nutrition';
import { readMeter, readSensor, SENSOR_RANGE } from '../../utils/sensors';

const format = (value: number, digits = 0) => value.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Все установленные датчики и приборы: что измеряют и что показывают сейчас */
export const SensorList = () => {
  const equipment = useGameStore((s) => s.selectedEquipment);
  const climate = useGameStore((s) => s.climate);
  const inventory = useGameStore((s) => s.inventory);
  const getSolution = useGameStore((s) => s.getSolution);
  const plant = usePlantStore((s) => s.plants.find((p) => p.health > 0));

  const hasWater = (equipment.tankWater ?? 0) > 0;
  const getPh = (id: string | null) => (hasWater && equipment.tankPH != null ? format(readMeter(equipment.tankPH, id), 1) : null);
  const getTds = (id: string | null) => (hasWater ? `${format(readMeter(getPpm(getSolution().npk), id))} ppm` : null);
  const { sensorTempId, sensorHumidityId, sensorCo2Id, sensorSubstrateId, phMeterId, autoPHMeterId, tdsMeterId, autoTDSMeterId } = equipment;
  const rows: { id: string | null; label: string; value: string | null; empty?: string }[] = [
    { id: sensorTempId, label: 'Температура', value: `${format(readSensor(climate.temperature ?? 0, sensorTempId, SENSOR_RANGE.temperature), 1)} °C` },
    { id: sensorHumidityId, label: 'Влажность воздуха', value: `${format(readSensor(climate.humidity ?? 0, sensorHumidityId, SENSOR_RANGE.humidity))}%` },
    { id: sensorCo2Id, label: 'CO₂', value: `${format(readSensor(climate.co2 ?? 0, sensorCo2Id, SENSOR_RANGE.co2))} ppm` },
    { id: sensorSubstrateId, label: 'Влажность субстрата', value: plant ? `${format(readSensor(plant.waterLevel, sensorSubstrateId, SENSOR_RANGE.substrate))}%` : null, empty: 'нет растений' },
    { id: phMeterId, label: 'pH раствора', value: getPh(phMeterId), empty: 'бак пуст' },
    { id: autoPHMeterId, label: 'pH для автодозатора', value: getPh(autoPHMeterId), empty: 'бак пуст' },
    { id: tdsMeterId, label: 'Питание раствора', value: getTds(tdsMeterId), empty: 'бак пуст' },
    { id: autoTDSMeterId, label: 'Питание для автодозатора', value: getTds(autoTDSMeterId), empty: 'бак пуст' },
  ];

  return (
    <ul className="space-y-2">
      {rows.map(({ id, label, value, empty }) => id && (
        <li key={label} className="flex items-center gap-3 rounded-xl bg-surface-50 p-2 dark:bg-surface-700/60">
          <span className="tile h-14 w-14 shrink-0"><img src={getEquipmentImage(id)} alt="" className="h-12 w-12 object-contain" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold leading-tight text-surface-800 dark:text-surface-100">{label}</span>
            <span className="mt-0.5 block text-xs leading-tight text-surface-500 dark:text-surface-300">{inventory.find((i) => i.id === id)?.name}</span>
          </span>
          <span className={`shrink-0 text-right tabular-nums ${value ? 'text-base font-bold text-surface-800 dark:text-surface-100' : 'text-xs text-surface-500 dark:text-surface-300'}`}>{value ?? empty}</span>
        </li>
      ))}
    </ul>
  );
};
