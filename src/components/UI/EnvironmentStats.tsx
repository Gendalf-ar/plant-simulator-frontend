// src/components/UI/EnvironmentStats.tsx

import { Card } from './Card';
import { useRef, useEffect } from 'react';
import { Icon } from './Icon';
import { useGameStore } from '../../store/gameStore';

interface EnvironmentStatsProps {
  temperature?: number;
  humidity?: number;
  co2?: number;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
  photoperiod?: number;
  substrateMoisture?: number;
  exhaustSpeed?: number;
}

type ParamKey = 
  | 'temperature'
  | 'humidity'
  | 'co2'
  | 'nitrogen'
  | 'phosphorus'
  | 'potassium'
  | 'photoperiod'
  | 'substrateMoisture'
  | 'exhaustSpeed'
  | 'season'
  | 'day';

const PARAM_CONFIG: Record<ParamKey, { label: string; icon: string; unit: string; thresholds?: { min: number; max: number } }> = {
  temperature: {
    label: 'Температура',
    icon: 'status.health',
    unit: '°C',
    thresholds: { min: 18, max: 30 },
  },
  humidity: {
    label: 'Влажность воздуха',
    icon: 'status.water',
    unit: '%',
    thresholds: { min: 40, max: 80 },
  },
  co2: {
    label: 'CO₂',
    icon: 'equipment.co2',
    unit: 'ppm',
    thresholds: { min: 300, max: 1500 },
  },
  nitrogen: {
    label: 'N (Азот)',
    icon: 'status.nutrition',
    unit: '',
    thresholds: { min: 20, max: 80 },
  },
  phosphorus: {
    label: 'P (Фосфор)',
    icon: 'status.nutrition',
    unit: '',
    thresholds: { min: 20, max: 80 },
  },
  potassium: {
    label: 'K (Калий)',
    icon: 'status.nutrition',
    unit: '',
    thresholds: { min: 20, max: 80 },
  },
  photoperiod: {
    label: 'Фотопериод',
    icon: 'equipment.timer',
    unit: 'ч',
    thresholds: { min: 0, max: 24 },
  },
  substrateMoisture: {
    label: 'Влажность субстрата',
    icon: 'status.water',
    unit: '%',
    thresholds: { min: 40, max: 80 },
  },
  exhaustSpeed: {
    label: 'Вытяжка',
    icon: 'equipment.ventilation',
    unit: '%',
    thresholds: { min: 0, max: 100 },
  },
  // Добавляем сезон и день (без единиц измерения, без порогов)
  season: {
    label: 'Сезон',
    icon: 'status.health', // можно заменить на другую иконку
    unit: '',
  },
  day: {
    label: 'День',
    icon: 'status.calendar',
    unit: '',
  },
};

export const EnvironmentStats = (props: EnvironmentStatsProps) => {
  const prevValues = useRef<Partial<Record<ParamKey, number>>>({});
  const { season, day } = useGameStore();

  useEffect(() => {
    const current = props as Record<string, number | undefined>;
    const prev = prevValues.current;
    Object.keys(current).forEach((key) => {
      const val = current[key];
      if (val !== undefined) {
        prev[key as ParamKey] = val;
      }
    });
  }, [props]);

  const formatValue = (key: ParamKey, val: number | undefined): string => {
    if (val === undefined) return '—';
    if (key === 'season') return val as unknown as string; // сезон – строка
    if (key === 'day') return val.toString();
    if (key === 'temperature' || key === 'humidity' || key === 'co2' || key === 'substrateMoisture') {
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

  const renderTrend = (key: ParamKey, currentValue: number | undefined) => {
    if (key === 'season' || key === 'day') return null; // для сезона и дня тренд не показываем
    if (currentValue === undefined) return null;
    const prev = prevValues.current[key];
    if (prev === undefined) return <span className="text-gray-400 ml-1">•</span>;
    const diff = currentValue - prev;
    if (Math.abs(diff) < 0.001) return <span className="text-gray-400 ml-1">•</span>;
    if (diff > 0) {
      return <span className="text-green-500 ml-1">↑</span>;
    } else {
      return <span className="text-red-500 ml-1">↓</span>;
    }
  };

  const getValueColor = (key: ParamKey, val: number | undefined): string => {
    if (key === 'season' || key === 'day') return 'text-surface-700 dark:text-surface-300';
    if (val === undefined) return 'text-gray-400';
    const thresholds = PARAM_CONFIG[key]?.thresholds;
    if (!thresholds) return 'text-gray-800';
    const { min, max } = thresholds;
    if (val < min || val > max) return 'text-red-600';
    if (val < min + 5 || val > max - 5) return 'text-yellow-600';
    return 'text-green-700';
  };

  const params: { key: ParamKey; value: any }[] = [
    { key: 'temperature', value: props.temperature },
    { key: 'humidity', value: props.humidity },
    { key: 'co2', value: props.co2 },
    { key: 'nitrogen', value: props.nitrogen },
    { key: 'phosphorus', value: props.phosphorus },
    { key: 'potassium', value: props.potassium },
    { key: 'photoperiod', value: props.photoperiod },
    { key: 'substrateMoisture', value: props.substrateMoisture },
    { key: 'exhaustSpeed', value: props.exhaustSpeed },
    // Добавляем сезон и день
    { key: 'season', value: season },
    { key: 'day', value: day },
  ];

  const visibleParams = params.filter(p => p.value !== undefined && p.value !== null);

  if (visibleParams.length === 0) {
    return (
      <Card className="mt-4">
        <p className="text-sm text-gray-500 text-center py-4">Нет данных. Установите датчики.</p>
      </Card>
    );
  }

  return (
    <Card className="mt-4 p-4">
      <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-3 flex items-center gap-2">
        <Icon name="status.health" size="sm" /> Параметры среды
      </h3>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {visibleParams.map((p) => {
          const config = PARAM_CONFIG[p.key];
          const valueStr = formatValue(p.key, p.value);
          const trend = renderTrend(p.key, p.value);
          const color = getValueColor(p.key, p.value);

          return (
            <div
              key={p.key}
              className="flex items-center justify-between py-1 border-b border-gray-50 dark:border-gray-700 last:border-b-0"
            >
              <div className="flex items-center gap-1 min-w-0 flex-shrink-0">
                <Icon name={config.icon as any} size="sm" className="text-gray-500 dark:text-gray-400" />
                <span className="text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">{config.label}</span>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                <span className={`text-sm font-medium ${color}`}>
                  {valueStr}
                  {config.unit && ` ${config.unit}`}
                </span>
                <span className="w-4 text-center text-xs font-bold">{trend}</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};