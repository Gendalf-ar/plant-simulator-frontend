import { getLightHours } from '../../utils/lighting';
import { getTankPlan } from '../../utils/nutrition';
import { isGreenhouse } from '../../utils/place';
import { Suspense, useState, useRef, useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { lazyPart } from '../../utils/lazyPage';
import { readSensor, SENSOR_RANGE } from '../../utils/sensors';
import { Icon } from './Icon';
import type { IconName } from './Icon';

// Графики тяжёлые, поэтому загружаются отдельно
const GraphModal = lazyPart(() => import('../Modals/GraphModal').then((m) => m.GraphModal));

export type ParamKey =
  | 'temperature'
  | 'humidity'
  | 'co2'
  | 'nitrogen'
  | 'phosphorus'
  | 'potassium'
  | 'photoperiod'
  | 'substrateMoisture'
  | 'exhaustSpeed'
  | 'externalTemp';

const PARAM_CONFIG: Record<ParamKey, { label: string; icon: IconName; unit: string; color: string; thresholds: { min: number; max: number } }> = {
  temperature: {
    label: 'Температура',
    icon: 'equipment.climate',
    unit: '°C',
    color: '#ef4444',
    thresholds: { min: 18, max: 30 },
  },
  humidity: {
    label: 'Влажность воздуха',
    icon: 'status.water',
    unit: '%',
    color: '#3b82f6',
    thresholds: { min: 40, max: 80 },
  },
  co2: {
    label: 'CO₂',
    icon: 'equipment.co2',
    unit: 'ppm',
    color: '#8b5cf6',
    thresholds: { min: 300, max: 1500 },
  },
  nitrogen: {
    label: 'Азот (N) в баке',
    icon: 'status.nutrition',
    unit: 'ppm',
    color: '#22c55e',
    thresholds: { min: 20, max: 80 },
  },
  phosphorus: {
    label: 'Фосфор (P) в баке',
    icon: 'status.nutrition',
    unit: 'ppm',
    color: '#eab308',
    thresholds: { min: 20, max: 80 },
  },
  potassium: {
    label: 'Калий (K) в баке',
    icon: 'status.nutrition',
    unit: 'ppm',
    color: '#f97316',
    thresholds: { min: 20, max: 80 },
  },
  photoperiod: {
    label: 'Фотопериод',
    icon: 'equipment.timer',
    unit: 'ч',
    color: '#6366f1',
    thresholds: { min: 0, max: 24 },
  },
  substrateMoisture: {
    label: 'Влажность субстрата',
    icon: 'status.water',
    unit: '%',
    color: '#0ea5e9',
    thresholds: { min: 40, max: 80 },
  },
  exhaustSpeed: {
    label: 'Вытяжка',
    icon: 'equipment.fan',
    unit: '%',
    color: '#64748b',
    thresholds: { min: 0, max: 100 },
  },
  externalTemp: {
    label: 'Температура вокруг бокса',
    icon: 'season.summer',
    unit: '°C',
    color: '#f43f5e',
    thresholds: { min: -10, max: 40 },
  },
};

const seasonNames: Record<string, string> = { spring: 'Весна', summer: 'Лето', autumn: 'Осень', winter: 'Зима' };

const seasonIcons: Record<string, IconName> = {
  spring: 'season.spring',
  summer: 'season.summer',
  autumn: 'season.autumn',
  winter: 'season.winter',
};

export const EnvironmentStats = () => {
  const [graphOpen, setGraphOpen] = useState(false);
  const [graphParam, setGraphParam] = useState<ParamKey>('temperature');
  const [graphLabel, setGraphLabel] = useState<string>('');
  const [graphUnit, setGraphUnit] = useState<string>('');
  const [graphColor, setGraphColor] = useState<string>('');

  const selectedEquipment = useGameStore((state) => state.selectedEquipment);
  const externalTemperature = useGameStore((state) => state.externalTemperature);
  const streetTemperature = useGameStore((state) => state.baseExternalTemperature);
  const season = useGameStore((state) => state.season);
  const inGreenhouse = isGreenhouse(selectedEquipment.boxId);
  const tankNPK = selectedEquipment.tankNPK;
  const climate = useGameStore((state) => state.climate); // 🔥 климат из gameStore

  const plants = usePlantStore((state) => state.plants);
  const plant = plants.length > 0 ? plants[0] : null;

  // Определяем наличие датчиков
  const hasTempSensor = !!selectedEquipment.sensorTempId;
  const hasHumiditySensor = !!selectedEquipment.sensorHumidityId;
  const hasCo2Sensor = !!selectedEquipment.sensorCo2Id;
  const hasSubstrateSensor = !!selectedEquipment.sensorSubstrateId;
  const hasTDSMeter = !!selectedEquipment.tdsMeterId || !!selectedEquipment.autoTDSMeterId;
  const hasVariableExhaust = !!selectedEquipment.variableExhaustId;

  // Данные для отображения
  const temp = readSensor(climate.temperature ?? 0, selectedEquipment.sensorTempId, SENSOR_RANGE.temperature);
  const humidity = readSensor(climate.humidity ?? 0, selectedEquipment.sensorHumidityId, SENSOR_RANGE.humidity);
  const co2 = readSensor(climate.co2 ?? 0, selectedEquipment.sensorCo2Id, SENSOR_RANGE.co2);
  const substrateMoisture = readSensor(plant?.waterLevel ?? 0, selectedEquipment.sensorSubstrateId, SENSOR_RANGE.substrate);
  // Таймер работает и в пустом саду
  const lightHours = getLightHours(selectedEquipment);
  const photoperiod = lightHours ?? plant?.photoperiod ?? 0;
  const exhaustPower = selectedEquipment.exhaustCurrentPower ?? 0;

  // Формируем список параметров для отображения
  const params: { key: ParamKey; value: number; label: string; icon: IconName; unit: string; color: string; thresholds: { min: number; max: number } }[] = [];

  // Температура в боксе – если есть датчик
  if (hasTempSensor) {
    params.push({
      key: 'temperature',
      value: temp,
      ...PARAM_CONFIG.temperature,
    });
  }

  // Влажность воздуха – если есть датчик
  if (hasHumiditySensor) {
    params.push({
      key: 'humidity',
      value: humidity,
      ...PARAM_CONFIG.humidity,
    });
  }

  // CO₂ – если есть датчик
  if (hasCo2Sensor) {
    params.push({
      key: 'co2',
      value: co2,
      ...PARAM_CONFIG.co2,
    });
  }

  // NPK – если есть TDS-метр или pH-метр (и есть растение)
  if (hasTDSMeter && tankNPK && plant) {
    params.push({
      key: 'nitrogen',
      value: tankNPK.n,
      ...PARAM_CONFIG.nitrogen,
    });
    params.push({
      key: 'phosphorus',
      value: tankNPK.p,
      ...PARAM_CONFIG.phosphorus,
    });
    params.push({
      key: 'potassium',
      value: tankNPK.k,
      ...PARAM_CONFIG.potassium,
    });
  }

  // Фотопериод – если есть таймер или ручной режим
  if ((selectedEquipment.timerId || selectedEquipment.lightManualOverride !== null) && (plant || lightHours !== null)) {
    params.push({
      key: 'photoperiod',
      value: photoperiod,
      ...PARAM_CONFIG.photoperiod,
    });
  }

  // Влажность субстрата – если есть датчик и есть растение
  if (hasSubstrateSensor && plant) {
    params.push({
      key: 'substrateMoisture',
      value: substrateMoisture,
      ...PARAM_CONFIG.substrateMoisture,
    });
  }

  // Вытяжка – если экипирована регулируемая вытяжка
  if (hasVariableExhaust) {
    params.push({
      key: 'exhaustSpeed',
      value: exhaustPower,
      ...PARAM_CONFIG.exhaustSpeed,
    });
  }

  const handleParamClick = (key: ParamKey) => {
    const config = PARAM_CONFIG[key];
    setGraphParam(key);
    setGraphLabel(config.label);
    setGraphUnit(config.unit);
    setGraphColor(config.color);
    setGraphOpen(true);
  };

  // Функции для тренда и цвета
  const prevValues = useRef<Partial<Record<ParamKey, number>>>({});

  useEffect(() => {
    const prev = prevValues.current;
    params.forEach(p => {
      prev[p.key] = p.value;
    });
  }, [params]);

  const formatValue = (key: ParamKey, val: number): string => {
    if (key === 'temperature' || key === 'humidity' || key === 'co2' || key === 'substrateMoisture' || key === 'externalTemp') {
      return val.toFixed(1);
    }
    if (key === 'nitrogen' || key === 'phosphorus' || key === 'potassium') {
      return Math.round(val).toString();
    }
    if (key === 'photoperiod' || key === 'exhaustSpeed') {
      return Math.round(val).toString();
    }
    return val.toFixed(1);
  };

  const renderTrend = (key: ParamKey, currentValue: number) => {
    const prev = prevValues.current[key];
    if (prev === undefined) return <span className="text-gray-400 ml-1">•</span>;
    const diff = currentValue - prev;
    if (Math.abs(diff) < 0.001) return <span className="text-gray-400 ml-1">•</span>;
    if (diff > 0) return <span className="text-green-500 ml-1">↑</span>;
    return <span className="text-red-500 ml-1">↓</span>;
  };

  // Раствор сравниваем с нормой растений, как и в окне бака
  const plan = getTankPlan(plants);
  const ELEMENT = { nitrogen: 'n', phosphorus: 'p', potassium: 'k' } as const;

  const getValueColor = (key: ParamKey, val: number): string => {
    if (key === 'nitrogen' || key === 'phosphorus' || key === 'potassium') {
      if (!plan) return 'text-surface-700 dark:text-surface-200';
      const share = val / plan[ELEMENT[key]];
      if (share > 2.2 || share < 0.35) return 'text-red-600 dark:text-red-400';
      return share > 1.5 || share < 0.7 ? 'text-yellow-600 dark:text-yellow-400' : 'text-green-700 dark:text-green-400';
    }
    const thresholds = PARAM_CONFIG[key]?.thresholds;
    if (!thresholds) return 'text-gray-800';
    const { min, max } = thresholds;
    if (val < min || val > max) return 'text-red-600 dark:text-red-400';
    if (val < min + 5 || val > max - 5) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-green-700 dark:text-green-400';
  };


  // Сезон и внешняя температура всегда видны
  const alwaysVisible = (
    <>
      <div className="flex justify-between items-center p-2 bg-white dark:bg-surface-800 rounded-lg border border-gray-200 dark:border-surface-700 shadow-sm hover:shadow-md transition">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300"><Icon name={seasonIcons[season] ?? 'season.spring'} size="sm" /> Сезон</span>
        <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
          {seasonNames[season]}
        </span>
      </div>
      <div
        className="flex justify-between items-center p-2 bg-white dark:bg-surface-800 rounded-lg border border-gray-200 dark:border-surface-700 shadow-sm hover:shadow-md transition cursor-pointer"
        onClick={() => handleParamClick('externalTemp')}
      >
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300"><Icon name="equipment.climate" size="sm" /> {inGreenhouse ? 'Температура на улице' : 'Температура в комнате'}</span>
        <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
          {(inGreenhouse ? streetTemperature : externalTemperature)?.toFixed(1) ?? '--'}°C
        </span>
      </div>
    </>
  );

  const graph = graphOpen && (
    <Suspense fallback={null}>
      <GraphModal
        paramKey={graphParam}
        label={graphLabel}
        unit={graphUnit}
        color={graphColor}
        onClose={() => setGraphOpen(false)}
      />
    </Suspense>
  );

  // Если нет ни одного параметра, показываем только сезон и внешнюю температуру
  if (params.length === 0) {
    return (
      <>
        <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card p-4 space-y-2">
          {alwaysVisible}
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
            Нет данных от датчиков. Установите датчики.
          </p>
        </div>
        {graph}
      </>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card p-4 space-y-2">
        {alwaysVisible}
        {params.map((p) => (
          <div
            key={p.key}
            className="flex justify-between items-center p-2 bg-white dark:bg-surface-800 rounded-lg border border-gray-200 dark:border-surface-700 shadow-sm hover:shadow-md transition cursor-pointer"
            onClick={() => handleParamClick(p.key)}
          >
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              <Icon name={p.icon} size="sm" /> {p.label}
            </span>
            <div className="flex items-center gap-1">
              <span className={`whitespace-nowrap text-sm font-medium ${getValueColor(p.key, p.value)}`}>
                {formatValue(p.key, p.value)}{p.unit && ` ${p.unit}`}
              </span>
              {renderTrend(p.key, p.value)}
            </div>
          </div>
        ))}
      </div>

      {/* Модалка графика */}
      {graph}
    </>
  );
};