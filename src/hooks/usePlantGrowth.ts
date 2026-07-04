// src/hooks/usePlantGrowth.ts

import { useEffect, useRef } from 'react';
import { usePlantStore } from '../store/plantStore';
import { updatePlants } from '../utils/growthCalculator';

export const usePlantGrowth = () => {
  const { plants, removePlant } = usePlantStore();
  const plantsRef = useRef(plants);

  useEffect(() => {
    plantsRef.current = plants;
  }, [plants]);

  useEffect(() => {
    const update = () => {
      const currentPlants = plantsRef.current;
      if (!currentPlants || currentPlants.length === 0) return;

      // 1. Обновляем все растения
      const updated = updatePlants(currentPlants);

      // 2. Разделяем на живые и мёртвые
      const alive: typeof updated = [];
      const dead: typeof updated = [];
      for (const p of updated) {
        if (p.health <= 0) {
          dead.push(p);
        } else {
          alive.push(p);
        }
      }

      // 3. Обновляем store живыми растениями
      usePlantStore.setState({ plants: alive });

      // 4. Удаляем мёртвые (без наград, так как они погибли)
      for (const p of dead) {
        removePlant(p.plantId);
        console.log(`🌱 Растение ${p.plantId} (${p.stage}) погибло и удалено.`);
      }
    };

    // Запускаем сразу, затем каждую секунду
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [removePlant]);

  return plants;
};