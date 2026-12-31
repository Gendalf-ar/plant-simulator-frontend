// src/components/Modals/GraphModal.tsx

import { getNow } from '../../utils/clock';
import { useState, useMemo } from 'react';
import { m as motion } from 'framer-motion';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useGameStore } from '../../store/gameStore';
import { useHistoryStore, type HistoryRecord } from '../../store/historyStore';
import { Button } from '../UI';
import type { ParamKey } from '../UI/EnvironmentStats';

type HistoryParamKey = Exclude<keyof HistoryRecord, 'timestamp'>;

interface GraphModalProps {
  paramKey: ParamKey;
  label: string;
  unit: string;
  color: string;
  onClose: () => void;
}

type TimeRange = 'day' | 'week' | 'month' | 'year';

const paramKeyMap: Record<ParamKey, HistoryParamKey> = {
  temperature: 'temperature',
  humidity: 'humidity',
  co2: 'co2',
  nitrogen: 'nitrogen',
  phosphorus: 'phosphorus',
  potassium: 'potassium',
  externalTemp: 'externalTemperature',
  photoperiod: 'photoperiod',
  substrateMoisture: 'substrateMoisture',
  exhaustSpeed: 'exhaustSpeed',
};

export const GraphModal = ({ paramKey, label, unit, color, onClose }: GraphModalProps) => {
  const { records } = useHistoryStore();
  const garden = useGameStore((s) => s.gardenNow);
  const [range, setRange] = useState<TimeRange>('week');

  const historyKey = paramKeyMap[paramKey];

  const filteredData = useMemo(() => {
    const now = getNow();
    let ms = 0;
    switch (range) {
      case 'day': ms = 24 * 3600 * 1000; break;
      case 'week': ms = 7 * 24 * 3600 * 1000; break;
      case 'month': ms = 30 * 24 * 3600 * 1000; break;
      case 'year': ms = 365 * 24 * 3600 * 1000; break;
    }
    const cutoff = now - ms;
    const filtered = records
      .filter(r => r.timestamp >= cutoff && (r.garden ?? 1) === garden)
      .map(r => ({
        time: new Date(r.timestamp).toLocaleString(),
        value: r[historyKey],
        fullTime: r.timestamp,
      }));
    // Отладка (можно убрать после проверки)
    console.log(`[GraphModal] Диапазон: ${range}, точек: ${filtered.length}`);
    return filtered;
  }, [records, range, historyKey, garden]);

  return (
    <div className="fixed inset-0 z-50 bg-surface-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white dark:bg-surface-800 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl p-6"
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-surface-800 dark:text-surface-100">
            {label} {unit && `(${unit})`}
          </h2>
          <button onClick={onClose} aria-label="Закрыть" className="shrink-0 w-9 h-9 rounded-full bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-200 text-base font-bold">
            ✕
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          {(['day', 'week', 'month', 'year'] as TimeRange[]).map((r) => (
            <Button
              key={r}
              size="sm"
              variant={range === r ? 'primary' : 'outline'}
              onClick={() => {
                console.log(`[GraphModal] Выбран диапазон: ${r}`);
                setRange(r);
              }}
            >
              {r === 'day' ? 'Сутки' : r === 'week' ? 'Неделя' : r === 'month' ? 'Месяц' : 'Год'}
            </Button>
          ))}
        </div>

        {filteredData.length === 0 ? (
          <div className="w-full h-72 flex items-center justify-center text-surface-500">
            Нет данных за выбранный период
          </div>
        ) : (
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart key={range} data={filteredData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 10 }}
                  interval="preserveStartEnd"
                  tickFormatter={(tick) => tick}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 10 }}
                  label={{ value: unit, angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  labelFormatter={(label) => `Время: ${label}`}
                  formatter={(value: any) => [`${value} ${unit}`, label]}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 6 }}
                  name={label}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-4 text-xs text-surface-400 text-center">
          Всего точек: {filteredData.length}
        </div>
      </motion.div>
    </div>
  );
};