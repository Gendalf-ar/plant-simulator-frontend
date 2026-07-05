// src/pages/Garden.tsx

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePlantStore } from '../store/plantStore';
import { usePlantGrowth } from '../hooks/usePlantGrowth';
import { useGameStore } from '../store/gameStore';
import {
  Button,
  Icon,
  EnvironmentStats,
  TabBar,
} from '../components/UI';
import { PlantCard } from '../components/Plant/PlantCard';
import { PlantInfoModal } from '../components/Modals/PlantInfoModal';
import { EquipmentListModal } from '../components/Modals/EquipmentListModal';
import { SeedSelectionModal } from '../components/Modals/SeedSelectionModal';
import { GraphModal } from '../components/Modals/GraphModal';
import { PlantRecommendations } from '../components/UI/PlantRecommendations'; // ✅ добавлено
import GardenScene from '../components/Garden/GardenScene';
import type { PlantState } from '../types/plant';
import type { ParamKey } from '../components/UI/EnvironmentStats';
import { useNotification } from '../hooks/useNotification';

export const Garden = () => {
  const { plants, plantSeed, selectedStrainId } = usePlantStore();
  const currentPlants = usePlantGrowth();
  const { day, selectedEquipment, season, externalTemperature } = useGameStore();
  const { error, success } = useNotification();

  const [selectedPlantIndex, setSelectedPlantIndex] = useState<number | null>(null);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [showSeedModal, setShowSeedModal] = useState(false);
  const [activePlantIndex, setActivePlantIndex] = useState(0);
  const [graphParam, setGraphParam] = useState<{ key: ParamKey; label: string; unit: string; color: string } | null>(null);

  const displayPlants = currentPlants.length > 0 ? currentPlants : plants;
  const firstPlant = displayPlants.length > 0 ? displayPlants[0] : null;
  const totalPlants = displayPlants.length;

  const tgUser = (window as any).Telegram?.WebApp?.initDataUnsafe?.user;
  const userInitial = tgUser?.first_name?.[0] || tgUser?.username?.[0] || '?';

  const hasPlants = displayPlants.length > 0;
  const remainingSlots = usePlantStore.getState().getRemainingSlots();
  const hasPot = !!selectedEquipment.potId;
  const hasSubstrate = !!selectedEquipment.substrateId;

  const getExhaustSpeed = (): number => {
    const varExhaustId = selectedEquipment.variableExhaustId;
    if (!varExhaustId) return 0;
    const vent = useGameStore.getState().inventory.find(
      (i) => i.id === varExhaustId && i.type === 'equipment'
    )?.equipment;
    if (!vent || !('minPower' in vent)) return 0;
    const exhaustMode = selectedEquipment.exhaustMode || 'auto';
    const manualSpeed = selectedEquipment.exhaustManualSpeed ?? 0;
    if (exhaustMode === 'off') return 0;
    if (exhaustMode === 'on') {
      const ratio = Math.max(0, Math.min(1, manualSpeed / 100));
      const power = vent.minPower + (vent.maxPower - vent.minPower) * ratio;
      return Math.round((power / vent.maxPower) * 100);
    }
    if (exhaustMode === 'auto') return 50;
    return 0;
  };
  const exhaustSpeed = getExhaustSpeed();

  const handlePlantSeed = () => {
    if (!hasPot) { error('🪴 Экипируйте горшок!'); return; }
    if (!hasSubstrate) { error('🌍 Экипируйте субстрат!'); return; }
    if (!selectedStrainId) { setShowSeedModal(true); return; }
    const res = plantSeed(day);
    if (!res) error('❌ Не удалось посадить. Проверьте наличие семян и свободные места.');
    else success('🌱 Семя посажено!');
  };

  // Клик по растению в боксе
  const handlePlantClick = () => {
    if (totalPlants === 0) return;
    setSelectedPlantIndex(activePlantIndex);
  };

  // Клик по карточке в списке
  const handleCardClick = (plant: PlantState) => {
    const idx = displayPlants.findIndex(p => p.plantId === plant.plantId);
    if (idx !== -1) {
      setActivePlantIndex(idx);
      setSelectedPlantIndex(idx);
    }
  };

  const handleParamClick = (key: ParamKey, label: string, unit: string, color: string) => {
    setGraphParam({ key, label, unit, color });
  };

  // Для отладки (можно убрать позже)
  useEffect(() => {
    if (selectedPlantIndex !== null) {
      console.log('[Garden] Открыта модалка для растения', selectedPlantIndex);
    }
  }, [selectedPlantIndex]);

  return (
    <div className="min-h-screen bg-gradient-green pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        {/* Шапка */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-primary-700">
              <Icon name="ui.garden" size="lg" className="mr-2" /> Сад
            </h1>
            <button
              onClick={() => setShowEquipmentModal(true)}
              className="text-lg hover:scale-110 transition"
              title="Экипированное оборудование"
            >
              <Icon name="ui.settings" size="md" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <motion.span
              key={remainingSlots}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-xs text-surface-600 bg-white dark:bg-surface-800 px-2 py-1 rounded-full shadow-card flex items-center gap-1"
            >
              <Icon name="plant.seed" size="sm" />
              {displayPlants.length}/{displayPlants.length + remainingSlots}
            </motion.span>
            <div className="w-9 h-9 rounded-full bg-primary-100 dark:bg-primary-800 flex items-center justify-center text-primary-800 dark:text-primary-200 font-semibold text-sm">
              {userInitial}
            </div>
          </div>
        </div>

        {/* Бокс с растением */}
        <div className="relative">
          <GardenScene
            activeIndex={activePlantIndex}
            onPlantClick={handlePlantClick}
          />
        </div>

        {/* Список растений */}
        <AnimatePresence mode="wait">
          {hasPlants ? (
            <motion.div
              className="mt-4 space-y-3"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: { staggerChildren: 0.1 },
                },
              }}
            >
              {displayPlants.map((plant) => (
                <motion.div
                  key={plant.plantId}
                  variants={{
                    hidden: { y: 20, opacity: 0 },
                    visible: { y: 0, opacity: 1 },
                  }}
                  exit={{ y: -20, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <PlantCard
                    plant={plant}
                    onInfoClick={handleCardClick}
                  />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mt-8"
            >
              <p className="text-surface-500 text-lg">🌱 Пока нет растений</p>
              <p className="text-sm text-surface-400 mt-1">Нажмите «Посадить»</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Климат и рекомендации */}
        <div className="mt-4">
          <EnvironmentStats
            temperature={firstPlant ? firstPlant.temperature : undefined}
            humidity={firstPlant ? firstPlant.humidity : undefined}
            co2={firstPlant ? firstPlant.co2 : undefined}
            nitrogen={firstPlant ? firstPlant.nitrogen : undefined}
            phosphorus={firstPlant ? firstPlant.phosphorus : undefined}
            potassium={firstPlant ? firstPlant.potassium : undefined}
            photoperiod={firstPlant ? firstPlant.photoperiod : undefined}
            substrateMoisture={firstPlant ? firstPlant.substrateMoisture : undefined}
            exhaustSpeed={selectedEquipment.variableExhaustId ? exhaustSpeed : undefined}
            season={season}
            externalTemperature={externalTemperature}
            onParamClick={handleParamClick}
          />
          {/* ✅ Рекомендации */}
          <PlantRecommendations />
        </div>

        {/* Кнопка посадки */}
        {remainingSlots > 0 && hasPot && hasSubstrate ? (
          <motion.div
            className="mt-6"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Button
              onClick={handlePlantSeed}
              className="w-full"
              variant="primary"
            >
              <Icon name="plant.seed" size="md" /> Посадить семя
            </Button>
          </motion.div>
        ) : (
          <div className="mt-6 text-center text-sm text-surface-400">
            {remainingSlots === 0 && '🌱 Нет свободных мест'}
            {!hasPot && '🪴 Экипируйте горшок'}
            {!hasSubstrate && '🌍 Экипируйте субстрат'}
          </div>
        )}

        {/* Модалки */}
        {selectedPlantIndex !== null && (
          <PlantInfoModal
            plants={displayPlants}
            initialIndex={selectedPlantIndex}
            onClose={() => setSelectedPlantIndex(null)}
          />
        )}
        {showEquipmentModal && (
          <EquipmentListModal onClose={() => setShowEquipmentModal(false)} />
        )}
        {showSeedModal && (
          <SeedSelectionModal
            onSelect={(strainId) => {
              usePlantStore.getState().setSelectedStrainId(strainId);
              setShowSeedModal(false);
              const res = plantSeed(day);
              if (!res) error('❌ Не удалось посадить. Проверьте наличие семян.');
              else success('🌱 Семя посажено!');
            }}
            onClose={() => setShowSeedModal(false)}
          />
        )}
        {graphParam && (
          <GraphModal
            paramKey={graphParam.key}
            label={graphParam.label}
            unit={graphParam.unit}
            color={graphParam.color}
            onClose={() => setGraphParam(null)}
          />
        )}
      </div>
      <TabBar />
    </div>
  );
};