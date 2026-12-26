// src/components/Modals/PlantDetailModal.tsx

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { PlantState } from '../../types/plant';
import { SEED_STRAINS } from '../../data/seedData';
import { Icon, Button } from '../UI';
import PlantDisplay from '../Plant/PlantDisplay';

interface PlantDetailModalProps {
  plants: PlantState[];
  initialIndex: number;
  onClose: () => void;
}

export const PlantDetailModal = ({ plants, initialIndex, onClose }: PlantDetailModalProps) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const currentPlant = plants[currentIndex];
  const total = plants.length;

  const strain = currentPlant ? SEED_STRAINS.find(s => s.id === currentPlant.strainId) : null;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : total - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < total - 1 ? prev + 1 : 0));
  };

  if (!currentPlant) return null;

  const stageLabels: Record<string, string> = {
    seed: 'Семя',
    sprout: 'Росток',
    young: 'Молодое',
    mature: 'Взрослое',
    flowering: 'Цветение',
    fruiting: 'Плодоношение',
  };

  return (
    <div className="fixed inset-0 z-50 bg-surface-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white dark:bg-surface-800 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-hidden shadow-2xl"
      >
        {/* Заголовок с закрытием */}
        <div className="flex justify-between items-center p-4 border-b border-surface-200 dark:border-surface-700">
          <h2 className="text-lg font-bold text-surface-800 dark:text-surface-100">
            {strain?.name || 'Растение'}
          </h2>
          <button onClick={onClose} aria-label="Закрыть" className="shrink-0 w-9 h-9 rounded-full bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-200 text-base font-bold">
            ✕
          </button>
        </div>

        {/* Контент */}
        <div className="p-4 flex flex-col items-center">
          {/* Растение (увеличенное) */}
          <div className="w-64 h-64 relative">
            <PlantDisplay
              stage={currentPlant.stage}
              progress={currentPlant.progress}
              variety={currentPlant.variety}
              strainId={currentPlant.strainId}
              diseases={currentPlant.diseases}
              health={currentPlant.health}
              waterLevel={currentPlant.waterLevel}
              potId={currentPlant.potId}
              substrateId={currentPlant.substrateId}
              showLabels={false}
              className="w-full h-full"
            />
          </div>

          {/* Информация */}
          <div className="w-full mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-surface-500 dark:text-surface-400">Стадия</span>
              <span className="font-medium text-surface-800 dark:text-surface-100">
                {stageLabels[currentPlant.stage] || currentPlant.stage}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-500 dark:text-surface-400">Прогресс</span>
              <span className="font-medium text-surface-800 dark:text-surface-100">
                {Math.round(currentPlant.progress)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-500 dark:text-surface-400">Здоровье</span>
              <span className={`font-medium ${currentPlant.health < 50 ? 'text-red-500' : 'text-green-600'}`}>
                {Math.round(currentPlant.health)}%
              </span>
            </div>
            {currentPlant.diseases.length > 0 && (
              <div className="flex justify-between text-red-500">
                <span className="text-surface-500 dark:text-surface-400">Болезни</span>
                <span className="font-medium">{currentPlant.diseases.join(', ')}</span>
              </div>
            )}
          </div>

          {/* Навигация между растениями (если их несколько) */}
          {total > 1 && (
            <div className="flex items-center justify-between w-full mt-4 gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrev}
                className="flex-1"
              >
                <Icon name="common.back" size="sm" /> Назад
              </Button>
              <span className="text-xs text-surface-500 dark:text-surface-400">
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
        </div>
      </motion.div>
    </div>
  );
};