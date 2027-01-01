import { useMemo } from 'react';
import { isSoaked } from '../utils/soil';
import { getFloodState, isDead } from '../utils/flooding';
import { findSystem, getHydroFit } from '../utils/hydro';
import { usePlantStore } from '../store/plantStore';
import { useGameStore } from '../store/gameStore';
import { findStrain } from '../config/seeds/registry';
import { PlantStage } from '../types/plant';
import { isAsleep } from '../utils/plantNeeds';
import { getMoldHumidity, NPK_ENOUGH } from '../utils/conditions';
import { AILMENTS } from '../data/ailments';
import { SIMULATION } from '../config/simulation';
import { getDoserState } from '../utils/doser';
import { getFeedState, getUptake } from '../utils/nutrition';
import { TROUBLES } from '../data/knowledge';
import type { TroubleId } from '../data/knowledge';
import { isMystery } from '../utils/exam';
import { hasAutoTargets } from '../utils/climateTargets';
import { getAirAdvice } from '../utils/climateAdvice';
import type { AirTrouble } from '../utils/climateAdvice';

export interface PlantProblem {
  plantId: string;
  plantName: string;
  type: 'disease' | 'deficiency' | 'pest' | 'health' | 'environment';
  severity: 'low' | 'medium' | 'high';
  message: string;
  recommendation: string;
  requiredLevel: number;
}

/** С этой доли напасти появляются первые признаки и предупреждение */
const WARN_FROM = 0.3;
/** Пока до нормы меньше этого, тревожить рано: ближайший полив всё восполнит */
const NPK_SPARE = 10;

// Вспомогательная функция для форматирования чисел
const fmt = (v: number) => v.toFixed(1);

export const usePlantProblems = () => {
  const { plants } = usePlantStore();
  const level = useGameStore((state) => state.profile.level);
  const labBook = useGameStore((state) => state.labBook);
  const labRescued = useGameStore((state) => state.labRescued);
  const practice = useGameStore((state) => state.practice);
  const labCases = useGameStore((state) => state.labCases);
  const exams = useGameStore((state) => state.exams);
  const { selectedEquipment, externalTemperature, inventory } = useGameStore.getState();
  // Если стоит дозатор, советуем чинить его, а не кормить руками
  const doser = getDoserState(selectedEquipment, inventory, plants);
  const doserAdvice = doser && (doser.isOk ? null : [doser.text, ...(doser.more ?? []).map((lack) => lack.text)].join(' '));

  // ---- Проверка активности автоматического климат-контроля ----
  const exhaustMode = selectedEquipment.exhaustMode;
  const climateControllerId = selectedEquipment.climateControllerId;
  const hasTempSensor = !!selectedEquipment.sensorTempId;
  const hasHumiditySensor = !!selectedEquipment.sensorHumidityId;
  const autoClimateActive = exhaustMode === 'auto' && climateControllerId && hasTempSensor && hasHumiditySensor;

  return useMemo(() => {
    const problems: PlantProblem[] = [];

    for (const plant of plants) {
      const strain = findStrain(plant.strainId);
      const plantName = strain?.name || 'Неизвестное растение';
      const ideal = strain?.idealConditions;
      // Пока игрок не знает причины, показываем признак
      const blur = (id: TroubleId, problem: PlantProblem): PlantProblem => (isMystery(plant, id, { labBook, labRescued, practice, labCases, exams })
        ? { ...problem, type: 'health', message: `${plantName}: ${TROUBLES[id].sign[0].toLowerCase()}${TROUBLES[id].sign.slice(1)}`, recommendation: 'Откройте растение и осмотрите его' } : problem);

      if (isDead(plant)) {
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'health',
          severity: 'high',
          message: `${plantName}: погибло от перелива`,
          recommendation: 'Уберите растение и посадите новое. Поливайте, когда земля подсохнет',
          requiredLevel: 1,
        });
        continue;
      }

      const flood = getFloodState(plant);
      if (flood !== 'none') {
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'health',
          severity: flood === 'rot' ? 'high' : 'medium',
          message: flood === 'rot' ? `${plantName}: корни гниют от перелива` : `${plantName}: земля залита, корням не хватает воздуха`,
          recommendation: 'Не поливайте, пока земля не просохнет',
          requiredLevel: 1,
        });
      }

      if (isAsleep(plant)) {
        const thirsty = plant.waterLevel <= 0;
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'health',
          severity: 'high',
          message: plant.frozen ? `${plantName}: замёрзло и не растёт` : `${plantName}: растение спит и не растёт`,
          recommendation: plant.frozen ? getAirAdvice('cold', selectedEquipment, externalTemperature, ideal?.tempMax ?? 28) : thirsty ? 'Полейте его, и рост продолжится' : 'Подкормите его, и рост продолжится',
          requiredLevel: 1,
        });
      }

      if (getFeedState(plant) === 'burn') {
        problems.push(blur('salty', {
          plantId: plant.plantId,
          plantName,
          type: 'health',
          severity: 'high',
          message: `${plantName}: перекормлено, соли жгут корни`,
          recommendation: 'Промойте землю чистой водой и разбавьте раствор в баке',
          requiredLevel: 1,
        }));
      }

      if (isSoaked(plant)) {
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'health',
          severity: 'medium',
          message: `${plantName}: смесь тяжёлая и мокрая, корням мало воздуха`,
          recommendation: 'Не спешите поливать, пусть земля подсохнет. В следующий замес добавьте перлит',
          requiredLevel: 1,
        });
      }

      const system = findSystem(plant.potId);
      const fit = system && getHydroFit(system, plant, useGameStore.getState().getSolution());
      if (fit && fit.speed < 0) {
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'health',
          severity: 'medium',
          message: `${plantName}: раствор не подходит, система тормозит рост`,
          recommendation: fit.trouble === 'acid' || fit.trouble === 'alkaline' ? 'Откройте растение и выправьте pH' : 'Откройте растение и разведите раствор по норме',
          requiredLevel: 1,
        });
      }

      // ---- 1. Болезни (уровень 1) ----
      for (const ailment of AILMENTS) {
        const isIll = plant.diseases.includes(ailment.id);
        if (plant.helped?.includes(ailment.id) || (!isIll && (plant.pests?.[ailment.id] ?? 0) < WARN_FROM)) continue;
        const problem: PlantProblem = {
          plantId: plant.plantId,
          plantName,
          type: ailment.kind === 'mold' ? 'disease' : 'pest',
          severity: isIll ? (ailment.kind === 'mold' ? 'high' : 'medium') : 'low',
          message: `${plantName}: ${isIll ? ailment.name[0].toLowerCase() + ailment.name.slice(1) : ailment.warning[0].toLowerCase() + ailment.warning.slice(1)}`,
          recommendation: isIll ? `Обработайте: нужен ${ailment.cureName}${ailment.helper ? ', или выпустите помощников' : ''}` : ailment.prevention,
          requiredLevel: 1,
        };
        problems.push(isIll ? blur(ailment.id, problem) : problem);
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
      // Климат-контролю прощаем мелочи, но если он не справляется, молчать нельзя
      if (ideal && level >= 3) {
        const spare = autoClimateActive ? { temperature: 2, humidity: 8 } : { temperature: 0, humidity: 0 };
        const advise = (trouble: AirTrouble) => getAirAdvice(trouble, selectedEquipment, externalTemperature, ideal.tempMax);
        const tempOk = plant.temperature >= ideal.tempMin - spare.temperature && plant.temperature <= ideal.tempMax + spare.temperature;
        if (!tempOk) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'environment',
            severity: 'medium',
            message: `Температура ${plant.temperature.toFixed(1)}°C (норма ${ideal.tempMin}–${ideal.tempMax}°C)`,
            recommendation: advise(plant.temperature > ideal.tempMax ? 'hot' : 'cold'),
            requiredLevel: 3,
          });
        }
        const humidOk = plant.humidity >= ideal.humidityMin - spare.humidity && plant.humidity <= ideal.humidityMax + spare.humidity;
        if (!humidOk) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'environment',
            severity: 'medium',
            message: `Влажность ${plant.humidity.toFixed(1)}% (норма ${ideal.humidityMin}–${ideal.humidityMax}%)`,
            // Контроллер послушно держит слишком высокую цель игрока
            recommendation: plant.humidity > ideal.humidityMax && autoClimateActive && (selectedEquipment.targetHumidity ?? 0) > ideal.humidityMax && !hasAutoTargets(climateControllerId)
              ? `Поставьте в климат-контроле влажность не выше ${ideal.humidityMax}%`
              : advise(plant.humidity < ideal.humidityMin ? 'arid' : 'damp'),
            requiredLevel: 3,
          });
        }
      }

      // ---- 4. NPK (уровень 5) ----
      // Предупреждаем, когда до нормы далеко: каждая подкормка даёт 5–8 единиц
      if (level >= 5) {
        const elements = [
          { name: 'азота (N)', feed: 'Дайте удобрение для роста или разведите раствор по норме', value: plant.nitrogen },
          { name: 'фосфора (P)', feed: 'Дайте удобрение для цветения или разведите раствор по норме', value: plant.phosphorus },
          { name: 'калия (K)', feed: 'Дайте удобрение для цветения или разведите раствор по норме', value: plant.potassium },
        ];
        for (const { name, feed, value } of elements) {
          if (value >= 35) continue;
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'deficiency',
            severity: value < 15 ? 'high' : 'medium',
            message: `Нехватка ${name}: ${fmt(value)} (норма от ${NPK_ENOUGH})`,
            recommendation: doserAdvice ?? feed,
            requiredLevel: 5,
          });
        }
      }

      const { tankPH, tankNPK } = selectedEquipment;
      if (level >= 5 && plant.stage !== 'seed' && tankNPK.n + tankNPK.p + tankNPK.k > 20 && getUptake(tankPH) < 0.75) {
        problems.push(blur('ph', {
          plantId: plant.plantId,
          plantName,
          type: 'deficiency',
          severity: 'medium',
          message: `Из-за pH раствора корни усваивают только ${Math.round(getUptake(tankPH) * 100)}% питания`,
          recommendation: doserAdvice ?? `Добавьте в бак ${tankPH > 6 ? 'PH-' : 'PH+'}`,
          requiredLevel: 5,
        }));
      }

      // ---- 5. Причины (уровень 8) ----
      if (ideal && level >= 8) {
        if (plant.humidity > getMoldHumidity(ideal) && plant.stage === PlantStage.FLOWERING) {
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
        if (plant.humidity > getMoldHumidity(ideal) - 5 && plant.humidity <= getMoldHumidity(ideal) && plant.temperature < SIMULATION.diseases.triggerTempMax && plant.stage === PlantStage.VEGETATIVE) {
          problems.push({
            plantId: plant.plantId,
            plantName,
            type: 'environment',
            severity: 'medium',
            message: 'Сыровато: если влажность вырастет ещё, в цветении появится фитофтора',
            recommendation: 'Проветрите бокс до цветения',
            requiredLevel: 12,
          });
        }
      }

      // ---- 7. Детальный анализ (уровень 20) ----
      if (level >= 20 && plant.stage !== 'seed' && Math.min(plant.nitrogen, plant.phosphorus, plant.potassium) < NPK_ENOUGH - NPK_SPARE) {
        problems.push({
          plantId: plant.plantId,
          plantName,
          type: 'deficiency',
          severity: 'low',
          message: `${plantName}: N ${Math.round(plant.nitrogen)}, P ${Math.round(plant.phosphorus)}, K ${Math.round(plant.potassium)}`,
          recommendation: `Держите N, P и K не ниже ${NPK_ENOUGH} для максимального урожая`,
          requiredLevel: 20,
        });
      }
    }

    // Сортировка: сначала высокий приоритет, потом по уровню
    const sorted = problems.sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      if (order[a.severity] !== order[b.severity]) return order[a.severity] - order[b.severity];
      return a.requiredLevel - b.requiredLevel;
    });

    // Воздух общий: одну и ту же беду не повторяем для каждого растения
    const count = new Map<string, number>();
    const getKey = (p: PlantProblem) => `${p.message}|${p.recommendation}`;
    for (const p of sorted) count.set(getKey(p), (count.get(getKey(p)) ?? 0) + 1);
    const unique = sorted
      .filter((p, i) => sorted.findIndex((other) => getKey(other) === getKey(p)) === i)
      .map((p) => (count.get(getKey(p))! > 1 ? { ...p, message: `${p.message}, растений: ${count.get(getKey(p))}` } : p));
    const visible = unique.filter(p => p.requiredLevel <= level);
    const hidden = unique.filter(p => p.requiredLevel > level);

    const recommendations = Array.from(new Set(visible.map(p => p.recommendation)));

    return {
      problems: unique,
      visibleProblems: visible,
      recommendations,
      totalProblems: unique.length,
      visibleProblemsCount: visible.length,
      hiddenProblemsCount: hidden.length,
      hasProblems: visible.length > 0,
      nextLevel: level + 1,
      problemsAtNextLevel: unique.filter(p => p.requiredLevel === level + 1).length,
    };
  }, [doserAdvice, plants, level, autoClimateActive, labBook, labRescued, practice, labCases, exams]);
};