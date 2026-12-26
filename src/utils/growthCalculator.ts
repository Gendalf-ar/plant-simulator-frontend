// src/utils/growthCalculator.ts
import type { PlantState, PlantStage } from '../types/plant';
import { PlantStage as PlantStageEnum } from '../types/plant';
import type { Ventilation, Cooler, CO2Generator, VariableExhaust, Humidifier, Substrate, Pot } from '../types/equipment';
import { IDEAL_CONDITIONS, DAY_DURATION_SECONDS } from './constants';
import { SIMULATION } from '../config/simulation';
import { isLightCurrentlyOn } from './lighting';
import { applyWatering } from './watering';
import { npkLevelScore, rangeScore } from './conditions';
import { getGrowthSpeed } from './growthTime';
import { getClimateTargets } from './climateTargets';
import { isAsleep, isRipe } from './plantNeeds';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { useGameStore } from '../store/gameStore';
import { getBoost } from './boosters';
import { findStrain } from '../config/seeds/registry';
import { getOutdoorTemperature, getWeather } from './weather';

// ========== ДОСТУП К ПАРАМЕТРАМ СИМУЛЯЦИИ ==========
const dailyDrain = SIMULATION.dailyDrain;
const climate = SIMULATION.climate;
const equipment = SIMULATION.equipment;
const diseases = SIMULATION.diseases;
const stages = SIMULATION.stages;
const absence = SIMULATION.absence;
const baseBoxVolume = SIMULATION.baseBoxVolume;

// ========== КОЭФФИЦИЕНТЫ ИСПАРЕНИЯ ПО СТАДИЯМ ==========
const evaporationFactorByStage: Record<PlantStage, number> = {
  [PlantStageEnum.SEED]: 0.05,
  [PlantStageEnum.SPROUT]: 0.3,
  [PlantStageEnum.VEGETATIVE]: 0.7,
  [PlantStageEnum.FLOWERING]: 1.0,
  [PlantStageEnum.FRUITING]: 1.0,
};

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========
export const updatePlants = (plants: PlantState[]): PlantState[] => {
  // ---- Получаем состояние игры ----
  const { selectedEquipment, inventory, season, day, climate: climateState } = useGameStore.getState();

  // ---- 1. Базовый климат (из хранилища или начальные значения) ----
  let commonTemp = climateState?.temperature ?? 25;
  let commonHumidity = climateState?.humidity ?? 60;
  let commonCo2 = climateState?.co2 ?? 400;

  // ---- 2. Параметры бокса ----
  const boxId = selectedEquipment.boxId;
  let boxVolume = baseBoxVolume;
  let boxInsulation = 0.5;
  let boxProtection = 0;
  if (boxId) {
    const box = EQUIPMENT_SHOP.boxes.find(b => b.id === boxId);
    if (box) {
      boxVolume = box.volume || baseBoxVolume;
      boxInsulation = box.insulation || 0.5;
      boxProtection = box.protection || 0;
    }
  }
  const volumeFactor = baseBoxVolume / boxVolume;
  const protectionFactor = 1 - (boxProtection / 100) * 0.5;
  const driftFactor = (1 - boxInsulation) * protectionFactor;

  const targets = getClimateTargets(selectedEquipment, plants.filter((p) => p.plantId !== 'virtual'));

  // ---- 3. Внешняя температура и кондиционер ----
  const weather = getWeather(season, day);
  const now = new Date();
  const hour = now.getHours();
  const baseExternalTemp = getOutdoorTemperature(season, day, hour);
  useGameStore.getState().setBaseExternalTemperature(baseExternalTemp);

  let roomTemp = useGameStore.getState().externalTemperature;
  if (roomTemp === undefined || roomTemp === null || isNaN(roomTemp)) {
    roomTemp = baseExternalTemp;
  }

  const coolerId = selectedEquipment.coolerId;
  const coolerMode = selectedEquipment.coolerMode ?? 'on';
  if (coolerId && coolerMode === 'on') {
    const coolerItem = inventory.find(item => item.id === coolerId && item.type === 'equipment');
    if (coolerItem && coolerItem.equipment && 'coolingPower' in coolerItem.equipment) {
      const cooler = coolerItem.equipment as Cooler;
      const target = (targets.isAuto ? targets.temperature : null) ?? selectedEquipment.coolerTargetTemp ?? 25;
      const diff = roomTemp - target;
      if (diff > 0) {
        const coolingRate = cooler.coolingPower * 0.015;
        const delta = Math.min(diff, coolingRate);
        roomTemp = roomTemp - delta;
      } else if (cooler.heats) {
        roomTemp = Math.min(target, roomTemp + cooler.coolingPower * 0.015);
      }
    }
  }

  const roomDrift = (baseExternalTemp - roomTemp) * climate.roomDriftToOutside * driftFactor * volumeFactor;
  roomTemp = roomTemp + roomDrift;
  roomTemp = Math.max(-5, Math.min(45, roomTemp));
  useGameStore.getState().setExternalTemperature(roomTemp);

  // ---- 4. Состояние света ----
  const lightOn = isLightCurrentlyOn(selectedEquipment);
  const lightId = selectedEquipment.lightId;

  // ---- 5. Получение настроек оборудования ----
  const exhaustId = selectedEquipment.exhaustId;
  const fanId = selectedEquipment.fanId;
  const co2GeneratorId = selectedEquipment.co2GeneratorId;
  const timerId = selectedEquipment.timerId;
  const variableExhaustId = selectedEquipment.variableExhaustId;
  const climateControllerId = selectedEquipment.climateControllerId;
  const humidifierId = selectedEquipment.humidifierId;
  const targetTemperature = targets.temperature;
  const targetHumidity = targets.humidity;
  const targetCo2 = targets.co2;
  const exhaustManualSpeed = selectedEquipment.exhaustManualSpeed ?? null;
  const co2Remaining = selectedEquipment.co2Remaining ?? 0;
  const autoWaterMode = selectedEquipment.autoWaterMode || 'timer';
  const autoWaterInterval = selectedEquipment.autoWaterInterval || 3600;
  const autoWaterThreshold = selectedEquipment.autoWaterThreshold || 40;
  const autoWaterId = selectedEquipment.autoWaterId;
  const sensorSubstrateId = selectedEquipment.sensorSubstrateId;
  const autoFertilizerId = selectedEquipment.autoFertilizerId;
  const autoFertilizerEnabled = selectedEquipment.autoFertilizerEnabled ?? false;
  const targetN = selectedEquipment.autoFertilizerTargetN ?? 50;
  const targetP = selectedEquipment.autoFertilizerTargetP ?? 50;
  const targetK = selectedEquipment.autoFertilizerTargetK ?? 50;
  const targetPH = selectedEquipment.targetPH;
  const co2Mode = selectedEquipment.co2Mode ?? 'auto';
  const exhaustMode = selectedEquipment.exhaustMode ?? 'auto';
  const autoWaterEnabled = selectedEquipment.autoWaterEnabled ?? true;
  const humidifierMode = selectedEquipment.humidifierMode ?? 'auto';

  const hasTempSensor = !!selectedEquipment.sensorTempId;
  const hasHumiditySensor = !!selectedEquipment.sensorHumidityId;
  const hasCo2Sensor = !!selectedEquipment.sensorCo2Id;
  const hasSubstrateSensor = !!sensorSubstrateId;

  // ---- 6. UV/IR параметры ----
  const uvEnabled = selectedEquipment.uvEnabled ?? false;
  const irEnabled = selectedEquipment.irEnabled ?? false;
  const uvIntensity = selectedEquipment.uvIntensity ?? 0;
  const irIntensity = selectedEquipment.irIntensity ?? 0;

  // ---- 7. Влияние лампы на температуру ----
  let lightHeat = 0;
  if (lightId && lightOn) {
    const light = EQUIPMENT_SHOP.lights.find((l) => l.id === lightId);
    if (light) {
      const dimLevel = selectedEquipment.lightDimLevel ?? 100;
      const dimFactor = dimLevel / 100;
      lightHeat = light.heatOutput * dimFactor;
    }
  }

  if (lightId && lightOn && irEnabled) {
    const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
    if (light && light.hasIR && light.irIntensity && light.irIntensity > 0) {
      const factor = Math.min(1, irIntensity / light.irIntensity);
      const extraHeat = factor * 0.02;
      lightHeat += extraHeat;
    }
  }

  // ---- 8. Влияние вентиляции ----
  let exhaustEffectHumidity = 0, exhaustEffectTemp = 0, exhaustEffectCO2 = 0;
  let fanEffectHumidity = 0, fanEffectTemp = 0;
  if (exhaustId) {
    const invItem = inventory.find((item) => item.id === exhaustId && item.type === 'equipment');
    if (invItem && invItem.equipment && 'type' in invItem.equipment) {
      const vent = invItem.equipment as Ventilation;
      const powerFactor = vent.power / 100;
      if (vent.type === 'exhaust') {
        exhaustEffectHumidity = equipment.exhaustHumidityImpact * powerFactor;
        exhaustEffectTemp = equipment.exhaustTempImpact * powerFactor;
        exhaustEffectCO2 = equipment.exhaustCo2Impact * powerFactor;
      }
    }
  }
  if (fanId) {
    const invItem = inventory.find((item) => item.id === fanId && item.type === 'equipment');
    if (invItem && invItem.equipment && 'type' in invItem.equipment) {
      const vent = invItem.equipment as Ventilation;
      const powerFactor = vent.power / 100;
      if (vent.type === 'fan') {
        fanEffectHumidity = equipment.fanHumidityImpact * powerFactor;
        fanEffectTemp = equipment.fanTempImpact * powerFactor;
      }
    }
  }

  // ---- 9. Регулируемая вытяжка ----
  let varExhaustEffectHumidity = 0, varExhaustEffectTemp = 0, varExhaustEffectCO2 = 0;
  let varExhaustPower = 0;
  let exhaustPowerPercent: number | null = null;

  if (variableExhaustId && exhaustMode !== 'off') {
    const invItem = inventory.find((item) => item.id === variableExhaustId);
    if (invItem && invItem.equipment && 'minPower' in invItem.equipment) {
      const vent = invItem.equipment as VariableExhaust;
      let targetPower = vent.maxPower;
      if (exhaustMode === 'on') {
        if (exhaustManualSpeed !== null) {
          const ratio = Math.max(0, Math.min(1, exhaustManualSpeed / 100));
          targetPower = vent.minPower + (vent.maxPower - vent.minPower) * ratio;
        } else {
          targetPower = vent.maxPower;
        }
      } else {
        if (climateControllerId && hasTempSensor) {
          let powerFromTemp = 0;
          if (targetTemperature !== null) {
            const tempDiff = commonTemp - targetTemperature;
            if (tempDiff > 0) {
              const ratio = Math.min(1, tempDiff / 10);
              powerFromTemp = ratio;
            }
          }
          let powerFromHum = 0;
          if (hasHumiditySensor && targetHumidity !== null) {
            const humDiff = commonHumidity - targetHumidity;
            if (humDiff > 0) {
              const ratio = Math.min(1, humDiff / 50);
              powerFromHum = ratio;
            }
          }
          let combinedRatio = Math.max(powerFromTemp, powerFromHum);
          combinedRatio = Math.max(0.1, combinedRatio);
          targetPower = vent.minPower + (vent.maxPower - vent.minPower) * combinedRatio;
        } else {
          targetPower = vent.maxPower;
        }
      }
      varExhaustPower = Math.min(vent.maxPower, Math.max(vent.minPower, targetPower));
      const powerPercent = Math.round(((varExhaustPower - vent.minPower) / (vent.maxPower - vent.minPower)) * 100);
      exhaustPowerPercent = Math.max(0, Math.min(100, powerPercent));
      const powerFactor = varExhaustPower / 100;
      varExhaustEffectHumidity = equipment.varExhaustHumidityImpactPer100 * powerFactor;
      varExhaustEffectTemp = equipment.varExhaustTempImpactPer100 * powerFactor;
      varExhaustEffectCO2 = equipment.varExhaustCo2ImpactPer100 * powerFactor;
    }
  }

  if (exhaustPowerPercent !== null) {
    useGameStore.setState((state) => ({
      selectedEquipment: {
        ...state.selectedEquipment,
        exhaustCurrentPower: exhaustPowerPercent,
      }
    }));
  } else if (variableExhaustId && exhaustMode === 'off') {
    useGameStore.setState((state) => ({
      selectedEquipment: {
        ...state.selectedEquipment,
        exhaustCurrentPower: 0,
      }
    }));
  } else {
    useGameStore.setState((state) => ({
      selectedEquipment: {
        ...state.selectedEquipment,
        exhaustCurrentPower: null,
      }
    }));
  }

  const totalHumidityEffect = exhaustEffectHumidity + fanEffectHumidity + varExhaustEffectHumidity;
  const totalTempEffect = exhaustEffectTemp + fanEffectTemp + varExhaustEffectTemp;
  const totalCO2Effect = exhaustEffectCO2 + varExhaustEffectCO2;

  // ---- 10. Увлажнитель (используем selectedEquipment.humidifierWater) ----
  let humidifierEffect = 0;
  let newHumidifierWater = selectedEquipment.humidifierWater ?? 0;
  let shouldHumidifierRun = false;
  if (humidifierId && humidifierMode !== 'off') {
    if (humidifierMode === 'on') {
      if (newHumidifierWater > 0) shouldHumidifierRun = true;
    } else {
      if (climateControllerId && hasHumiditySensor && targetHumidity !== null) {
        if (commonHumidity < targetHumidity && newHumidifierWater > 0) shouldHumidifierRun = true;
      }
    }
  }
  if (shouldHumidifierRun && newHumidifierWater > 0) {
    const invItem = inventory.find((item) => item.id === humidifierId && item.type === 'equipment');
    if (invItem && invItem.equipment && 'evaporationRate' in invItem.equipment) {
      const humid = invItem.equipment as Humidifier;
      let ratio = 1;
      if (humidifierMode === 'auto' && targetHumidity !== null) {
        const diff = targetHumidity - commonHumidity;
        const maxDiff = 30;
        ratio = Math.min(1, diff / maxDiff);
        if (ratio < 0.01) ratio = 0;
      }
      const evaporationPerSecond = (humid.evaporationRate / 3600) * ratio;
      const waterUsedPerSec = evaporationPerSecond;
      if (waterUsedPerSec <= newHumidifierWater) {
        newHumidifierWater = newHumidifierWater - waterUsedPerSec;
        const actualBoxVolume = boxVolume > 0 ? boxVolume : baseBoxVolume;
        const humidityIncreasePerLiter = 100 / actualBoxVolume;
        const scaleFactor = 1000;
        const rawEffect = waterUsedPerSec * humidityIncreasePerLiter * scaleFactor;
        const maxEffectPerSecond = 2;
        humidifierEffect = Math.min(maxEffectPerSecond, rawEffect);
      } else {
        humidifierEffect = 0;
        newHumidifierWater = 0;
      }
    }
  }

  // Обновляем selectedEquipment.humidifierWater
  useGameStore.setState((state) => ({
    selectedEquipment: {
      ...state.selectedEquipment,
      humidifierWater: newHumidifierWater,
    }
  }));

  // ---- 11. CO₂ генератор ----
  let co2Boost = 0;
  let newCo2Remaining = co2Remaining;
  if (co2GeneratorId && co2Mode !== 'off') {
    const invItem = inventory.find((item) => item.id === co2GeneratorId && item.type === 'equipment');
    if (invItem && invItem.equipment && 'co2Boost' in invItem.equipment) {
      const gen = invItem.equipment as CO2Generator;
      let shouldRun = false;
      if (co2Mode === 'on') {
        if (newCo2Remaining > 0) shouldRun = true;
      } else {
        if (hasCo2Sensor && climateControllerId && targetCo2 !== null) {
          if (commonCo2 < targetCo2 && newCo2Remaining > 0) shouldRun = true;
        } else {
          if (newCo2Remaining > 0) shouldRun = true;
        }
      }
      if (shouldRun) {
        co2Boost = gen.co2Boost;
        const drain = 1 / 3600;
        newCo2Remaining = Math.max(0, newCo2Remaining - drain);
      }
    }
  }

  // ---- 12. Влияние растений (если есть) ----
  let totalEvaporation = 0;
  let totalCO2Consumption = 0;
  let totalCO2Release = 0;
  const realPlants = plants.filter(p => p.plantId !== 'virtual');
  for (const p of realPlants) {
    const stageEvapFactor = evaporationFactorByStage[p.stage] || 1;
    const evap = climate.evaporationRate * (p.waterLevel / 100) * stageEvapFactor;
    totalEvaporation += evap;

    const baseConsumption = climate.co2BaseConsumption * (p.stage === PlantStageEnum.FLOWERING || p.stage === PlantStageEnum.FRUITING ? 1.2 : 1.0);
    if (lightOn) {
      totalCO2Consumption += baseConsumption;
    } else {
      totalCO2Consumption += baseConsumption * climate.co2NightConsumptionFactor;
      totalCO2Release += climate.co2NightRelease;
    }
  }

  // ---- 13. Расчёт климата ----
  let newCommonTemp = commonTemp
    + (roomTemp - commonTemp) * climate.tempDriftToRoom * driftFactor * volumeFactor
    + lightHeat * 0.02 * volumeFactor
    - totalTempEffect * volumeFactor;

  let newCommonHumidity = commonHumidity
    + (weather.humidity - commonHumidity) * climate.humidityDriftToOutside * driftFactor * volumeFactor
    - climate.humidityDrainPerSecond * volumeFactor
    - totalHumidityEffect * volumeFactor
    + totalEvaporation * volumeFactor
    + humidifierEffect * volumeFactor;
  newCommonHumidity = Math.max(0, Math.min(100, newCommonHumidity));

  let newCommonCo2 = commonCo2
    - totalCO2Consumption * volumeFactor
    + totalCO2Release * volumeFactor
    - totalCO2Effect * volumeFactor
    + co2Boost * volumeFactor;
  newCommonCo2 = Math.max(300, Math.min(1500, newCommonCo2));

  // ---- 14. Сохраняем климат в gameStore ----
  useGameStore.setState({
    climate: {
      temperature: newCommonTemp,
      humidity: newCommonHumidity,
      co2: newCommonCo2,
    }
  });

  // ---- 15. Обновляем co2Remaining ----
  if (newCo2Remaining !== co2Remaining) {
    useGameStore.setState((state) => ({
      selectedEquipment: {
        ...state.selectedEquipment,
        co2Remaining: newCo2Remaining,
      }
    }));
  }

  // ---- 16. Если растений нет, дальше не идём ----
  if (realPlants.length === 0) {
    return plants;
  }

  // ---- 16а. Бак с подводкой сам набирает воду, когда она кончается ----
  const { tankWater: waterLeft, tankCapacity } = useGameStore.getState().selectedEquipment;
  if (autoWaterId && autoWaterEnabled && waterLeft < tankCapacity * 0.2 && EQUIPMENT_SHOP.automations.find((a) => a.id === autoWaterId)?.autoRefill) {
    useGameStore.getState().refillTank();
  }

  // ---- 17. Автодозатор удобрений и pH (только если есть растения) ----
  if (autoFertilizerId && autoFertilizerEnabled) {
    const tankWater = useGameStore.getState().selectedEquipment.tankWater ?? 0;
    const tankNPK = useGameStore.getState().selectedEquipment.tankNPK || { n: 0, p: 0, k: 0 };
    
    if (tankWater > 0) {
      let hasFlowering = false;
      for (const p of realPlants) {
        if (p.stage === PlantStageEnum.FLOWERING || p.stage === PlantStageEnum.FRUITING) {
          hasFlowering = true;
          break;
        }
      }
      const targetType = hasFlowering ? 'bloom' : 'veg';
      
      const inventoryItems = useGameStore.getState().inventory;
      const availableFertilizers = inventoryItems.filter(item => 
        item.type === 'fertilizer' && item.quantity > 0
      );
      
      let bestFertilizer = null;
      let bestTier = -1;
      let bestConfig = null;
      for (const invItem of availableFertilizers) {
        const config = EQUIPMENT_SHOP.fertilizers.find(f => f.id === invItem.id);
        if (config && config.type === targetType && config.tier > bestTier) {
          bestTier = config.tier;
          bestFertilizer = invItem;
          bestConfig = config;
        }
      }
      if (!bestFertilizer) {
        for (const invItem of availableFertilizers) {
          const config = EQUIPMENT_SHOP.fertilizers.find(f => f.id === invItem.id);
          if (config && config.tier > bestTier) {
            bestTier = config.tier;
            bestFertilizer = invItem;
            bestConfig = config;
          }
        }
      }
      
      if (bestFertilizer && bestConfig) {
        const missingN = Math.max(0, (targetN - tankNPK.n) * tankWater);
        const missingP = Math.max(0, (targetP - tankNPK.p) * tankWater);
        const missingK = Math.max(0, (targetK - tankNPK.k) * tankWater);
        
        const neededMlN = missingN / (10 * bestConfig.npkPercent.n);
        const neededMlP = missingP / (10 * bestConfig.npkPercent.p);
        const neededMlK = missingK / (10 * bestConfig.npkPercent.k);
        let neededMl = Math.max(neededMlN, neededMlP, neededMlK);
        
        const maxMlPerTick = 5;
        const actualMl = Math.min(neededMl, maxMlPerTick, bestFertilizer.quantity);
        
        if (actualMl > 0 && bestFertilizer.quantity >= actualMl) {
          useGameStore.getState().addFertilizerToTank(bestFertilizer.id, actualMl);
          console.log(`[Дозатор] Добавлено ${actualMl.toFixed(1)} мл ${bestConfig.name} в бак для коррекции NPK (не хватало N=${missingN.toFixed(1)} мг, P=${missingP.toFixed(1)} мг, K=${missingK.toFixed(1)} мг)`);
        }
      }
    } else {
      console.log('[Дозатор] Бак пуст, автодозатор не активен');
    }
  }

  if (autoFertilizerId && autoFertilizerEnabled && targetPH !== null && targetPH !== undefined) {
    const tankWater = useGameStore.getState().selectedEquipment.tankWater ?? 0;
    const currentPH = useGameStore.getState().selectedEquipment.tankPH ?? 7.0;
    
    if (tankWater > 0) {
      const diff = targetPH - currentPH;
      const tolerance = 0.1;
      
      if (Math.abs(diff) > tolerance) {
        const needUp = diff > 0;
        const adjusterType = needUp ? 'up' : 'down';
        
        const inventoryItems = useGameStore.getState().inventory;
        const availableAdjusters = inventoryItems.filter(item => 
          item.type === 'phAdjuster' && item.quantity > 0
        );
        
        let bestAdjuster = null;
        let bestStrength = 0;
        let bestConfig = null;
        for (const invItem of availableAdjusters) {
          const config = EQUIPMENT_SHOP.phAdjusters.find(p => p.id === invItem.id);
          if (config && config.type === adjusterType && config.strength > bestStrength) {
            bestStrength = config.strength;
            bestAdjuster = invItem;
            bestConfig = config;
          }
        }
        
        if (bestAdjuster && bestConfig) {
          const neededMl = Math.abs(diff) / bestConfig.strength;
          const maxMlPerTick = 5;
          const actualMl = Math.min(neededMl, maxMlPerTick, bestAdjuster.quantity);
          
          if (actualMl > 0 && bestAdjuster.quantity >= actualMl) {
            useGameStore.getState().addPHAdjuster(bestAdjuster.id, actualMl);
            console.log(`[Дозатор pH] Добавлено ${actualMl.toFixed(1)} мл ${bestConfig.name} для коррекции pH (цель ${targetPH}, текущий ${currentPH.toFixed(1)})`);
          } else {
            console.warn(`[Дозатор pH] Недостаточно регулятора ${bestConfig.name}. Нужно ${neededMl.toFixed(1)} мл, доступно ${bestAdjuster.quantity} мл`);
          }
        } else {
          console.warn(`[Дозатор pH] Нет подходящего pH-регулятора (${adjusterType}) в инвентаре`);
        }
      }
    } else {
      console.log('[Дозатор pH] Бак пуст, автодозатор pH не активен');
    }
  }

  // ---- 18. Обновление растений (если есть) ----
  const { healthBonus, nutritionBonus } = useGameStore.getState().getEquipmentBonus();
  const waterFloor = autoWaterId && autoWaterEnabled ? absence.automatedFloor : absence.waterFloor;
  const nutritionFloor = autoFertilizerId && autoFertilizerEnabled ? absence.automatedFloor : absence.nutritionFloor;
  const updatedPlants = plants.map((plant) => {
    if (plant.plantId === 'virtual') {
      return {
        ...plant,
        temperature: newCommonTemp,
        humidity: newCommonHumidity,
        co2: newCommonCo2,
      };
    }

    const strain = findStrain(plant.strainId);
    if (!strain) return plant;

    // Возраст накапливается по тикам, чтобы смена оборудования влияла только на будущий рост.
    // Для старых сохранений начинаем с фактического времени после посадки.
    const nowMs = Date.now();
    const msPerDay = DAY_DURATION_SECONDS * 1000;
    const growthSpeed = isAsleep(plant) ? 0 : getGrowthSpeed(plant);
    const sinceLastUpdate = Math.max(0, nowMs - (plant.lastGrowthUpdate ?? nowMs));
    const elapsedDays = (plant.growthDays ?? (nowMs - plant.plantedAt) / msPerDay)
      + (sinceLastUpdate / msPerDay) * growthSpeed;

    const seedDuration = plant.seedDurationDays ?? (1 + Math.floor(Math.random() * 3));
    const sproutDuration = plant.sproutDurationDays ?? stages.defaultSproutDuration;
    const vegDuration = plant.vegDurationDays ?? strain.autoflowerTransitionDays;
    const floweringDuration = plant.floweringDurationDays ?? stages.defaultFloweringDuration;
    const fruitingDuration = plant.fruitingDurationDays ?? stages.defaultFruitingDuration;

    let currentStage = plant.stage;
    let seedElapsed = plant.seedElapsedDays;
    let sproutElapsed = plant.sproutElapsedDays;
    let daysInVeg = plant.daysInVeg;
    let daysInFlowering = plant.daysInFlowering;
    let daysInFruiting = plant.daysInFruiting;
    let floweringTriggerDay = plant.floweringTriggerDay;
    let progress = 0;

    const isPhotoperiod = plant.isPhotoperiod;
    // Полночь – это час 0, поэтому проверяем только на отсутствие значения
    const currentPhotoperiod =
      ((selectedEquipment.timerOffHour ?? 20) - (selectedEquipment.timerOnHour ?? 8) + 24) % 24 || 24;
    const isFloweringLight = currentPhotoperiod <= 12;

    const minVegDays = strain.minVegDaysForFlowering ?? stages.defaultMinVegDaysForFlowering;

    if (isPhotoperiod && isFloweringLight && floweringTriggerDay === null) {
      if (elapsedDays >= minVegDays) {
        floweringTriggerDay = elapsedDays;
      } else {
        floweringTriggerDay = null;
      }
    }
    if (isPhotoperiod && !isFloweringLight) {
      floweringTriggerDay = null;
    }

    let daysSincePlanting = elapsedDays;

    if (daysSincePlanting < seedDuration) {
      currentStage = PlantStageEnum.SEED;
      seedElapsed = daysSincePlanting;
      progress = (seedElapsed / seedDuration) * 100;
    }
    else if (daysSincePlanting < seedDuration + sproutDuration) {
      currentStage = PlantStageEnum.SPROUT;
      sproutElapsed = daysSincePlanting - seedDuration;
      progress = (sproutElapsed / sproutDuration) * 100;
    }
    else {
      const vegStart = seedDuration + sproutDuration;
      const vegElapsed = daysSincePlanting - vegStart;
      daysInVeg = vegElapsed;

      if (!isPhotoperiod) {
        const maxVeg = vegDuration ?? stages.defaultVegDurationAuto;
        if (vegElapsed < maxVeg) {
          currentStage = PlantStageEnum.VEGETATIVE;
          progress = (vegElapsed / maxVeg) * 100;
        } else {
          const flowerStart = vegStart + maxVeg;
          const flowerElapsed = daysSincePlanting - flowerStart;
          if (flowerElapsed < floweringDuration) {
            currentStage = PlantStageEnum.FLOWERING;
            daysInFlowering = flowerElapsed;
            progress = (flowerElapsed / floweringDuration) * 100;
          } else {
            const fruitStart = flowerStart + floweringDuration;
            const fruitElapsed = daysSincePlanting - fruitStart;
            if (fruitElapsed < fruitingDuration) {
              currentStage = PlantStageEnum.FRUITING;
              daysInFruiting = fruitElapsed;
              progress = (fruitElapsed / fruitingDuration) * 100;
            } else {
              currentStage = PlantStageEnum.FRUITING;
              daysInFruiting = fruitingDuration;
              progress = 100;
            }
          }
        }
      } else {
        if (isPhotoperiod && floweringTriggerDay !== null) {
          const delayDays = 2;
          if (elapsedDays - floweringTriggerDay >= delayDays) {
            const flowerStart = floweringTriggerDay + delayDays;
            const flowerElapsed = daysSincePlanting - flowerStart;
            if (flowerElapsed < floweringDuration) {
              currentStage = PlantStageEnum.FLOWERING;
              daysInFlowering = flowerElapsed;
              progress = (flowerElapsed / floweringDuration) * 100;
            } else {
              const fruitStart = flowerStart + floweringDuration;
              const fruitElapsed = daysSincePlanting - fruitStart;
              if (fruitElapsed < fruitingDuration) {
                currentStage = PlantStageEnum.FRUITING;
                daysInFruiting = fruitElapsed;
                progress = (fruitElapsed / fruitingDuration) * 100;
              } else {
                currentStage = PlantStageEnum.FRUITING;
                daysInFruiting = fruitingDuration;
                progress = 100;
              }
            }
          } else {
            currentStage = PlantStageEnum.VEGETATIVE;
            progress = Math.min(100, (vegElapsed / 30) * 100);
          }
        } else {
          currentStage = PlantStageEnum.VEGETATIVE;
          progress = Math.min(100, (vegElapsed / 30) * 100);
        }
      }
    }

    const stageMultiplier = {
      [PlantStageEnum.SEED]: { water: 0.05, nutrition: 0, npk: 0 },
      [PlantStageEnum.SPROUT]: { water: 0.3, nutrition: 0.3, npk: 0.3 },
      [PlantStageEnum.VEGETATIVE]: { water: 0.7, nutrition: 0.7, npk: 0.7 },
      [PlantStageEnum.FLOWERING]: { water: 1.0, nutrition: 1.0, npk: 1.0 },
      [PlantStageEnum.FRUITING]: { water: 1.0, nutrition: 0.8, npk: 0.8 },
    }[currentStage] || { water: 0.5, nutrition: 0.5, npk: 0.5 };

    const substrateId = plant.substrateId;
    const substrateItem = substrateId ? inventory.find(i => i.id === substrateId && i.type === 'equipment') : null;
    const substrate = substrateItem?.equipment as Substrate | null;

    const potId = plant.potId;
    const potItem = potId ? inventory.find(i => i.id === potId) : null;
    const pot = potItem?.equipment as Pot | null;

    const waterRetentionFactor = substrate ? 1 / substrate.waterRetention : 1;
    const volumeFactorForPot = pot ? 1 / (pot.volumeMultiplier || 1) : 1;
    const combinedWaterFactor = waterRetentionFactor * volumeFactorForPot;

    const cec = substrate?.cec ?? 20;
    const cecNormalized = cec / 20;
    const npkRetentionFactor = 1 / cecNormalized;

    const daySeconds = DAY_DURATION_SECONDS;
    const appetite = strain.appetite ?? 1;
    // Чем лучше утеплён бокс, тем слабее погода влияет на почву
    const weatherDrying = 1 + (weather.drying - 1) * (1 - boxInsulation);
    const baseWaterDrain = (dailyDrain.water / daySeconds) * stageMultiplier.water * appetite * weatherDrying;
    const baseNPKDrain = (dailyDrain.npk / daySeconds) * stageMultiplier.npk * appetite;
    const baseNutritionDrain = (dailyDrain.nutrition / daySeconds) * stageMultiplier.nutrition * appetite;

    const effectiveWaterDrain = baseWaterDrain * combinedWaterFactor;
    const thrift = 1 - getBoost(plant, 'organic');
    const effectiveNPKDrain = baseNPKDrain * npkRetentionFactor * thrift;
    // Питательный субстрат сам кормит растение: 1 – обычный расход
    const effectiveNutritionDrain = (baseNutritionDrain / (0.5 + 0.5 * nutritionBonus)) * thrift;

    // Спелое растение ждёт хозяина и ничего не тратит
    const ripe = isRipe(plant);
    const seconds = ripe ? 0 : sinceLastUpdate / 1000;
    const away = seconds > absence.afterSeconds;
    const drain = (level: number, perSecond: number, floor: number) =>
      Math.max(away ? Math.min(level, floor) : 0, level - perSecond * seconds);

    let newWater = drain(plant.waterLevel, effectiveWaterDrain, waterFloor);
    let newNutrition = drain(plant.nutrition, effectiveNutritionDrain, nutritionFloor);
    let newNitrogen = drain(plant.nitrogen, effectiveNPKDrain, nutritionFloor);
    let newPhosphorus = drain(plant.phosphorus, effectiveNPKDrain, nutritionFloor);
    let newPotassium = drain(plant.potassium, effectiveNPKDrain, nutritionFloor);

    // ---- Автополив ----
    let newLastAutoWaterTime = plant.lastAutoWaterTime || 0;
    if (autoWaterId && autoWaterEnabled) {
      const nowSec = Date.now() / 1000;
      let shouldWater = false;
      if (autoWaterMode === 'timer') {
        // Влажную почву не заливаем, чтобы не тратить бак впустую
        if (nowSec - newLastAutoWaterTime >= autoWaterInterval && plant.waterLevel < 80) {
          shouldWater = true;
        }
      } else if (autoWaterMode === 'sensor') {
        if (hasSubstrateSensor && plant.waterLevel < autoWaterThreshold) {
          shouldWater = true;
        }
      }

      if (shouldWater) {
        const potId = plant.potId;
        const potItem = potId ? inventory.find(i => i.id === potId) : null;
        const pot = potItem?.equipment as any;
        const baseVolume = 0.5;
        const volumeMultiplier = pot?.volumeMultiplier ?? 1;
        const waterVolume = baseVolume * volumeMultiplier;

        const tankNPK = useGameStore.getState().selectedEquipment.tankNPK || { n: 0, p: 0, k: 0 };
        const tankHasWater = useGameStore.getState().useWaterFromTank(waterVolume);
        if (tankHasWater) {
          const fed = applyWatering({
            waterLevel: newWater,
            nutrition: newNutrition,
            nitrogen: newNitrogen,
            phosphorus: newPhosphorus,
            potassium: newPotassium,
          }, waterVolume, tankNPK);
          newWater = fed.waterLevel;
          newNutrition = fed.nutrition;
          newNitrogen = fed.nitrogen;
          newPhosphorus = fed.phosphorus;
          newPotassium = fed.potassium;
          newLastAutoWaterTime = nowSec;
          console.log(`[Автополив] ✅ Растение ${plant.plantId} (${plant.strainId}) полито из бака. Объём: ${waterVolume.toFixed(1)} л`);
        } else {
          console.warn(`[Автополив] ❌ Недостаточно воды в баке для растения ${plant.plantId} (нужно ${waterVolume.toFixed(1)} л)`);
        }
      }
    }

    const substrateMoisture = newWater;

    // ---- Болезни ----
    let diseasesList = [...plant.diseases];
    const isProtected = (disease: string) => elapsedDays < (plant.diseaseProtection?.[disease] ?? 0);
    const isFloweringOrFruiting = currentStage === PlantStageEnum.FLOWERING || currentStage === PlantStageEnum.FRUITING;
    if (newCommonHumidity > diseases.triggerHumidity && newCommonTemp < diseases.triggerTempMax && isFloweringOrFruiting && !isProtected('phytophthora')) {
      if (!diseasesList.includes('phytophthora')) diseasesList.push('phytophthora');
    } else {
      diseasesList = diseasesList.filter(d => d !== 'phytophthora');
    }
    if (plant.health < diseases.triggerHealth && newCommonHumidity < diseases.triggerHumidityLow && currentStage !== PlantStageEnum.SEED && !isProtected('aphids')) {
      if (!diseasesList.includes('aphids')) diseasesList.push('aphids');
    } else {
      diseasesList = diseasesList.filter(d => d !== 'aphids');
    }
    let diseaseHealthDrain = 0;
    if (diseasesList.includes('phytophthora')) diseaseHealthDrain += diseases.drainPhytophthora;
    if (diseasesList.includes('aphids')) diseaseHealthDrain += diseases.drainAphids;

    // ---- Фотопериод ----
    let effectivePhotoperiod = plant.photoperiod;
    if (selectedEquipment.lightManualOverride === 'on') {
      effectivePhotoperiod = 24;
    } else if (selectedEquipment.lightManualOverride === 'off') {
      effectivePhotoperiod = 0;
    } else if (timerId) {
      const onHour = selectedEquipment.timerOnHour ?? 8;
      const offHour = selectedEquipment.timerOffHour ?? 20;
      let dayLength = offHour - onHour;
      if (dayLength <= 0) dayLength += 24;
      effectivePhotoperiod = dayLength;
    }

    // ---- UV/IR ----
    let uvBonus = 1;
    let irBonus = 1;
    let healthPenalty = 0;
    let lightHours = 0;
    if (selectedEquipment.lightManualOverride === 'on') {
      lightHours = 24;
    } else if (timerId) {
      const onH = selectedEquipment.timerOnHour ?? 8;
      const offH = selectedEquipment.timerOffHour ?? 20;
      let duration = offH - onH;
      if (duration <= 0) duration += 24;
      lightHours = duration;
    }

    if (lightId && uvEnabled) {
      const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
      if (light && light.hasUV && light.uvIntensity && light.uvIntensity > 0) {
        const factor = Math.min(1, uvIntensity / light.uvIntensity);
        uvBonus = 1 + factor * 0.05;
        if (lightHours > 8) {
          healthPenalty = factor * 0.1;
        }
      }
    }

    if (lightId && irEnabled) {
      const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
      if (light && light.hasIR && light.irIntensity && light.irIntensity > 0) {
        const factor = Math.min(1, irIntensity / light.irIntensity);
        irBonus = 1 + factor * 0.1;
      }
    }

    // ---- Здоровье ----
    let newHealth = plant.health;
    const ideal = strain.idealConditions || IDEAL_CONDITIONS[plant.variety];
    if (ideal) {
      const tempScore = rangeScore(newCommonTemp, ideal.tempMin, ideal.tempMax);
      const humidityScore = rangeScore(newCommonHumidity, ideal.humidityMin, ideal.humidityMax);
      const co2Score = rangeScore(newCommonCo2, ideal.co2Min, ideal.co2Max);
      const nScore = npkLevelScore(newNitrogen);
      const pScore = npkLevelScore(newPhosphorus);
      const kScore = npkLevelScore(newPotassium);
      const npkScore = (nScore + pScore + kScore) / 3;

      let healthFactor = tempScore * 0.25 + humidityScore * 0.2 + co2Score * 0.2 + npkScore * 0.25;

      let lightSpectrumBonus = 0;
      if (lightId && ideal.lightPreference) {
        const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
        if (light) {
          const isVeg = currentStage === PlantStageEnum.SEED || currentStage === PlantStageEnum.SPROUT || currentStage === PlantStageEnum.VEGETATIVE;
          const isFlower = currentStage === PlantStageEnum.FLOWERING || currentStage === PlantStageEnum.FRUITING;
          const mode = selectedEquipment.lightSpectrumMode ?? light.spectrumType;
          if (mode === 'veg' && isVeg) lightSpectrumBonus = ideal.lightPreference.veg || 0.5;
          else if (mode === 'flower' && isFlower) lightSpectrumBonus = ideal.lightPreference.flower || 0.5;
          else if (mode === 'full') lightSpectrumBonus = (ideal.lightPreference.veg + ideal.lightPreference.flower) / 2;
          else {
            if (light.spectrumType === 'veg' && isVeg) lightSpectrumBonus = ideal.lightPreference.veg || 0.5;
            else if (light.spectrumType === 'flower' && isFlower) lightSpectrumBonus = ideal.lightPreference.flower || 0.5;
            else if (light.spectrumType === 'full') lightSpectrumBonus = (ideal.lightPreference.veg + ideal.lightPreference.flower) / 2;
          }
        }
      }
      if (lightSpectrumBonus > 0) healthFactor = Math.min(1, healthFactor + lightSpectrumBonus * 0.1);

      const diseasePenalty = diseaseHealthDrain * 0.1;
      healthFactor = Math.max(0, healthFactor - diseasePenalty);

      if (healthPenalty > 0) {
        healthFactor = Math.max(0, healthFactor - healthPenalty);
      }

      // Хороший горшок и свежий воздух помогают растению держаться
      const healthDelta = (healthFactor + healthBonus / 300 - 0.5) * 0.5;
      newHealth += healthDelta < 0 ? healthDelta * strain.stress : healthDelta;
    } else {
      newHealth -= diseaseHealthDrain * 0.1;
    }
    if (newWater === 0 || newNutrition === 0) newHealth -= 0.2 * strain.stress;
    newHealth = Math.min(100, Math.max(absence.minHealth, newHealth));
    if (ripe) newHealth = Math.max(plant.health, newHealth);

    return {
      ...plant,
      stage: currentStage,
      progress: Math.min(100, Math.max(0, progress)),
      seedElapsedDays: seedElapsed,
      sproutElapsedDays: sproutElapsed,
      daysInVeg: daysInVeg,
      floweringTriggerDay: floweringTriggerDay,
      daysInFlowering: daysInFlowering,
      daysInFruiting: daysInFruiting,
      growthDays: elapsedDays,
      lastGrowthUpdate: nowMs,
      waterLevel: newWater,
      nutrition: newNutrition,
      nitrogen: newNitrogen,
      phosphorus: newPhosphorus,
      potassium: newPotassium,
      temperature: newCommonTemp,
      humidity: newCommonHumidity,
      co2: newCommonCo2,
      health: newHealth,
      diseases: diseasesList,
      photoperiod: effectivePhotoperiod,
      lastAutoWaterTime: newLastAutoWaterTime,
      substrateMoisture: substrateMoisture,
      uvBonus: uvBonus,
      irBonus: irBonus,
    };
  });

  return updatedPlants;
};