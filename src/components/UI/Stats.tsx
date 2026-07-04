// src/components/UI/Stats.tsx

import { usePlantStore } from '../../store/plantStore';
import { calculateQuality } from '../../utils/qualityCalculator';
import { useMemo } from 'react';
import { Icon } from './Icon';

interface StatsProps {
  health: number;
  waterLevel: number;
  nutrition: number;
}

export const Stats = ({ health, waterLevel, nutrition }: StatsProps) => {
  const { plants } = usePlantStore();
  const plant = plants.length > 0 ? plants[0] : null;

  const potentialQuality = useMemo(() => {
    if (!plant) return null;
    return calculateQuality(plant);
  }, [plant]);

  const items = [
    { label: 'Здоровье', value: health, color: 'bg-green-500', icon: 'status.health' },
    { label: 'Влага', value: waterLevel, color: 'bg-blue-500', icon: 'status.water' },
    { label: 'Питание', value: nutrition, color: 'bg-yellow-500', icon: 'status.nutrition' },
  ];

  return (
    <div className="grid grid-cols-3 gap-2 mt-4">
      {items.map((item) => (
        <div key={item.label} className="bg-white rounded-xl shadow-sm p-3 text-center">
          <div className="text-sm text-gray-500 flex items-center justify-center gap-1">
            <Icon name={item.icon as any} size="sm" /> {item.label}
          </div>
          <div className="text-lg font-bold text-gray-800">{Math.round(item.value)}%</div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
            <div
              className={`h-2 rounded-full transition-all duration-500 ${item.color}`}
              style={{ width: `${Math.min(100, Math.max(0, item.value))}%` }}
            />
          </div>
        </div>
      ))}

      {potentialQuality !== null && (
        <div className="col-span-3 mt-2 bg-white rounded-xl shadow-sm p-3 text-center">
          <div className="text-sm text-gray-500 flex items-center justify-center gap-1">
            <Icon name="status.quality" size="sm" /> Потенциальное качество урожая
          </div>
          <div className="text-xl font-bold text-yellow-600">{potentialQuality}%</div>
          <div className="w-full bg-gray-200 rounded-full h-3 mt-1">
            <div
              className="h-3 rounded-full bg-yellow-400 transition-all duration-500"
              style={{ width: `${potentialQuality}%` }}
            />
          </div>
          <div className="text-xs text-gray-400 mt-1">
            {potentialQuality >= 80 ? (
              <>
                <Icon name="status.quality" size="sm" /> Отлично!
              </>
            ) : potentialQuality >= 50 ? (
              '👍 Хорошо'
            ) : (
              <>
                <Icon name="plant.seed" size="sm" /> Требуется улучшение условий
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};