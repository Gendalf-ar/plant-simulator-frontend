import { useMemo } from 'react';
import { usePlantStore } from '../store/plantStore';
import { useGameStore } from '../store/gameStore';
import { SEED_STRAINS } from '../data/seedData';
import { PlantStage } from '../types/plant';

export interface PlantProblem {
  plantId: string;
  plantName: string;
  type: 'disease' | 'deficiency' | 'pest' | 'health' | 'environment';
  severity: 'low' | 'medium' | 'high';
  message: string;
  recommendation: string;
  requiredLevel: number;
}

// Вспомогательная функция для форматирования чисел
const fmt = (v: number) => v.toFixed(1);

export const usePlantProblems = () => {
  const { plants } = usePlantStore();
  const level = useGameStore((state) => state.profile.level);
  const { selectedEquipment } = useGameStore.getState();

  // ---- Проверка активности автоматического климат-контроля ----
  const exhaustMode = selectedEquipment.exhaustMode;
  const climateControllerId = selectedEquipment.climateControllerId;
  const hasTempSensor = !!selectedEquipment.sensorTempId;
  const hasHumiditySensor = !!selectedEquipment.sensorHumidityId;
  const autoClimateActive = exhaustMode === 'auto' && climateControllerId && hasTempSensor && hasHumiditySensor;

  return useMemo(() => {
    const problems: PlantProblem[] = [];

    for (const plant of plants) {
      const strain = SEED_STRAINS.find(s => s.id === plant.strainId);
      const plantName = strain?.name || 'Неизвестное растение';
      const ideal = strain?.idealConditions;

      // ---- 1. Болезни (уровень 1) ----
      if (plant.diseases.includes('phytophthora')) {
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'disease',
          severity: 'high',
          message: `Фитофтора у ${plantName}`,
          recommendation: 'Обработайте фунгицидом',
          requiredLevel: 1,
        });
      }
      if (plant.diseases.includes('aphids')) {
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'pest',
          severity: 'medium',
          message: `Тля на ${plantName}`,
          recommendation: 'Обработайте инсектицидом',
          requiredLevel: 1,
        });
      }

      // ---- 2. Здоровье (уровень 1) ----
      if (plant.health < 50) {
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'health',
          severity: plant.health < 30 ? 'high' : 'medium',
          message: `Здоровье ${plantName} критично (${Math.round(plant.health)}%)`,
          recommendation: 'Проверьте условия содержания',
          requiredLevel: 1,
        });
      }

      // ---- 3. Температура и влажность (уровень 3) ----
      // Показываем только если авторежим НЕ активен
      if (ideal && level >= 3 && !autoClimateActive) {
        const tempOk = plant.temperature >= ideal.tempMin && plant.temperature <= ideal.tempMax;
        if (!tempOk) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'environment',
            severity: 'medium',
            message: `Температура ${plant.temperature.toFixed(1)}°C (норма ${ideal.tempMin}–${ideal.tempMax}°C)`,
            recommendation: `Настройте климат-контроль на ${(ideal.tempMin + ideal.tempMax) / 2}°C`,
            requiredLevel: 3,
          });
        }
        const humidOk = plant.humidity >= ideal.humidityMin && plant.humidity <= ideal.humidityMax;
        if (!humidOk) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'environment',
            severity: 'medium',
            message: `Влажность ${plant.humidity.toFixed(1)}% (норма ${ideal.humidityMin}–${ideal.humidityMax}%)`,
            recommendation: `Настройте увлажнитель на ${(ideal.humidityMin + ideal.humidityMax) / 2}%`,
            requiredLevel: 3,
          });
        }
      }

      // ---- 4. NPK (уровень 5) ----
      if (ideal && level >= 5) {
        const nDiff = plant.nitrogen - ideal.npk.n;
        const pDiff = plant.phosphorus - ideal.npk.p;
        const kDiff = plant.potassium - ideal.npk.k;

        if (Math.abs(nDiff) > 20) {
          const isDeficiency = nDiff < 0;
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'deficiency',
            severity: Math.abs(nDiff) > 40 ? 'high' : 'medium',
            message: `${isDeficiency ? 'Нехватка' : 'Избыток'} азота (N): ${fmt(plant.nitrogen)} (нужно ${ideal.npk.n})`,
            recommendation: isDeficiency
              ? 'Внесите азотное удобрение'
              : 'Уменьшите дозу азотного удобрения',
            requiredLevel: 5,
          });
        }
        if (Math.abs(pDiff) > 20) {
          const isDeficiency = pDiff < 0;
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'deficiency',
            severity: Math.abs(pDiff) > 40 ? 'high' : 'medium',
            message: `${isDeficiency ? 'Нехватка' : 'Избыток'} фосфора (P): ${fmt(plant.phosphorus)} (нужно ${ideal.npk.p})`,
            recommendation: isDeficiency
              ? 'Внесите фосфорное удобрение'
              : 'Уменьшите дозу фосфорного удобрения',
            requiredLevel: 5,
          });
        }
        if (Math.abs(kDiff) > 20) {
          const isDeficiency = kDiff < 0;
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'deficiency',
            severity: Math.abs(kDiff) > 40 ? 'high' : 'medium',
            message: `${isDeficiency ? 'Нехватка' : 'Избыток'} калия (K): ${fmt(plant.potassium)} (нужно ${ideal.npk.k})`,
            recommendation: isDeficiency
              ? 'Внесите калийное удобрение'
              : 'Уменьшите дозу калийного удобрения',
            requiredLevel: 5,
          });
        }
      }

      // ---- 5. Причины (уровень 8) ----
      if (ideal && level >= 8) {
        if (plant.nitrogen > ideal.npk.n + 30) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'deficiency',
            severity: 'medium',
            message: `Избыток азота: задерживает цветение у ${plantName}`,
            recommendation: 'Снизьте дозу азотных удобрений, увеличьте фосфор',
            requiredLevel: 8,
          });
        }
        if (plant.humidity > 80 && plant.stage === PlantStage.FLOWERING) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'environment',
            severity: 'high',
            message: 'Высокая влажность в период цветения — риск фитофторы',
            recommendation: 'Увеличьте вентиляцию или снизьте увлажнение',
            requiredLevel: 8,
          });
        }
      }

      // ---- 6. Прогноз (уровень 12) ----
      if (ideal && level >= 12) {
        if (plant.humidity > 75 && plant.temperature < 26) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'environment',
            severity: 'medium',
            message: 'Через 2 дня при сохранении влажности >75% появится фитофтора',
            recommendation: 'Снизьте влажность до 65%',
            requiredLevel: 12,
          });
        }
        // Исправлено: сравниваем с половиной идеала
        if (plant.nitrogen < ideal.npk.n * 0.5) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'deficiency',
            severity: 'medium',
            message: `Дефицит азота (${fmt(plant.nitrogen)} вместо ${ideal.npk.n}) может остановить рост через 3 дня`,
            recommendation: 'Срочно внесите азотное удобрение',
            requiredLevel: 12,
          });
        }
      }

      // ---- 7. Рекомендации по оборудованию (уровень 15) ----
      // Показываем только если авторежим НЕ активен
      if (level >= 15 && ideal && !autoClimateActive && plant.temperature > ideal.tempMax + 2) {
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'environment',
          severity: 'medium',
          message: `Температура превышает норму на ${(plant.temperature - ideal.tempMax).toFixed(1)}°C`,
          recommendation: 'Увеличьте скорость вытяжки на 20% или включите кондиционер',
          requiredLevel: 15,
        });
      }

      // ---- 8. Детальный анализ (уровень 20) ----
      if (ideal && level >= 20) {
        const diffN = Math.abs(plant.nitrogen - ideal.npk.n);
        const diffP = Math.abs(plant.phosphorus - ideal.npk.p);
        const diffK = Math.abs(plant.potassium - ideal.npk.k);
        if (diffN > 0.5 || diffP > 0.5 || diffK > 0.5) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'deficiency',
            severity: 'low',
            message: `Оптимальный NPK для ${plantName}: ${ideal.npk.n}-${ideal.npk.p}-${ideal.npk.k}, у вас ${fmt(plant.nitrogen)}-${fmt(plant.phosphorus)}-${fmt(plant.potassium)}`,
            recommendation: `Доведите NPK до ${ideal.npk.n}-${ideal.npk.p}-${ideal.npk.k} для максимального урожая`,
            requiredLevel: 20,
          });
        }
      }
    }

    // Сортировка: сначала высокий приоритет, потом по уровню
    const sorted = problems.sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      if (order[a.severity] !== order[b.severity]) return order[a.severity] - order[b.severity];
      return a.requiredLevel - b.requiredLevel;
    });

    const visible = sorted.filter(p => p.requiredLevel <= level);
    const hidden = sorted.filter(p => p.requiredLevel > level);

    const recommendations = Array.from(new Set(visible.map(p => p.recommendation)));

    return {
      problems: sorted,
      visibleProblems: visible,
      recommendations,
      totalProblems: sorted.length,
      visibleProblemsCount: visible.length,
      hiddenProblemsCount: hidden.length,
      hasProblems: visible.length > 0,
      nextLevel: level + 1,
      problemsAtNextLevel: sorted.filter(p => p.requiredLevel === level + 1).length,
    };
  }, [plants, level, autoClimateActive]);
};