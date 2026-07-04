// src/pages/Garden.tsx

import { useState } from 'react';
import { usePlantStore } from '../store/plantStore';
import { usePlantGrowth } from '../hooks/usePlantGrowth';
import {
  Button,
  TabBar,
  Icon,
  EnvironmentStats,
} from '../components/UI';
import { PlantCard } from '../components/Plant/PlantCard';
import { PlantInfoModal } from '../components/Modals/PlantInfoModal';
import { EquipmentListModal } from '../components/Modals/EquipmentListModal';
import { SeedSelectionModal } from '../components/Modals/SeedSelectionModal';
import GardenScene from '../components/Garden/GardenScene';
import { useGameStore } from '../store/gameStore';
import { EQUIPMENT_SHOP } from '../config/equipment';
import type { PlantState } from '../types/plant';

export const Garden = () => {
  const { plants, plantSeed, selectedStrainId } = usePlantStore();
  const currentPlants = usePlantGrowth();
  const { day, selectedEquipment } = useGameStore();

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

  // ---- Скорость вытяжки ----
  const getExhaustSpeed = (): number => {
    const varExhaustId = selectedEquipment.variableExhaustId;
    if (!varExhaustId) return 0;

    const vent = EQUIPMENT_SHOP.variableExhausts.find(v => v.id === varExhaustId);
    if (!vent) return 0;

    const exhaustMode = selectedEquipment.exhaustMode || 'auto';
    const manualSpeed = selectedEquipment.exhaustManualSpeed ?? 0;
    const climateId = selectedEquipment.climateControllerId;
    const hasTempSensor = !!selectedEquipment.sensorTempId;
    const hasHumiditySensor = !!selectedEquipment.sensorHumidityId;

    // Режим ВЫКЛ
    if (exhaustMode === 'off') return 0;

    // Режим ВКЛ – строго ручная скорость
    if (exhaustMode === 'on') {
      const ratio = Math.max(0, Math.min(1, manualSpeed / 100));
      const power = vent.minPower + (vent.maxPower - vent.minPower) * ratio;
      return Math.round((power / vent.maxPower) * 100);
    }

    // Режим АВТО – климат-контроль (без ограничения ручной скоростью)
    if (exhaustMode === 'auto') {
      let targetPower = vent.maxPower;
      let powerFromTemp = 0;
      let powerFromHum = 0;

      if (climateId && hasTempSensor) {
        const targetTemp = selectedEquipment.targetTemperature;
        if (targetTemp !== null && firstPlant) {
          const tempDiff = firstPlant.temperature - targetTemp;
          if (tempDiff > 0) {
            powerFromTemp = Math.min(1, tempDiff / 10);
          }
        }
      }

      if (climateId && hasHumiditySensor) {
        const targetHum = selectedEquipment.targetHumidity;
        if (targetHum !== null && firstPlant) {
          const humDiff = firstPlant.humidity - targetHum;
          if (humDiff > 0) {
            powerFromHum = Math.min(1, humDiff / 50);
          }
        }
      }

      const combinedRatio = Math.max(powerFromTemp, powerFromHum);
      targetPower = vent.minPower + (vent.maxPower - vent.minPower) * combinedRatio;
      const power = Math.min(vent.maxPower, Math.max(vent.minPower, targetPower));
      return Math.round((power / vent.maxPower) * 100);
    }

    return 0;
  };

  const exhaustSpeed = getExhaustSpeed();

  // ---- Посадка ----
  const handlePlant = () => {
    if (!hasPot) {
      alert('Экипируйте горшок!');
      return;
    }
    if (!hasSubstrate) {
      alert('Экипируйте субстрат!');
      return;
    }
    if (!selectedStrainId) {
      setShowSeedModal(true);
      return;
    }
    const success = plantSeed(day);
    if (!success) {
      alert('Не удалось посадить. Проверьте наличие семян и свободные места.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        {/* Шапка */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-green-700">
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
            <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded-full shadow-sm flex items-center gap-1">
              <Icon name="plant.seed" size="sm" />
              {displayPlants.length}/{displayPlants.length + remainingSlots}
            </span>
            <div className="w-9 h-9 rounded-full bg-green-200 flex items-center justify-center text-green-800 font-semibold text-sm">
              {userInitial}
            </div>
          </div>
        </div>

        {/* Сцена */}
        <div className="relative">
          <GardenScene />
        </div>

        {/* Список растений */}
        {hasPlants ? (
          <div className="mt-4 space-y-3">
            {displayPlants.map((plant) => (
              <PlantCard
                key={plant.plantId}
                plant={plant}
                onInfoClick={(p) => setSelectedPlant(p)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center mt-8">
            <p className="text-gray-500 text-lg">🌱 Пока нет растений</p>
            <p className="text-sm text-gray-400 mt-1">Нажмите «Посадить»</p>
          </div>
        )}

        {/* ====== МИКРОКЛИМАТ ====== */}
        <div className="mt-4">
          <EnvironmentStats
            // ✅ Отображаем только если датчик экипирован И есть растение
            temperature={selectedEquipment.sensorTempId && firstPlant ? firstPlant.temperature : undefined}
            humidity={selectedEquipment.sensorHumidityId && firstPlant ? firstPlant.humidity : undefined}
            co2={selectedEquipment.sensorCo2Id && firstPlant ? firstPlant.co2 : undefined}
            nitrogen={selectedEquipment.sensorSubstrateId && firstPlant ? firstPlant.nitrogen : undefined}
            phosphorus={selectedEquipment.sensorSubstrateId && firstPlant ? firstPlant.phosphorus : undefined}
            potassium={selectedEquipment.sensorSubstrateId && firstPlant ? firstPlant.potassium : undefined}
            photoperiod={firstPlant ? firstPlant.photoperiod : undefined} // всегда показываем
            substrateMoisture={selectedEquipment.sensorSubstrateId && firstPlant ? firstPlant.substrateMoisture : undefined}
            exhaustSpeed={selectedEquipment.variableExhaustId ? exhaustSpeed : undefined}
          />
        </div>

        {/* Кнопка посадки */}
        {remainingSlots > 0 && hasPot && hasSubstrate ? (
          <div className="mt-6">
            <Button
              onClick={handlePlant}
              className="w-full"
              variant="primary"
            >
              <Icon name="plant.seed" size="md" /> Посадить семя
            </Button>
          </div>
        ) : (
          <div className="mt-6 text-center text-sm text-gray-400">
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
              const success = plantSeed(day);
              if (!success) {
                alert('Не удалось посадить. Проверьте наличие семян.');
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