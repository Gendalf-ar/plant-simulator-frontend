// src/hooks/usePlantGrowth.ts

import { useEffect, useRef } from 'react';
import { useNotificationStore } from '../store/notificationStore';
import { SEED_STRAINS } from '../data/seedData';
import { usePlantStore } from '../store/plantStore';
import { updatePlants } from '../utils/growthCalculator';
import { useHistoryStore } from '../store/historyStore';
import { useGameStore } from '../store/gameStore';

export const usePlantGrowth = () => {
  const { plants } = usePlantStore();
  const { addRecord } = useHistoryStore();
  const lastRecordTimeRef = useRef<number>(0);

  useEffect(() => {
    const update = () => {
      const currentPlants = usePlantStore.getState().plants;
      if (!currentPlants || currentPlants.length === 0) return;

      const updated = updatePlants(currentPlants);

      const alive: typeof updated = [];
      const dead: typeof updated = [];
      for (const p of updated) {
        if (p.health <= 0) {
          dead.push(p);
        } else {
          alive.push(p);
        }
      }

      usePlantStore.setState({ plants: alive });

      for (const p of dead) {
        const name = SEED_STRAINS.find((s) => s.id === p.strainId)?.name ?? 'Растение';
        useNotificationStore.getState().show(`🥀 ${name}: растение погибло. Следите за водой и питанием`, 'warning');
      }

      const now = Date.now();
      const hour = 3600000;
      if (now - lastRecordTimeRef.current >= hour) {
        const firstPlant = alive.length > 0 ? alive[0] : null;
        if (firstPlant) {
          const { externalTemperature, selectedEquipment } = useGameStore.getState();

          // Вычисляем скорость вытяжки (если есть)
          let exhaustSpeed = 0;
          const varExhaustId = selectedEquipment.variableExhaustId;
          if (varExhaustId) {
            const vent = useGameStore.getState().inventory.find(
              (i) => i.id === varExhaustId && i.type === 'equipment'
            )?.equipment;
            if (vent && 'minPower' in vent) {
              const ratio = Math.max(0, Math.min(1, (selectedEquipment.exhaustManualSpeed ?? 0) / 100));
              exhaustSpeed = Math.round((vent.minPower + (vent.maxPower - vent.minPower) * ratio) / vent.maxPower * 100);
            }
          }

          addRecord({
            timestamp: now,
            temperature: firstPlant.temperature,
            humidity: firstPlant.humidity,
            co2: firstPlant.co2,
            nitrogen: firstPlant.nitrogen,
            phosphorus: firstPlant.phosphorus,
            potassium: firstPlant.potassium,
            externalTemperature: externalTemperature,
            photoperiod: firstPlant.photoperiod,
            substrateMoisture: firstPlant.substrateMoisture,
            exhaustSpeed: exhaustSpeed,
          });
          lastRecordTimeRef.current = now;
        }
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [addRecord]);

  return plants;
};