// src/pages/Garden.tsx

import { useState } from 'react';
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
import GardenScene from '../components/Garden/GardenScene';
import type { PlantState } from '../types/plant';
import { useNotification } from '../hooks/useNotification';

export const Garden = () => {
  const { plants, plantSeed, selectedStrainId } = usePlantStore();
  const currentPlants = usePlantGrowth();
  const { day, selectedEquipment } = useGameStore();
  const { error, success } = useNotification();

  const [selectedPlant, setSelectedPlant] = useState<PlantState | null>(null);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [showSeedModal, setShowSeedModal] = useState(false);

  const displayPlants = currentPlants.length > 0 ? currentPlants : plants;
  const firstPlant = displayPlants.length > 0 ? displayPlants[0] : null;

  const tgUser = (window as any).Telegram?.WebApp?.initDataUnsafe?.user;
  const userInitial = tgUser?.first_name?.[0] || tgUser?.username?.[0] || '?';

  const hasPlants = displayPlants.length > 0;
  const remainingSlots = usePlantStore.getState().getRemainingSlots();
  const hasPot = !!selectedEquipment.potId;
  const hasSubstrate = !!selectedEquipment.substrateId;

  // ---- Скорость вытяжки (для передачи в EnvironmentStats) ----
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
    if (exhaustMode === 'auto') {
      // Упрощённая логика авто (заглушка, чтобы не было undefined)
      return 50; // или можно вычислить, но для демонстрации оставим
    }
    return 0;
  };

  const exhaustSpeed = getExhaustSpeed();

  const handlePlant = () => {
    if (!hasPot) {
      error('🪴 Экипируйте горшок!');
      return;
    }
    if (!hasSubstrate) {
      error('🌍 Экипируйте субстрат!');
      return;
    }
    if (!selectedStrainId) {
      setShowSeedModal(true);
      return;
    }
    const successResult = plantSeed(day);
    if (!successResult) {
      error('❌ Не удалось посадить. Проверьте наличие семян и свободные места.');
    } else {
      success('🌱 Семя посажено!');
    }
  };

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
            {/* Индикатор свободных мест */}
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

        {/* Сцена (бокс) */}
        <div className="relative">
          <GardenScene />
        </div>

        {/* Список растений с анимацией */}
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
                    onInfoClick={(p) => setSelectedPlant(p)}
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

        {/* Климат */}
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
          />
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
              onClick={handlePlant}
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
        {selectedPlant && (
          <PlantInfoModal
            plant={selectedPlant}
            onClose={() => setSelectedPlant(null)}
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
              const successResult = plantSeed(day);
              if (!successResult) {
                error('❌ Не удалось посадить. Проверьте наличие семян.');
              } else {
                success('🌱 Семя посажено!');
              }
            }}
            onClose={() => setShowSeedModal(false)}
          />
        )}
      </div>
      <TabBar />
    </div>
  );
};