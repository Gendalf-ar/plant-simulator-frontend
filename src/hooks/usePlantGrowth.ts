// src/hooks/usePlantGrowth.ts

import { getNow } from '../utils/clock';
import { useEffect, useRef } from 'react';
import { useNotificationStore } from '../store/notificationStore';
import { findStrain } from '../config/seeds/registry';
import { usePlantStore } from '../store/plantStore';
import { isAsleep } from '../utils/plantNeeds';
import { isDead } from '../utils/flooding';
import { updatePlants } from '../utils/growthCalculator';
import { useHistoryStore } from '../store/historyStore';
import { useGameStore } from '../store/gameStore';

/** Раз в секунду считает воздух, бак и растения. Работает на всех экранах: пока открыты настройки или магазин, сад тоже живёт */
export const usePlantGrowth = () => {
  const addRecord = useHistoryStore((s) => s.addRecord);
  const garden = useGameStore((s) => s.gardenNow);
  const lastRecordTimeRef = useRef<Record<number, number>>({});

  useEffect(() => {
    const update = () => {
      const currentPlants = usePlantStore.getState().plants;
      // Воздух в боксе меняется и без растений
      const updated = updatePlants(currentPlants);
      if (currentPlants.length === 0) return;

      usePlantStore.setState({ plants: updated });

      updated.forEach((p, i) => {
        const name = findStrain(p.strainId)?.name ?? 'Растение';
        if (isDead(p) && !isDead(currentPlants[i])) useNotificationStore.getState().show(`${name}: корни сгнили, растение погибло от перелива`, 'error');
        if (!isAsleep(p) || isAsleep(currentPlants[i])) return;
        useNotificationStore.getState().show(p.frozen ? `${name}: замёрзло и не растёт. Согрейте теплицу` : `${name}: растение уснуло и не растёт. Полейте и подкормите его`, 'warning');
      });

      const now = getNow();
      const hour = 3600000;
      if (now - (lastRecordTimeRef.current[garden] ?? 0) >= hour) {
        const firstPlant = updated[0] ?? null;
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
            garden,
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
          lastRecordTimeRef.current[garden] = now;
        }
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
    // В другом саду время досчитываем сразу, не дожидаясь следующей секунды
  }, [addRecord, garden]);
};