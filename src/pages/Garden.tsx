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
import { PlantRecommendations } from '../components/UI/PlantRecommendations';
import GardenScene from '../components/Garden/GardenScene';
import type { PlantState } from '../types/plant';
import { useNotification } from '../hooks/useNotification';

export const Garden = () => {
  const { plants, plantSeed } = usePlantStore();
  const currentPlants = usePlantGrowth();
  const { day, selectedEquipment } = useGameStore();
  const { error, success } = useNotification();

  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [showSeedModal, setShowSeedModal] = useState(false);
  const [activePlantIndex] = useState(0);

  const displayPlants = currentPlants.length > 0 ? currentPlants : plants;
  const totalPlants = displayPlants.length;

  const tgUser = (window as any).Telegram?.WebApp?.initDataUnsafe?.user;
  const userInitial = tgUser?.first_name?.[0] || tgUser?.username?.[0] || '?';

  const hasPlants = displayPlants.length > 0;
  const remainingSlots = usePlantStore.getState().getRemainingSlots();
  const hasPot = !!selectedEquipment.potId;
  const hasSubstrate = !!selectedEquipment.substrateId;
  const hasBox = !!selectedEquipment.boxId;

  const handlePlantSeed = () => {
    if (!hasBox) { error('📦 Экипируйте бокс!'); return; }
    if (!hasPot) { error('🪴 Экипируйте горшок!'); return; }
    if (!hasSubstrate) { error('🌍 Экипируйте субстрат!'); return; }
    setShowSeedModal(true);
  };

  const handlePlantClick = () => {
    if (totalPlants === 0) return;
    const activePlant = displayPlants[activePlantIndex];
    if (activePlant) setSelectedPlantId(activePlant.plantId);
  };

  const handleCardClick = (plant: PlantState) => {
    setSelectedPlantId(plant.plantId);
  };

  const handleCloseModal = () => {
    setSelectedPlantId(null);
  };

  const renderBoxInfo = () => {
    if (!hasBox) return null;
    const box = useGameStore.getState().inventory.find(i => i.id === selectedEquipment.boxId);
    return (
      <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card p-3 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon name="equipment.box" size="sm" />
          <span className="text-sm font-medium text-surface-700 dark:text-surface-300">Бокс:</span>
          {box ? (
            <span className="text-sm font-semibold text-surface-800 dark:text-surface-200">
              {box.name} ({box.equipment && 'volume' in box.equipment ? `${box.equipment.volume}л` : '?'})
            </span>
          ) : (
            <span className="text-sm text-red-500">⚠️ Не найден</span>
          )}
        </div>
        <span className="text-xs text-surface-400">
          Свободно мест: {remainingSlots}
        </span>
      </div>
    );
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

        {/* Информация о боксе */}
        {renderBoxInfo()}

        {/* Кнопка посадки */}
        {remainingSlots > 0 && hasBox && hasPot && hasSubstrate ? (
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
            {remainingSlots === 0 && '🌱 Свободных мест нет'}
            {!hasBox && '📦 Экипируйте бокс'}
            {!hasPot && '🪴 Экипируйте горшок'}
            {!hasSubstrate && '🌍 Экипируйте субстрат'}
          </div>
        )}

        {/* Климат и рекомендации */}
        <div className="mt-4">
          <EnvironmentStats />
          <PlantRecommendations />
        </div>

        {/* Модалки */}
        {selectedPlantId && (
          <PlantInfoModal
            plants={displayPlants}
            initialIndex={displayPlants.findIndex(p => p.plantId === selectedPlantId)}
            onClose={handleCloseModal}
          />
        )}
        {showEquipmentModal && (
          <EquipmentListModal onClose={() => setShowEquipmentModal(false)} />
        )}
        {showSeedModal && (
          <SeedSelectionModal
            onSelect={(strainId) => {
              console.log('[Garden] Выбран сорт с id:', strainId);
              setShowSeedModal(false);
              const res = plantSeed(day, strainId);
              if (!res) error('❌ Не удалось посадить. Проверьте наличие семян.');
              else success('🌱 Семя посажено!');
            }}
            onClose={() => setShowSeedModal(false)}
          />
        )}
      </div>
      <TabBar />
    </div>
  );
};