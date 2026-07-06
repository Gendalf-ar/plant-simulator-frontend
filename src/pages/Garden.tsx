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
import { GraphModal } from '../components/Modals/GraphModal';
import { PlantRecommendations } from '../components/UI/PlantRecommendations';
import GardenScene from '../components/Garden/GardenScene';
import type { PlantState } from '../types/plant';
import type { ParamKey } from '../components/UI/EnvironmentStats';
import { useNotification } from '../hooks/useNotification';
import { EQUIPMENT_SHOP } from '../config/equipment';

export const Garden = () => {
  // 🔥 Убрали selectedStrainId, так как теперь передаём напрямую
  const { plants, plantSeed } = usePlantStore();
  const currentPlants = usePlantGrowth();
  const { day, selectedEquipment, season, externalTemperature } = useGameStore();
  const { error, success } = useNotification();

  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [showSeedModal, setShowSeedModal] = useState(false);
  const [activePlantIndex] = useState(0);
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
  const hasBox = !!selectedEquipment.boxId;

  // === ВЫЧИСЛЕНИЕ КЛИМАТА БЕЗ РАСТЕНИЙ ===
  const getAmbientClimate = () => {
    let ambientTemp = externalTemperature ?? 20;
    let ambientHumidity = 50;
    let ambientCo2 = 400;

    const lightId = selectedEquipment.lightId;
    if (lightId) {
      const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
      if (light) {
        const dimLevel = selectedEquipment.lightDimLevel ?? 100;
        const dimFactor = dimLevel / 100;
        const heat = light.heatOutput * dimFactor * 0.02;
        ambientTemp += heat;
      }
    }

    const varExhaustId = selectedEquipment.variableExhaustId;
    if (varExhaustId) {
      const ventItem = useGameStore.getState().inventory.find(i => i.id === varExhaustId);
      if (ventItem?.equipment && 'minPower' in ventItem.equipment) {
        const vent = ventItem.equipment as any;
        const exhaustMode = selectedEquipment.exhaustMode || 'auto';
        let powerRatio = 0;
        if (exhaustMode === 'on') {
          const manualSpeed = selectedEquipment.exhaustManualSpeed ?? 0;
          powerRatio = manualSpeed / 100;
        } else if (exhaustMode === 'auto') {
          powerRatio = 0.5;
        }
        const power = vent.minPower + (vent.maxPower - vent.minPower) * powerRatio;
        const coolingEffect = (power / vent.maxPower) * 2;
        ambientTemp -= coolingEffect;
        ambientHumidity -= coolingEffect * 5;
        ambientCo2 -= coolingEffect * 20;
      }
    }

    const humidifierId = selectedEquipment.humidifierId;
    if (humidifierId) {
      const humidItem = useGameStore.getState().inventory.find(i => i.id === humidifierId);
      if (humidItem?.equipment && 'evaporationRate' in humidItem.equipment) {
        const mode = selectedEquipment.humidifierMode || 'auto';
        let ratio = 0;
        if (mode === 'on') ratio = 1;
        else if (mode === 'auto') ratio = 0.5;
        ambientHumidity += ratio * 10;
      }
    }

    const coolerId = selectedEquipment.coolerId;
    if (coolerId && selectedEquipment.coolerMode === 'on') {
      const coolerItem = useGameStore.getState().inventory.find(i => i.id === coolerId);
      if (coolerItem?.equipment && 'coolingPower' in coolerItem.equipment) {
        const cooler = coolerItem.equipment as any;
        const target = selectedEquipment.coolerTargetTemp ?? 25;
        const diff = ambientTemp - target;
        if (diff > 0) {
          const coolingRate = cooler.coolingPower * 0.015;
          ambientTemp -= Math.min(diff, coolingRate);
        }
      }
    }

    const co2GenId = selectedEquipment.co2GeneratorId;
    if (co2GenId && selectedEquipment.co2Mode !== 'off') {
      const genItem = useGameStore.getState().inventory.find(i => i.id === co2GenId);
      if (genItem?.equipment && 'co2Boost' in genItem.equipment) {
        const gen = genItem.equipment as any;
        const boost = gen.co2Boost;
        ambientCo2 += boost * 0.1;
      }
    }

    ambientTemp = Math.max(-5, Math.min(45, ambientTemp));
    ambientHumidity = Math.max(0, Math.min(100, ambientHumidity));
    ambientCo2 = Math.max(300, Math.min(1500, ambientCo2));

    return { temperature: ambientTemp, humidity: ambientHumidity, co2: ambientCo2 };
  };

  const climateData = firstPlant
    ? {
        temperature: firstPlant.temperature,
        humidity: firstPlant.humidity,
        co2: firstPlant.co2,
        nitrogen: firstPlant.nitrogen,
        phosphorus: firstPlant.phosphorus,
        potassium: firstPlant.potassium,
        photoperiod: firstPlant.photoperiod,
        substrateMoisture: firstPlant.substrateMoisture,
      }
    : (() => {
        const ambient = getAmbientClimate();
        return {
          temperature: ambient.temperature,
          humidity: ambient.humidity,
          co2: ambient.co2,
          nitrogen: undefined,
          phosphorus: undefined,
          potassium: undefined,
          photoperiod: selectedEquipment.timerOnHour && selectedEquipment.timerOffHour
            ? (selectedEquipment.timerOffHour - selectedEquipment.timerOnHour + 24) % 24
            : 16,
          substrateMoisture: undefined,
        };
      })();

  const getExhaustSpeed = (): number => {
    const varExhaustId = selectedEquipment.variableExhaustId;
    if (!varExhaustId) return 0;
    const ventItem = useGameStore.getState().inventory.find(i => i.id === varExhaustId)?.equipment;
    if (!ventItem || !('minPower' in ventItem)) return 0;
    const vent = ventItem as any;
    const exhaustMode = selectedEquipment.exhaustMode || 'auto';
    const manualSpeed = selectedEquipment.exhaustManualSpeed ?? 0;
    if (exhaustMode === 'off') return 0;
    if (exhaustMode === 'on') {
      const ratio = Math.max(0, Math.min(1, manualSpeed / 100));
      const power = vent.minPower + (vent.maxPower - vent.minPower) * ratio;
      return Math.round((power / vent.maxPower) * 100);
    }
    return 50;
  };
  const exhaustSpeed = getExhaustSpeed();

  // 🔥 Всегда открываем модалку, даже если сорт выбран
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

  const handleParamClick = (key: ParamKey, label: string, unit: string, color: string) => {
    setGraphParam({ key, label, unit, color });
  };

  const handleCloseModal = () => {
    setSelectedPlantId(null);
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

        {/* Индикатор бокса */}
        <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card p-3 mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon name="equipment.box" size="sm" />
            <span className="text-sm font-medium text-surface-700 dark:text-surface-300">Бокс:</span>
            {selectedEquipment.boxId ? (
              (() => {
                const box = useGameStore.getState().inventory.find(i => i.id === selectedEquipment.boxId);
                return box ? (
                  <span className="text-sm font-semibold text-surface-800 dark:text-surface-200">
                    {box.name} ({box.equipment && 'volume' in box.equipment ? `${box.equipment.volume}л` : '?'})
                  </span>
                ) : (
                  <span className="text-sm text-red-500">⚠️ Не найден</span>
                );
              })()
            ) : (
              <span className="text-sm text-red-500 font-medium">❌ Не экипирован</span>
            )}
          </div>
          <span className="text-xs text-surface-400">
            Свободно мест: {remainingSlots}
          </span>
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
            temperature={climateData.temperature}
            humidity={climateData.humidity}
            co2={climateData.co2}
            nitrogen={climateData.nitrogen}
            phosphorus={climateData.phosphorus}
            potassium={climateData.potassium}
            photoperiod={climateData.photoperiod}
            substrateMoisture={climateData.substrateMoisture}
            exhaustSpeed={selectedEquipment.variableExhaustId ? exhaustSpeed : undefined}
            season={season}
            externalTemperature={externalTemperature}
            onParamClick={handleParamClick}
          />
          <PlantRecommendations />
        </div>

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
            {remainingSlots === 0 && '🌱 Нет свободных мест'}
            {!hasBox && '📦 Экипируйте бокс'}
            {!hasPot && '🪴 Экипируйте горшок'}
            {!hasSubstrate && '🌍 Экипируйте субстрат'}
          </div>
        )}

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