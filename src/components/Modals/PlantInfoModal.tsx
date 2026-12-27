// src/components/Modals/PlantInfoModal.tsx

import { CropLine } from '../Plant/CropLine';
import { TrainingBlock } from '../Plant/TrainingBlock';
import { getTrainingLook } from '../../utils/training';
import { getNow } from '../../utils/clock';
import { SoilLine } from '../Soil/SoilLine';
import { HydroPanel } from '../Plant/HydroPanel';
import { findSystem } from '../../utils/hydro';
import { BloomLine } from '../Plant/BloomLine';
import { DiaryPanel } from '../Plant/DiaryPanel';
import { FloodLine } from '../Plant/FloodLine';
import { FeedPanel } from '../Plant/FeedPanel';
import { useState } from 'react';
import { motion } from 'framer-motion';
import type { PlantState } from '../../types/plant';
import { findStrain } from '../../config/seeds/registry';
import { Icon, Button } from '../UI';
import { usePlantStore } from '../../store/plantStore';
import { useGameStore } from '../../store/gameStore';
import { usePlantCare } from '../../hooks/usePlantCare';
import { useNotification } from '../../hooks/useNotification';
import { BreedingBlock } from '../Breeding/BreedingBlock';
import { BoosterList } from '../Plant/BoosterList';
import PlantDisplay from '../Plant/PlantDisplay';
import { getStageLabel } from '../../data/stageLabels';
import { DAY_DURATION_SECONDS } from '../../utils/constants';

interface PlantInfoModalProps {
  plants: PlantState[];
  initialIndex: number;
  onClose: () => void;
  onHarvest: (plantId: string) => void;
}

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleString();
};

export const PlantInfoModal = ({ plants, initialIndex, onClose, onHarvest }: PlantInfoModalProps) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const total = plants.length;
  const plant = plants[currentIndex];
  const { removePlant, cureDisease } = usePlantStore();
  const { water, feed } = usePlantCare();
  const { selectedEquipment, refillTank, inventory, useTreatment } = useGameStore();
  const { success, error } = useNotification(); // убрали info

  if (!plant) return null;

  const strain = findStrain(plant.strainId);
  const system = findSystem(plant.potId);
  const daysSincePlanted = Math.floor((getNow() - plant.plantedAt) / (DAY_DURATION_SECONDS * 1000));

  const tankCapacity = selectedEquipment.tankCapacity ?? 5;
  const tankWater = selectedEquipment.tankWater ?? 0;

  // Расчёт объёма воды на полив на основе горшка
  const potId = plant.potId;
  const potItem = potId ? inventory.find(i => i.id === potId) : null;
  const pot = potItem?.equipment as any;
  const baseVolume = 0.5;
  const volumeMultiplier = pot?.volumeMultiplier ?? 1;
  const waterVolume = baseVolume * volumeMultiplier;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : total - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < total - 1 ? prev + 1 : 0));
  };

  const handleRemove = () => {
    if (window.confirm(`Удалить растение ${strain?.name || '?'}?`)) {
      removePlant(plant.plantId);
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

  const handleWater = () => {
    water(plant);
  };

  // ----- СБОР УРОЖАЯ -----
  const canHarvest = plant.stage === 'fruiting' && plant.health > 0 && plant.progress >= 100;

  const handleHarvest = () => {
    if (!canHarvest) return;
    onHarvest(plant.plantId);
  };
  // ----- КОНЕЦ СБОРА -----

  // ----- ЛЕЧЕНИЕ БОЛЕЗНЕЙ -----
  const diseaseTreatmentMap: Record<string, { treatmentType: 'fungicide' | 'insecticide'; label: string }> = {
    phytophthora: { treatmentType: 'fungicide', label: 'фунгицид' },
    aphids: { treatmentType: 'insecticide', label: 'инсектицид' },
  };

  const getAvailableTreatment = (disease: string) => {
    const map = diseaseTreatmentMap[disease];
    if (!map) return null;
    return inventory.find(item =>
      item.type === 'treatment' &&
      item.quantity > 0 &&
      item.equipment &&
      'type' in item.equipment &&
      (item.equipment as any).type === map.treatmentType
    );
  };

  const handleTreatDisease = (disease: string) => {
    const treatmentItem = getAvailableTreatment(disease);
    if (!treatmentItem) {
      error(`Нет ${diseaseTreatmentMap[disease]?.label} для лечения`);
      return;
    }

    const successTreat = useTreatment(treatmentItem.id);
    if (!successTreat) {
      error('Не удалось использовать лечение');
      return;
    }

    cureDisease(plant.plantId, disease);
    success(disease === 'aphids' ? 'Тля уничтожена' : 'Фитофтора вылечена');
  };
  // ----- КОНЕЦ ЛЕЧЕНИЯ -----

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/60 backdrop-blur-sm p-4">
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
          <button onClick={onClose} aria-label="Закрыть" className="shrink-0 w-9 h-9 rounded-full bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-200 text-base font-bold">
            ✕
          </button>
        </div>

        <div className="flex justify-center mb-4">
          <PlantDisplay
            stage={plant.stage}
            progress={plant.progress}
            variety={plant.variety}
            strainId={plant.strainId}
            diseases={plant.diseases}
            health={plant.health}
            waterLevel={plant.waterLevel}
            flood={plant.flood}
            {...getTrainingLook(plant)}
            potId={plant.potId}
            substrateId={plant.substrateId}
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
          <FloodLine plant={plant} />
          {system && <HydroPanel plant={plant} system={system} />}
          <FeedPanel plant={plant} isHydro={!!system} />
          <DiaryPanel key={`diary-${plant.plantId}`} plant={plant} />
          <TrainingBlock key={`training-${plant.plantId}`} plant={plant} />
          <CropLine plant={plant} />
          <BloomLine plant={plant} />
          {!system && <SoilLine plant={plant} />}

          {/* Информация о растении */}
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-500 dark:text-gray-400">Сорт:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{strain?.name || '-'}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Стадия:</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{getStageLabel(plant.stage, plant.variety)}</span>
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
              <span className="text-gray-500 dark:text-gray-400">{system ? 'Раствор у корней:' : 'Влажность почвы:'}</span>
              <span className="font-medium ml-1 text-gray-800 dark:text-gray-200">{Math.round(plant.waterLevel)}%</span>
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
            {plant.quality !== null && (
              <div className="col-span-2">
                <span className="text-gray-500 dark:text-gray-400">Качество урожая:</span>
                <span className="font-medium ml-1 text-yellow-600">{Math.round(plant.quality)}%</span>
              </div>
            )}
          </div>

          {/* 🔥 БЛОК ЛЕЧЕНИЯ БОЛЕЗНЕЙ */}
          {plant.diseases.length > 0 && (
            <div className="border-t border-gray-200 dark:border-surface-700 pt-3 mt-2">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Болезни:</p>
              <div className="space-y-2">
                {plant.diseases.map((disease) => {
                  const treatment = getAvailableTreatment(disease);
                  const displayName = disease === 'phytophthora' ? 'Фитофтора' : disease === 'aphids' ? 'Тля' : disease;
                  return (
                    <div key={disease} className="flex items-center justify-between bg-red-50 dark:bg-red-900/20 p-2 rounded-lg">
                      <span className="text-sm text-red-700 dark:text-red-300 capitalize">{displayName}</span>
                      <Button
                        size="sm"
                        variant={treatment ? 'primary' : 'outline'}
                        disabled={!treatment}
                        onClick={() => handleTreatDisease(disease)}
                      >
                        {treatment ? `Лечить (${treatment.name})` : 'Нет лечения'}
                      </Button>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Для лечения фитофторы нужен фунгицид, для тли – инсектицид.
              </p>
            </div>
          )}

          {/* 🔥 БЛОК СБОРА УРОЖАЯ */}
          {canHarvest && (
            <div className="border-t border-gray-200 dark:border-surface-700 pt-3 mt-2">
              <Button
                variant="success"
                className="w-full"
                onClick={handleHarvest}
              >
                <Icon name="action.harvest" size="sm" className="mr-1" /> Собрать урожай
              </Button>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-center">
                Растение готово к сбору! Вы получите монеты и опыт.
              </p>
            </div>
          )}

          <BoosterList plant={plant} />
          <BreedingBlock key={plant.plantId} plant={plant} />

          {/* Блок полива и бака */}
          <div className="border-t border-gray-200 dark:border-surface-700 pt-4 mt-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Бак с водой:</span>
              <span className="font-medium text-gray-800 dark:text-gray-200">
                {tankWater.toFixed(1)} / {tankCapacity} л
              </span>
            </div>
            <div className="meter w-full h-2 mt-1">
              <div
                className="bg-blue-500 transition-all"
                style={{ width: `${Math.min(100, (tankWater / tankCapacity) * 100)}%` }}
              />
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {system ? 'Система сама берёт раствор из бака.' : `Горшок: ${pot?.name || 'не экипирован'} (расход на полив: ${waterVolume.toFixed(1)} л)`}
            </div>
            <div className="flex gap-2 mt-3">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={handleWater}
                disabled={tankWater < waterVolume || plant.health <= 0}
              >
                <Icon name="action.water" size="sm" /> Полить ({waterVolume.toFixed(1)}л)
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  refillTank();
                  success('Бак наполнен');
                }}
                disabled={tankWater >= tankCapacity}
              >
                <Icon name="action.water" size="sm" /> Наполнить
              </Button>
            </div>
            <Button variant="primary" size="sm" className="w-full mt-2 gap-1" onClick={() => feed(plant)} disabled={plant.health <= 0}>
              <Icon name="action.fertilize" size="sm" /> Удобрить
            </Button>
            {tankWater < waterVolume && (
              <p className="text-xs text-red-500 mt-1">Недостаточно воды в баке</p>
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