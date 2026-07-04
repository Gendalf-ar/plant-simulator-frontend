// src/components/Modals/PlantInfoModal.tsx

import type { PlantState } from '../../types/plant';
import { SEED_STRAINS } from '../../data/seedData';
import { Icon, Button } from '../UI'; // убрали Card, так как не используется
import { usePlantStore } from '../../store/plantStore';

interface PlantInfoModalProps {
  plant: PlantState | null;
  onClose: () => void;
}

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleString();
};

export const PlantInfoModal = ({ plant, onClose }: PlantInfoModalProps) => {
  if (!plant) return null;

  const strain = SEED_STRAINS.find(s => s.id === plant.strainId);

  const handleRemove = () => {
    if (window.confirm(`Удалить растение ${strain?.name || '?'}?`)) {
      usePlantStore.getState().removePlant(plant.plantId);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-gray-800">
            <Icon name="plant.seed" size="lg" className="mr-2" />
            {strain?.name || 'Растение'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-500">Сорт:</span>
              <span className="font-medium ml-1">{strain?.name || '-'}</span>
            </div>
            <div>
              <span className="text-gray-500">Стадия:</span>
              <span className="font-medium ml-1 capitalize">{plant.stage}</span>
            </div>
            <div>
              <span className="text-gray-500">Прогресс:</span>
              <span className="font-medium ml-1">{Math.round(plant.progress)}%</span>
            </div>
            <div>
              <span className="text-gray-500">Здоровье:</span>
              <span className="font-medium ml-1">{Math.round(plant.health)}%</span>
            </div>
            <div>
              <span className="text-gray-500">Влажность почвы:</span>
              <span className="font-medium ml-1">{Math.round(plant.waterLevel)}%</span>
            </div>
            <div>
              <span className="text-gray-500">Питание:</span>
              <span className="font-medium ml-1">{Math.round(plant.nutrition)}%</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">NPK:</span>
              <span className="font-medium ml-1">
                N: {Math.round(plant.nitrogen)} | P: {Math.round(plant.phosphorus)} | K: {Math.round(plant.potassium)}
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">Температура:</span>
              <span className="font-medium ml-1">{plant.temperature.toFixed(1)}°C</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">Влажность воздуха:</span>
              <span className="font-medium ml-1">{plant.humidity.toFixed(1)}%</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">CO₂:</span>
              <span className="font-medium ml-1">{Math.round(plant.co2)} ppm</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">Фотопериод:</span>
              <span className="font-medium ml-1">{plant.photoperiod} ч</span>
            </div>
            {plant.diseases.length > 0 && (
              <div className="col-span-2">
                <span className="text-gray-500">Болезни:</span>
                <span className="font-medium ml-1 text-red-500">{plant.diseases.join(', ')}</span>
              </div>
            )}
            {plant.quality !== null && (
              <div className="col-span-2">
                <span className="text-gray-500">Качество урожая:</span>
                <span className="font-medium ml-1 text-yellow-600">{Math.round(plant.quality)}%</span>
              </div>
            )}
            <div className="col-span-2">
              <span className="text-gray-500">Посажено:</span>
              <span className="font-medium ml-1">{formatDate(plant.plantedAt)}</span>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <Button variant="danger" className="flex-1" onClick={handleRemove}>
              <Icon name="action.remove" size="sm" /> Удалить
            </Button>
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Закрыть
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};