// src/utils/growthCalculator.ts

import type { PlantState, PlantStage } from '../types/plant';
import { PlantStage as PlantStageEnum } from '../types/plant';
import { PlantVariety } from '../types/plant';
import type { Ventilation, Cooler, CO2Generator, VariableExhaust, Humidifier } from '../types/equipment';
import type { Season } from '../types/game';
import { IDEAL_CONDITIONS, DAY_DURATION_SECONDS } from './constants';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { useGameStore } from '../store/gameStore';
import { SEED_STRAINS } from '../data/seedData';

// ========== НАСТРАИВАЕМЫЕ КОНСТАНТЫ ==========
const WATER_DRAIN_PER_SECOND = 0.002;
const NUTRITION_DRAIN_PER_SECOND = 0.02;
const NPK_DRAIN_PER_SECOND = 0.02;
const HUMIDITY_DRAIN_PER_SECOND = 0.02;
const TEMP_DRIFT_TO_ROOM = 0.01;
const ROOM_DRIFT_TO_OUTSIDE = 0.005;

const EVAPORATION_RATE = 0.03;
const evaporationFactorByStage: Record<PlantStage, number> = {
  [PlantStageEnum.SEED]: 0.1,
  [PlantStageEnum.SPROUT]: 0.4,
  [PlantStageEnum.YOUNG]: 0.7,
  [PlantStageEnum.MATURE]: 1.0,
  [PlantStageEnum.FLOWERING]: 1.0,
  [PlantStageEnum.FRUITING]: 1.0,
};

// 🔥 НОВОЕ: коэффициенты потребления воды, питания и NPK по стадиям
const STAGE_DRAIN_MULTIPLIERS: Record<PlantStage, { water: number; nutrition: number; npk: number }> = {
  [PlantStageEnum.SEED]: { water: 0.05, nutrition: 0, npk: 0 },
  [PlantStageEnum.SPROUT]: { water: 0.3, nutrition: 0.3, npk: 0.3 },
  [PlantStageEnum.YOUNG]: { water: 0.7, nutrition: 0.7, npk: 0.7 },
  [PlantStageEnum.MATURE]: { water: 1.0, nutrition: 1.0, npk: 1.0 },
  [PlantStageEnum.FLOWERING]: { water: 1.2, nutrition: 1.2, npk: 1.2 },
  [PlantStageEnum.FRUITING]: { water: 1.0, nutrition: 1.0, npk: 1.0 },
};

const EXHAUST_HUMIDITY_IMPACT = 0.003;
const FAN_HUMIDITY_IMPACT = 0.001;
const EXHAUST_TEMP_IMPACT = 0.003;
const FAN_TEMP_IMPACT = 0.0015;
const EXHAUST_CO2_IMPACT = 0.002;

const VAR_EXHAUST_HUMIDITY_IMPACT_PER_100 = 0.004;
const VAR_EXHAUST_TEMP_IMPACT_PER_100 = 0.004;
const VAR_EXHAUST_CO2_IMPACT_PER_100 = 0.015;

const DISEASE_TRIGGER_HUMIDITY = 80;
const DISEASE_TRIGGER_TEMP_MAX = 28;
const DISEASE_TRIGGER_HEALTH = 30;
const DISEASE_TRIGGER_HUMIDITY_LOW = 30;
const DISEASE_DRAIN_PHYTOPHTHORA = 0.15;
const DISEASE_DRAIN_APHIDS = 0.10;

const BASE_VOLUME = 200;

const CO2_BASE_CONSUMPTION = 0.05;
const CO2_NIGHT_CONSUMPTION_FACTOR = 0.15;
const CO2_NIGHT_RELEASE = 0.01;

const calculateScore = (value: number, min: number, max: number): number => {
  if (value < min) return Math.max(0, (value - (min - 10)) / 10);
  else if (value > max) return Math.max(0, ((max + 10) - value) / 10);
  return 1;
};

const getExternalTemperature = (season: Season, day: number, hour: number): number => {
  const baseTempMap: Record<Season, number> = {
    winter: 21,
    spring: 22.5,
    summer: 28.5,
    autumn: 25,
  };

  const baseTemp = baseTempMap[season] || 20;
  const hourOffset = (hour - 6) / 24 * 2 * Math.PI;
  const dailyVariation = 5 * Math.sin(hourOffset);
  const seed = day * 1000 + hour;
  const rand = ((Math.sin(seed) * 10000) % 1 + 1) % 1;
  const randomOffset = (rand - 0.5) * 4;

  let temp = baseTemp + dailyVariation + randomOffset;

  const seasonLimits: Record<Season, { min: number; max: number }> = {
    winter: { min: 18, max: 23 },
    spring: { min: 18, max: 26 },
    summer: { min: 23, max: 34 },
    autumn: { min: 20, max: 30 },
  };
  const limits = seasonLimits[season] || { min: 15, max: 35 };
  temp = Math.max(limits.min, Math.min(limits.max, temp));

  return Math.round(temp * 10) / 10;
};

const isLightCurrentlyOn = (selectedEquipment: any): boolean => {
  const override = selectedEquipment.lightManualOverride;
  if (override === 'on') return true;
  if (override === 'off') return false;
  const timerId = selectedEquipment.timerId;
  if (!timerId) return false;
  const onHour = selectedEquipment.timerOnHour ?? 8;
  const offHour = selectedEquipment.timerOffHour ?? 20;
  const now = new Date();
  const currentHour = now.getHours();
  if (onHour < offHour) {
    return currentHour >= onHour && currentHour < offHour;
  } else {
    return currentHour >= onHour || currentHour < offHour;
  }
};

export const updatePlants = (plants: PlantState[]): PlantState[] => {
  let workingPlants = plants;
  let isVirtual = false;
  if (plants.length === 0) {
    const virtualPlant: PlantState = {
      plantId: 'virtual',
      strainId: 'virtual',
      variety: PlantVariety.TOMATO,
      isAutoflower: false,
      stage: PlantStageEnum.SEED,
      progress: 0,
      plantedAt: Date.now(),
      plantedAtDay: 1,
      totalGrowthTime: 7,
      totalDays: 7,
      health: 100,
      waterLevel: 80,
      lightLevel: 0,
      nutrition: 50,
      temperature: 25,
      humidity: 60,
      co2: 400,
      nitrogen: 50,
      phosphorus: 50,
      potassium: 50,
      diseases: [],
      quality: null,
      photoperiod: 16,
      humidifierWater: 0,
      lastAutoWaterTime: 0,
      substrateMoisture: 80,
      uvBonus: 1,
      irBonus: 1,
    };
    workingPlants = [virtualPlant];
    isVirtual = true;
  }

  const { selectedEquipment, inventory, season, day } = useGameStore.getState();
  const bonus = useGameStore.getState().getEquipmentBonus();

  // ---- 1. Параметры бокса ----
  const boxId = selectedEquipment.boxId;
  let boxVolume = BASE_VOLUME;
  let boxInsulation = 0.5;
  let boxProtection = 0;
  if (boxId) {
    const box = EQUIPMENT_SHOP.boxes.find(b => b.id === boxId);
    if (box) {
      boxVolume = box.volume || BASE_VOLUME;
      boxInsulation = box.insulation || 0.5;
      boxProtection = box.protection || 0;
    }
  }
  const volumeFactor = BASE_VOLUME / boxVolume;
  const protectionFactor = 1 - (boxProtection / 100) * 0.5;
  const driftFactor = (1 - boxInsulation) * protectionFactor;

  // ---- 2. Внешняя температура и кондиционер ----
  const now = new Date();
  const hour = now.getHours();
  const baseExternalTemp = getExternalTemperature(season, day, hour);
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
      const target = selectedEquipment.coolerTargetTemp ?? 25;
      const diff = roomTemp - target;
      if (diff > 0) {
        const coolingRate = cooler.coolingPower * 0.015;
        const delta = Math.min(diff, coolingRate);
        roomTemp = roomTemp - delta;
      }
    }
  }

  const roomDrift = (baseExternalTemp - roomTemp) * ROOM_DRIFT_TO_OUTSIDE * driftFactor * volumeFactor;
  roomTemp = roomTemp + roomDrift;
  roomTemp = Math.max(-5, Math.min(45, roomTemp));
  useGameStore.getState().setExternalTemperature(roomTemp);

  // ---- 3. Состояние света ----
  const lightOn = isLightCurrentlyOn(selectedEquipment);
  const lightId = selectedEquipment.lightId;

  // ---- 4. Получение настроек оборудования ----
  const exhaustId = selectedEquipment.exhaustId;
  const fanId = selectedEquipment.fanId;
  const co2GeneratorId = selectedEquipment.co2GeneratorId;
  const timerId = selectedEquipment.timerId;
  const variableExhaustId = selectedEquipment.variableExhaustId;
  const climateControllerId = selectedEquipment.climateControllerId;
  const humidifierId = selectedEquipment.humidifierId;
  const targetTemperature = selectedEquipment.targetTemperature;
  const targetHumidity = selectedEquipment.targetHumidity;
  const targetCo2 = selectedEquipment.targetCo2;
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

  // ---- 5. UV/IR параметры ----
  const uvEnabled = selectedEquipment.uvEnabled ?? false;
  const irEnabled = selectedEquipment.irEnabled ?? false;
  const uvIntensity = selectedEquipment.uvIntensity ?? 0;
  const irIntensity = selectedEquipment.irIntensity ?? 0;

  // ---- 6. Вычисление общих климатических параметров ----
  const firstPlant = workingPlants[0];
  let commonTemp = firstPlant.temperature;
  let commonHumidity = firstPlant.humidity;
  let commonCo2 = firstPlant.co2;

  // ---- 6.1 Влияние лампы ----
  let lightHeat = 0;
  if (lightId) {
    const light = EQUIPMENT_SHOP.lights.find((l) => l.id === lightId);
    if (light) {
      const dimLevel = selectedEquipment.lightDimLevel ?? 100;
      const dimFactor = dimLevel / 100;
      lightHeat = light.heatOutput * dimFactor;
    }
  }

  if (lightId && irEnabled) {
    const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
    if (light && light.hasIR && light.irIntensity && light.irIntensity > 0) {
      const factor = Math.min(1, irIntensity / light.irIntensity);
      const extraHeat = factor * 0.02;
      lightHeat += extraHeat;
    }
  }

  // ---- 6.2 Вентиляция ----
  let exhaustEffectHumidity = 0, exhaustEffectTemp = 0, exhaustEffectCO2 = 0;
  let fanEffectHumidity = 0, fanEffectTemp = 0;
  if (exhaustId) {
    const invItem = inventory.find((item) => item.id === exhaustId && item.type === 'equipment');
    if (invItem && invItem.equipment && 'type' in invItem.equipment) {
      const vent = invItem.equipment as Ventilation;
      const powerFactor = vent.power / 100;
      if (vent.type === 'exhaust') {
        exhaustEffectHumidity = EXHAUST_HUMIDITY_IMPACT * powerFactor;
        exhaustEffectTemp = EXHAUST_TEMP_IMPACT * powerFactor;
        exhaustEffectCO2 = EXHAUST_CO2_IMPACT * powerFactor;
      }
    }
  }
  if (fanId) {
    const invItem = inventory.find((item) => item.id === fanId && item.type === 'equipment');
    if (invItem && invItem.equipment && 'type' in invItem.equipment) {
      const vent = invItem.equipment as Ventilation;
      const powerFactor = vent.power / 100;
      if (vent.type === 'fan') {
        fanEffectHumidity = FAN_HUMIDITY_IMPACT * powerFactor;
        fanEffectTemp = FAN_TEMP_IMPACT * powerFactor;
      }
    }
  }

  // ---- 6.3 Регулируемая вытяжка ----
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
      varExhaustEffectHumidity = VAR_EXHAUST_HUMIDITY_IMPACT_PER_100 * powerFactor;
      varExhaustEffectTemp = VAR_EXHAUST_TEMP_IMPACT_PER_100 * powerFactor;
      varExhaustEffectCO2 = VAR_EXHAUST_CO2_IMPACT_PER_100 * powerFactor;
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

  // ---- 6.4 Увлажнитель ----
  let humidifierEffect = 0;
  let newHumidifierWater = 0;
  const firstHumidifierWater = firstPlant.humidifierWater || 0;
  let shouldHumidifierRun = false;
  if (humidifierId && humidifierMode !== 'off') {
    if (humidifierMode === 'on') {
      if (firstHumidifierWater > 0) shouldHumidifierRun = true;
    } else {
      if (climateControllerId && hasHumiditySensor && targetHumidity !== null) {
        if (commonHumidity < targetHumidity && firstHumidifierWater > 0) shouldHumidifierRun = true;
      }
    }
  }
  if (shouldHumidifierRun && firstHumidifierWater > 0) {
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
      const evaporationPerSecond = humid.evaporationRate / 3600;
      const waterUsedPerSec = evaporationPerSecond * ratio;
      if (waterUsedPerSec <= firstHumidifierWater) {
        humidifierEffect = ratio * 0.5;
        newHumidifierWater = firstHumidifierWater - waterUsedPerSec;
      } else {
        humidifierEffect = 0;
        newHumidifierWater = 0;
      }
    }
  } else {
    newHumidifierWater = firstHumidifierWater;
  }

  // ---- 6.5 CO₂ генератор ----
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

  // ---- 6.6 Суммарное испарение и потребление CO₂ ----
  let totalEvaporation = 0;
  let totalCO2Consumption = 0;
  let totalCO2Release = 0;
  for (const p of workingPlants) {
    const stageEvapFactor = evaporationFactorByStage[p.stage] || 1;
    const evap = EVAPORATION_RATE * (p.waterLevel / 100) * stageEvapFactor;
    totalEvaporation += evap;

    const baseConsumption = CO2_BASE_CONSUMPTION * (p.stage === PlantStageEnum.FLOWERING || p.stage === PlantStageEnum.FRUITING ? 1.2 : 1.0);
    if (lightOn) {
      totalCO2Consumption += baseConsumption;
    } else {
      totalCO2Consumption += baseConsumption * CO2_NIGHT_CONSUMPTION_FACTOR;
      totalCO2Release += CO2_NIGHT_RELEASE;
    }
  }

  // ---- 6.7 Расчёт климата бокса ----
  let newCommonTemp = commonTemp
    + (roomTemp - commonTemp) * TEMP_DRIFT_TO_ROOM * driftFactor * volumeFactor
    + lightHeat * 0.02 * volumeFactor
    - totalTempEffect * volumeFactor;

  let newCommonHumidity = commonHumidity
    - HUMIDITY_DRAIN_PER_SECOND * volumeFactor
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

  // ========== АВТОДОЗАТОР УДОБРЕНИЙ ==========
  if (autoFertilizerId && autoFertilizerEnabled) {
    const tankWater = useGameStore.getState().selectedEquipment.tankWater ?? 0;
    const tankNPK = useGameStore.getState().selectedEquipment.tankNPK || { n: 0, p: 0, k: 0 };
    
    if (tankWater > 0) {
      let hasFlowering = false;
      for (const p of workingPlants) {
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

  // ========== АВТОДОЗАТОР pH ==========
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
      } else {
        console.log(`[Дозатор pH] pH в норме (${currentPH.toFixed(1)}), цель ${targetPH}`);
      }
    } else {
      console.log('[Дозатор pH] Бак пуст, автодозатор pH не активен');
    }
  }

  // ---- 7. Обновление растений ----
  const updatedPlants = workingPlants.map((plant) => {
    if (isVirtual && plant.plantId === 'virtual') {
      return {
        ...plant,
        temperature: newCommonTemp,
        humidity: newCommonHumidity,
        co2: newCommonCo2,
      };
    }

    // ---- 7.1 Прогресс ----
    const now = Date.now();
    const elapsedSeconds = (now - plant.plantedAt) / 1000;
    const elapsedDays = elapsedSeconds / DAY_DURATION_SECONDS;
    let progress = plant.totalDays > 0 ? Math.min(elapsedDays / plant.totalDays, 1) : 0;

    // ---- 7.2 Стадия (с новыми границами) ----
    const strain = SEED_STRAINS.find(s => s.id === plant.strainId);
    const ideal = strain?.idealConditions || IDEAL_CONDITIONS[plant.variety];
    let newStage: PlantStage;
    let phaseProgress: number;

    // 🔥 НОВЫЕ ГРАНИЦЫ ДЛЯ ОБЫЧНЫХ РАСТЕНИЙ (НЕ АВТОЦВЕТОВ)
    if (plant.isAutoflower && strain) {
      // для автоцветов пока оставим как было (можно тоже подкорректировать, но пока пропустим)
      if (progress < 0.1) { newStage = PlantStageEnum.SEED; phaseProgress = progress / 0.1; }
      else if (progress < 0.25) { newStage = PlantStageEnum.SPROUT; phaseProgress = (progress - 0.1) / 0.15; }
      else if (progress < 0.5) { newStage = PlantStageEnum.YOUNG; phaseProgress = (progress - 0.25) / 0.25; }
      else if (progress < 0.65) { newStage = PlantStageEnum.MATURE; phaseProgress = (progress - 0.5) / 0.15; }
      else if (progress < 0.85) { newStage = PlantStageEnum.FLOWERING; phaseProgress = (progress - 0.65) / 0.2; }
      else { newStage = PlantStageEnum.FRUITING; phaseProgress = (progress - 0.85) / 0.15; }
    } else {
      // 🔥 НОВЫЕ ПРОЦЕНТЫ ДЛЯ ОБЫЧНЫХ РАСТЕНИЙ
      if (progress < 0.03) {
        newStage = PlantStageEnum.SEED;
        phaseProgress = progress / 0.03; // 0-3% - семя
      } else if (progress < 0.15) {
        newStage = PlantStageEnum.SPROUT;
        phaseProgress = (progress - 0.03) / 0.12; // 3-15% - росток
      } else if (progress < 0.40) {
        newStage = PlantStageEnum.YOUNG;
        phaseProgress = (progress - 0.15) / 0.25; // 15-40% - молодая
      } else if (progress < 0.70) {
        newStage = PlantStageEnum.MATURE;
        phaseProgress = (progress - 0.40) / 0.30; // 40-70% - зрелая
      } else if (progress < 0.88) {
        newStage = PlantStageEnum.FLOWERING;
        phaseProgress = (progress - 0.70) / 0.18; // 70-88% - цветение
      } else {
        newStage = PlantStageEnum.FRUITING;
        phaseProgress = (progress - 0.88) / 0.12; // 88-100% - плодоношение
      }
      // Дополнительная проверка для фотопериодных растений (WEED)
      if (plant.variety === PlantVariety.WEED && !plant.isAutoflower && strain) {
        const onHour = selectedEquipment.timerOnHour ?? 8;
        const offHour = selectedEquipment.timerOffHour ?? 20;
        let dayLength = offHour - onHour;
        if (dayLength <= 0) dayLength += 24;
        // Если растение ещё не в цветении и день короткий, переключаем в цветение
        if ((newStage === PlantStageEnum.MATURE || newStage === PlantStageEnum.YOUNG) && dayLength <= 12) {
          newStage = PlantStageEnum.FLOWERING;
          phaseProgress = 0;
        }
      }
    }

    // ---- 7.3 Спектр лампы ----
    let lightSpectrumBonus = 0;
    if (lightId && ideal && ideal.lightPreference) {
      const light = EQUIPMENT_SHOP.lights.find((l) => l.id === lightId);
      if (light) {
        const spectrumMode = selectedEquipment.lightSpectrumMode ?? light.spectrumType;
        const isVegStage = newStage === PlantStageEnum.SEED || newStage === PlantStageEnum.SPROUT || newStage === PlantStageEnum.YOUNG;
        const isFlowerStage = newStage === PlantStageEnum.FLOWERING || newStage === PlantStageEnum.FRUITING;
        if (spectrumMode === 'veg' && isVegStage) {
          lightSpectrumBonus = ideal.lightPreference.veg || 0.5;
        } else if (spectrumMode === 'flower' && isFlowerStage) {
          lightSpectrumBonus = ideal.lightPreference.flower || 0.5;
        } else if (spectrumMode === 'full') {
          lightSpectrumBonus = (ideal.lightPreference.veg + ideal.lightPreference.flower) / 2;
        } else {
          if (light.spectrumType === 'veg' && isVegStage) {
            lightSpectrumBonus = ideal.lightPreference.veg || 0.5;
          } else if (light.spectrumType === 'flower' && isFlowerStage) {
            lightSpectrumBonus = ideal.lightPreference.flower || 0.5;
          } else if (light.spectrumType === 'full') {
            lightSpectrumBonus = (ideal.lightPreference.veg + ideal.lightPreference.flower) / 2;
          }
        }
      }
    }

    // ---- 7.4 Индивидуальные параметры с учётом коэффициентов стадии ----
    const stageDrain = STAGE_DRAIN_MULTIPLIERS[newStage] || STAGE_DRAIN_MULTIPLIERS[PlantStageEnum.MATURE];
    
    // Вода
    const effectiveWaterDrain = WATER_DRAIN_PER_SECOND / bonus.waterEfficiency * stageDrain.water;
    let newWater = Math.max(0, plant.waterLevel - effectiveWaterDrain);
    
    // Питание (общее)
    const effectiveNutritionDrain = NUTRITION_DRAIN_PER_SECOND * stageDrain.nutrition;
    let newNutrition = Math.max(0, plant.nutrition - effectiveNutritionDrain);
    
    // NPK
    const effectiveNPKDrain = NPK_DRAIN_PER_SECOND * stageDrain.npk;
    let newNitrogen = Math.max(0, plant.nitrogen - effectiveNPKDrain);
    let newPhosphorus = Math.max(0, plant.phosphorus - effectiveNPKDrain);
    let newPotassium = Math.max(0, plant.potassium - effectiveNPKDrain);

    // ---- Автополив (с использованием бака и учётом горшка) ----
    let newLastAutoWaterTime = plant.lastAutoWaterTime || 0;
    if (autoWaterId && autoWaterEnabled) {
      const nowSec = Date.now() / 1000;
      let shouldWater = false;
      if (autoWaterMode === 'timer') {
        if (nowSec - newLastAutoWaterTime >= autoWaterInterval) {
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

        const tankHasWater = useGameStore.getState().useWaterFromTank(waterVolume);
        if (tankHasWater) {
          newWater = Math.min(100, newWater + 20);
          newLastAutoWaterTime = nowSec;
          console.log(`[Автополив] ✅ Растение ${plant.plantId} (${plant.strainId}) полито из бака. Объём: ${waterVolume.toFixed(1)} л`);
        } else {
          console.warn(`[Автополив] ❌ Недостаточно воды в баке для растения ${plant.plantId} (нужно ${waterVolume.toFixed(1)} л)`);
        }
      }
    }

    const substrateMoisture = newWater;

    // ---- 7.5 Болезни ----
    let diseases = [...plant.diseases];
    const isFloweringOrFruiting = newStage === PlantStageEnum.FLOWERING || newStage === PlantStageEnum.FRUITING;
    if (newCommonHumidity > DISEASE_TRIGGER_HUMIDITY && newCommonTemp < DISEASE_TRIGGER_TEMP_MAX && isFloweringOrFruiting) {
      if (!diseases.includes('phytophthora')) diseases.push('phytophthora');
    } else {
      diseases = diseases.filter(d => d !== 'phytophthora');
    }
    if (plant.health < DISEASE_TRIGGER_HEALTH && newCommonHumidity < DISEASE_TRIGGER_HUMIDITY_LOW && newStage !== PlantStageEnum.SEED) {
      if (!diseases.includes('aphids')) diseases.push('aphids');
    } else {
      diseases = diseases.filter(d => d !== 'aphids');
    }
    let diseaseHealthDrain = 0;
    if (diseases.includes('phytophthora')) diseaseHealthDrain += DISEASE_DRAIN_PHYTOPHTHORA;
    if (diseases.includes('aphids')) diseaseHealthDrain += DISEASE_DRAIN_APHIDS;

    // ---- 7.6 Фотопериод ----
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

    let photoperiodFactor = 1;
    if (ideal && !plant.isAutoflower) {
      const required = isFloweringOrFruiting ? ideal.photoperiodFlower : ideal.photoperiodVeg;
      const actual = effectivePhotoperiod ?? required;
      photoperiodFactor = Math.min(1, actual / required);
      phaseProgress *= photoperiodFactor;
    }

    // ---- 7.7 UV/IR бонусы ----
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

    // ---- 7.8 Здоровье (с учётом того, что на SEED NPK не влияет) ----
    let newHealth = plant.health;
    if (ideal) {
      const tempScore = calculateScore(newCommonTemp, ideal.tempMin, ideal.tempMax);
      const humidityScore = calculateScore(newCommonHumidity, ideal.humidityMin, ideal.humidityMax);
      const co2Score = calculateScore(newCommonCo2, ideal.co2Min, ideal.co2Max);
      
      let nScore = 0, pScore = 0, kScore = 0;
      // На стадии семени NPK не влияет на здоровье
      if (newStage === PlantStageEnum.SEED) {
        nScore = 1; pScore = 1; kScore = 1;
      } else {
        nScore = Math.min(1, Math.max(0, (newNitrogen - 10) / 50));
        pScore = Math.min(1, Math.max(0, (newPhosphorus - 10) / 50));
        kScore = Math.min(1, Math.max(0, (newPotassium - 10) / 50));
      }
      const npkScore = (nScore + pScore + kScore) / 3;

      let healthFactor = tempScore * 0.25 + humidityScore * 0.2 + co2Score * 0.2 + npkScore * 0.25;
      if (lightSpectrumBonus > 0) healthFactor = Math.min(1, healthFactor + lightSpectrumBonus * 0.1);
      const diseasePenalty = diseaseHealthDrain * 0.1;
      healthFactor = Math.max(0, healthFactor - diseasePenalty);

      if (healthPenalty > 0) {
        healthFactor = Math.max(0, healthFactor - healthPenalty);
      }

      const healthDelta = (healthFactor - 0.5) * 0.5;
      newHealth = Math.min(100, Math.max(0, newHealth + healthDelta));
    } else {
      newHealth = Math.min(100, Math.max(0, newHealth - diseaseHealthDrain * 0.1));
    }
    // Если нет воды или питания – штраф, но только не на SEED
    if (newStage !== PlantStageEnum.SEED) {
      if (newWater === 0 || newNutrition === 0) {
        newHealth = Math.max(0, newHealth - 0.2);
      }
    }

    // ---- 7.9 Возврат ----
    return {
      ...plant,
      stage: newStage,
      progress: Math.min(phaseProgress * 100, 100),
      waterLevel: newWater,
      nutrition: newNutrition,
      temperature: newCommonTemp,
      humidity: newCommonHumidity,
      co2: newCommonCo2,
      nitrogen: newNitrogen,
      phosphorus: newPhosphorus,
      potassium: newPotassium,
      health: newHealth,
      diseases: diseases,
      photoperiod: effectivePhotoperiod,
      humidifierWater: newHumidifierWater,
      lastAutoWaterTime: newLastAutoWaterTime,
      substrateMoisture: substrateMoisture,
      uvBonus: uvBonus,
      irBonus: irBonus,
    };
  });

  // ---- 8. Обновляем co2Remaining ----
  if (newCo2Remaining !== co2Remaining) {
    useGameStore.setState((state) => ({
      selectedEquipment: {
        ...state.selectedEquipment,
        co2Remaining: newCo2Remaining,
      }
    }));
  }

  if (isVirtual) {
    return plants;
  }

  return updatedPlants;
};