// src/components/Modals/PlantInfoModal.tsx

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { PlantState } from '../../types/plant';
import { SEED_STRAINS } from '../../data/seedData';
import { Icon, Button } from '../UI';
import { usePlantStore } from '../../store/plantStore';
import PlantDisplay from '../Plant/PlantDisplay';

interface PlantInfoModalProps {
  plants: PlantState[];
  initialIndex: number;
  onClose: () => void;
}

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleString();
};

export const PlantInfoModal = ({ plants, initialIndex, onClose }: PlantInfoModalProps) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const total = plants.length;
  const plant = plants[currentIndex];
  if (!plant) return null;

  const strain = SEED_STRAINS.find(s => s.id === plant.strainId);
  const daysSincePlanted = Math.floor((Date.now() - plant.plantedAt) / (24 * 3600 * 1000));

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : total - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < total - 1 ? prev + 1 : 0));
  };

  const handleRemove = () => {
    if (window.confirm(`Удалить растение ${strain?.name || '?'}?`)) {
      usePlantStore.getState().removePlant(plant.plantId);
      if (total === 1) {
        onClose();
      } else {
        if (currentIndex >= total - 1) {
          setCurrentIndex(0);
        } else {
          setCurrentIndex(currentIndex);
        }
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.8, y: 20 }}
        transition={{
          type: 'spring',
          stiffness: 300,
          damping: 25,
          duration: 0.4,
        }}
        className="bg-white dark:bg-surface-800 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl"
      >
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
            <Icon name="plant.seed" size="lg" className="mr-2" />
            {strain?.name || 'Растение'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100 text-2xl">
            ✕
          </button>
        </div>

        <div className="flex justify-center mb-4">
          <PlantDisplay
            stage={plant.stage}
            progress={plant.progress}
            variety={plant.variety}
            diseases={plant.diseases}
            health={plant.health}
            className="w-40 h-40"
            interactive={true}
          />
        </div>

        {total > 1 && (
          <div className="flex items-center justify-between w-full mb-4 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrev}
              className="flex-1"
            >
              <Icon name="common.back" size="sm" /> Назад
            </Button>
            <span className="text-sm text-surface-500 dark:text-surface-400">
              {currentIndex + 1} / {total}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNext}
              className="flex-1"
            >
              Вперёд <Icon name="common.back" size="sm" className="rotate-180" />
            </Button>
          </div>
        )}

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-500 dark:text-gray-400">Сорт:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{strain?.name || '-'}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Стадия:</span>
              <span className="font-medium ml-1 capitalize text-gray-800 dark:text-gray-200">{plant.stage}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Прогресс:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{Math.round(plant.progress)}%</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Здоровье:</span>
              <span className={`font-medium ml-1 ${plant.health < 50 ? 'text-red-500' : 'text-green-600'}`}>
                {Math.round(plant.health)}%
              </span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Влажность почвы:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{Math.round(plant.waterLevel)}%</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Питание:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{Math.round(plant.nutrition)}%</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500 dark:text-gray-400">NPK:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">
                N: {Math.round(plant.nitrogen)} | P: {Math.round(plant.phosphorus)} | K: {Math.round(plant.potassium)}
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500 dark:text-gray-400">Температура:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{plant.temperature.toFixed(1)}°C</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500 dark:text-gray-400">Влажность воздуха:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{plant.humidity.toFixed(1)}%</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500 dark:text-gray-400">CO₂:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{Math.round(plant.co2)} ppm</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500 dark:text-gray-400">Фотопериод:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{plant.photoperiod} ч</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500 dark:text-gray-400">Дней:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{daysSincePlanted}</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500 dark:text-gray-400">Посажено:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{formatDate(plant.plantedAt)}</span>
            </div>
            {plant.diseases.length > 0 && (
              <div className="col-span-2">
                <span className="text-gray-500 dark:text-gray-400">Болезни:</span>
                <span className="font-medium ml-1 text-red-500">{plant.diseases.join(', ')}</span>
              </div>
            )}
            {plant.quality !== null && (
              <div className="col-span-2">
                <span className="text-gray-500 dark:text-gray-400">Качество урожая:</span>
                <span className="font-medium ml-1 text-yellow-600">{Math.round(plant.quality)}%</span>
              </div>
            )}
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
      </motion.div>
    </div>
  );
};