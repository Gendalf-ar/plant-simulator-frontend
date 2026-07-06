// src/components/UI/EnvironmentStats.tsx

import { Card } from './Card';
import { useRef, useEffect } from 'react';
import { Icon } from './Icon';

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
  season?: string;
  seasonTemperature?: number; // ✅ добавлено
  externalTemperature?: number;
  onParamClick?: (key: ParamKey, label: string, unit: string, color: string) => void;
}

const PARAM_CONFIG: Record<ParamKey, { label: string; icon: string; unit: string; color: string; thresholds: { min: number; max: number } }> = {
  temperature: {
    label: 'Температура',
    icon: 'status.health',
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
    label: 'N (Азот)',
    icon: 'status.nutrition',
    unit: '',
    color: '#22c55e',
    thresholds: { min: 20, max: 80 },
  },
  phosphorus: {
    label: 'P (Фосфор)',
    icon: 'status.nutrition',
    unit: '',
    color: '#eab308',
    thresholds: { min: 20, max: 80 },
  },
  potassium: {
    label: 'K (Калий)',
    icon: 'status.nutrition',
    unit: '',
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
    icon: 'equipment.ventilation',
    unit: '%',
    color: '#64748b',
    thresholds: { min: 0, max: 100 },
  },
  externalTemp: {
    label: 'Температура снаружи',
    icon: 'status.health',
    unit: '°C',
    color: '#f43f5e',
    thresholds: { min: -10, max: 40 },
  },
};

const seasonIcons: Record<string, string> = {
  spring: '🌱',
  summer: '☀️',
  autumn: '🍂',
  winter: '❄️',
};

export const EnvironmentStats = (props: EnvironmentStatsProps) => {
  const prevValues = useRef<Partial<Record<ParamKey, number>>>({});

  useEffect(() => {
    const prev = prevValues.current;
    if (props.temperature !== undefined) prev.temperature = props.temperature;
    if (props.humidity !== undefined) prev.humidity = props.humidity;
    if (props.co2 !== undefined) prev.co2 = props.co2;
    if (props.nitrogen !== undefined) prev.nitrogen = props.nitrogen;
    if (props.phosphorus !== undefined) prev.phosphorus = props.phosphorus;
    if (props.potassium !== undefined) prev.potassium = props.potassium;
    if (props.photoperiod !== undefined) prev.photoperiod = props.photoperiod;
    if (props.substrateMoisture !== undefined) prev.substrateMoisture = props.substrateMoisture;
    if (props.exhaustSpeed !== undefined) prev.exhaustSpeed = props.exhaustSpeed;
    if (props.externalTemperature !== undefined) prev.externalTemp = props.externalTemperature;
  }, [props]);

  const formatValue = (key: ParamKey, val: number | undefined): string => {
    if (val === undefined) return '—';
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

  const renderTrend = (key: ParamKey, currentValue: number | undefined) => {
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
    if (val === undefined) return 'text-gray-400';
    const thresholds = PARAM_CONFIG[key].thresholds;
    if (!thresholds) return 'text-gray-800';
    const { min, max } = thresholds;
    if (val < min || val > max) return 'text-red-600';
    if (val < min + 5 || val > max - 5) return 'text-yellow-600';
    return 'text-green-700';
  };

  const params: { key: ParamKey; value: number | undefined }[] = [
    { key: 'temperature', value: props.temperature },
    { key: 'humidity', value: props.humidity },
    { key: 'co2', value: props.co2 },
    { key: 'nitrogen', value: props.nitrogen },
    { key: 'phosphorus', value: props.phosphorus },
    { key: 'potassium', value: props.potassium },
    { key: 'photoperiod', value: props.photoperiod },
    { key: 'substrateMoisture', value: props.substrateMoisture },
    { key: 'exhaustSpeed', value: props.exhaustSpeed },
    { key: 'externalTemp', value: props.externalTemperature },
  ];

  const visibleParams = params.filter(p => p.value !== undefined && p.value !== null);

  if (visibleParams.length === 0) {
    return (
      <Card className="mt-4">
        <p className="text-sm text-gray-500 text-center py-4">Нет данных. Установите датчики.</p>
      </Card>
    );
  }

  const handleParamClick = (key: ParamKey) => {
    if (props.onParamClick) {
      const config = PARAM_CONFIG[key];
      props.onParamClick(key, config.label, config.unit, config.color);
    }
  };

  return (
    <Card className="mt-4 p-4">
      <h3 className="text-sm font-semibold text-gray-600 mb-3 flex items-center gap-2">
        <Icon name="status.health" size="sm" /> Параметры среды
      </h3>

      {/* Сезон + температура сезона */}
      {props.season && (
        <div className="flex items-center justify-between text-sm border-b border-gray-100 pb-2 mb-2">
          <span className="text-gray-600 flex items-center gap-1">
            <span>{seasonIcons[props.season] || '🌍'}</span> Сезон
          </span>
          <span className="font-medium text-gray-800 capitalize">
            {props.season} {props.seasonTemperature !== undefined ? `(${props.seasonTemperature.toFixed(1)}°C)` : ''}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {visibleParams.map((p) => {
          const config = PARAM_CONFIG[p.key];
          const valueStr = formatValue(p.key, p.value);
          const trend = renderTrend(p.key, p.value);
          const color = getValueColor(p.key, p.value);

          return (
            <div
              key={p.key}
              className="flex items-center justify-between py-1 border-b border-gray-50 last:border-b-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-surface-700 transition rounded px-1"
              onClick={() => handleParamClick(p.key)}
            >
              <div className="flex items-center gap-1 min-w-0 flex-shrink-0">
                <Icon name={config.icon as any} size="sm" className="text-gray-500" />
                <span className="text-xs text-gray-600 whitespace-nowrap">{config.label}</span>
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