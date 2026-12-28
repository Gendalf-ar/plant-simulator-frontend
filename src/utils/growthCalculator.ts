// src/utils/growthCalculator.ts
import { getNow } from './clock';
import type { PlantState, PlantStage } from '../types/plant';
import { PlantStage as PlantStageEnum } from '../types/plant';
import type { Cooler, CO2Generator, VariableExhaust, Humidifier, Pot } from '../types/equipment';
import { IDEAL_CONDITIONS, DAY_DURATION_SECONDS } from './constants';
import { SIMULATION } from '../config/simulation';
import { FLOWERING_HOURS, getDayLength, getDaylight, getLightHours, isLightCurrentlyOn } from './lighting';
import { addToLog, applyWatering, getBurn, getDiet, getFeedScore, getFeedState } from './nutrition';
import { readSensor } from './sensors';
import { rangeScore } from './conditions';
import { getBasilShare, getPollinatorShare, needsBees } from './neighbors';
import { getAilmentDrain, stepAilments, tireHelpers } from './ailments';
import { addClimate } from './climateLog';
import { addPoint, trackCare } from './diary';
import { getGrowthSpeed } from './growthTime';
import { getClimateTargets } from './climateTargets';
import { isAsleep, isRipe } from './plantNeeds';
import { growOlder } from './training';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { useGameStore } from '../store/gameStore';
import { getBoost } from './boosters';
import { dryFlood, getFloodDamage, isDead } from './flooding';
import { findSubstrate } from './soil';
import { findSystem, PUMP_LEVEL } from './hydro';
import { findStrain } from '../config/seeds/registry';
import { FLOWERING_DELAY_DAYS } from '../config/seeds/build';
import { getOutdoorTemperature, getWeather } from './weather';
import { getExhaustExchange, getLeak, getThirst, getWallLoss, stepAir, warmHumidity } from './air';

// ========== ДОСТУП К ПАРАМЕТРАМ СИМУЛЯЦИИ ==========
const dailyDrain = SIMULATION.dailyDrain;
const air = SIMULATION.air;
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

/** До какого CO₂ работает генератор, если датчика или контроллера нет */
const CO2_WITHOUT_SENSOR = 650;
/** Ультрафиолет вредит, только если лампа почти не гаснет */
const UV_SAFE_HOURS = 18;

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========
export const updatePlants = (plants: PlantState[]): PlantState[] => {
  // ---- Получаем состояние игры ----
  const { selectedEquipment, inventory, season, day, profile, helpers, climate: climateState } = useGameStore.getState();

  // ---- 1. Базовый климат (из хранилища или начальные значения) ----
  let commonTemp = climateState?.temperature ?? 25;
  let commonHumidity = climateState?.humidity ?? 60;
  let commonCo2 = climateState?.co2 ?? 400;

  // ---- 2. Параметры бокса ----
  const boxId = selectedEquipment.boxId;
  let boxVolume = baseBoxVolume;
  let boxInsulation = 0.5;
  let boxProtection = 0;
  let isOpen = true;
  if (boxId) {
    const box = EQUIPMENT_SHOP.boxes.find(b => b.id === boxId);
    if (box) {
      boxVolume = box.volume || baseBoxVolume;
      boxInsulation = box.insulation || 0.5;
      boxProtection = box.protection || 0;
      isOpen = box.type === 'open';
    }
  }
  const volumeFactor = baseBoxVolume / boxVolume;
  const room = { volume: boxVolume, insulation: boxInsulation, isOpen };
  // Свёрнутая игра считает реже, поэтому учитываем, сколько прошло на самом деле
  const seconds = Math.min(air.maxStepSeconds, Math.max(0, (getNow() - (climateState?.at ?? getNow() - 1000)) / 1000));

  const targets = getClimateTargets(selectedEquipment, plants.filter((p) => p.plantId !== 'virtual'));

  // ---- 3. Внешняя температура и кондиционер ----
  const weather = getWeather(season, day);
  const now = new Date(getNow());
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
        const coolingRate = cooler.coolingPower * 0.015 * seconds;
        const delta = Math.min(diff, coolingRate);
        roomTemp = roomTemp - delta;
      } else if (cooler.heats) {
        roomTemp = Math.min(target, roomTemp + cooler.coolingPower * 0.015 * seconds);
      }
    }
  }

  // Комната остывает и греется сама по себе, бокс в ней на это не влияет
  const roomBalance = air.roomTemperature + (baseExternalTemp - air.roomTemperature) * air.streetShare;
  roomTemp += (roomBalance - roomTemp) * (1 - Math.exp(-air.roomDrift * seconds));
  roomTemp = Math.max(-5, Math.min(45, roomTemp));
  useGameStore.getState().setExternalTemperature(roomTemp);
  // Сырость с улицы доходит до комнаты ослабленной
  const outside = { temperature: roomTemp, humidity: air.roomHumidity + (weather.humidity - air.roomHumidity) * air.weatherShare, co2: air.outdoorCo2 };

  // ---- 4. Состояние света ----
  const lightOn = isLightCurrentlyOn(selectedEquipment);
  const lightId = selectedEquipment.lightId;
  // Без лампы и с погашенной лампой растения живут при дневном свете
  const isDay = lightOn || (!getLightHours(selectedEquipment) && getDaylight(hour));

  // ---- 5. Получение настроек оборудования ----
  const exhaustId = selectedEquipment.exhaustId;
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
  const co2Mode = selectedEquipment.co2Mode ?? 'auto';
  const exhaustMode = selectedEquipment.exhaustMode ?? 'auto';
  const autoWaterEnabled = selectedEquipment.autoWaterEnabled ?? true;
  const humidifierMode = selectedEquipment.humidifierMode ?? 'auto';

  const hasTempSensor = !!selectedEquipment.sensorTempId;
  const hasHumiditySensor = !!selectedEquipment.sensorHumidityId;
  const hasCo2Sensor = !!selectedEquipment.sensorCo2Id;
  const hasSubstrateSensor = !!sensorSubstrateId;
  // Автоматика видит климат глазами датчиков: точный реагирует раньше
  const seenTemp = readSensor(commonTemp, selectedEquipment.sensorTempId, 5);
  const seenHumidity = readSensor(commonHumidity, selectedEquipment.sensorHumidityId, 12);

  // ---- 6. UV/IR параметры ----
  const uvEnabled = selectedEquipment.uvEnabled ?? false;
  const irEnabled = selectedEquipment.irEnabled ?? false;
  const uvIntensity = selectedEquipment.uvIntensity ?? 0;
  const irIntensity = selectedEquipment.irIntensity ?? 0;

  // ---- 7. Влияние лампы на температуру ----
  let lampHeat = 0;
  if (lightId && lightOn) {
    const light = EQUIPMENT_SHOP.lights.find((l) => l.id === lightId);
    if (light) {
      const dimLevel = selectedEquipment.lightDimLevel ?? 100;
      const dimFactor = dimLevel / 100;
      lampHeat = light.power * dimFactor * air.lampHeatPerWatt;
    }
  }

  if (lightId && lightOn && irEnabled) {
    const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
    if (light && light.hasIR && light.irIntensity && light.irIntensity > 0) {
      const factor = Math.min(1, irIntensity / light.irIntensity);
      lampHeat += factor * air.infraredHeat;
    }
  }

  // ---- 8. Обмен воздуха ----
  // Вентилятор только перемешивает воздух внутри, а меняет его вытяжка
  let exchange = getLeak(room);
  const exhaust = EQUIPMENT_SHOP.ventilations.find((v) => v.id === exhaustId && v.type === 'exhaust');
  if (exhaust) exchange += getExhaustExchange(exhaust.power, room);

  // ---- 9. Регулируемая вытяжка ----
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
            // Проветривать есть смысл, только если снаружи прохладнее
            const tempDiff = seenTemp - targetTemperature;
            if (tempDiff > 0 && roomTemp < commonTemp) {
              const ratio = Math.min(1, tempDiff / 5);
              powerFromTemp = ratio;
            }
          }
          let powerFromHum = 0;
          if (hasHumiditySensor && targetHumidity !== null) {
            const humDiff = seenHumidity - targetHumidity;
            if (humDiff > 0 && warmHumidity(outside.humidity, roomTemp, commonTemp) < commonHumidity) {
              const ratio = Math.min(1, humDiff / 15);
              powerFromHum = ratio;
            }
          }
          let combinedRatio = Math.max(powerFromTemp, powerFromHum);
          combinedRatio = Math.max(0.1, combinedRatio);
          targetPower = vent.minPower + (vent.maxPower - vent.minPower) * combinedRatio;
        } else {
          // Без контроллера вытяжка тихо проветривает, чтобы не пересушить воздух
          targetPower = vent.minPower;
        }
      }
      varExhaustPower = Math.min(vent.maxPower, Math.max(vent.minPower, targetPower));
      const powerPercent = Math.round(((varExhaustPower - vent.minPower) / (vent.maxPower - vent.minPower)) * 100);
      exhaustPowerPercent = Math.max(0, Math.min(100, powerPercent));
      exchange += getExhaustExchange(varExhaustPower, room);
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

  // ---- 10. Увлажнитель (используем selectedEquipment.humidifierWater) ----
  let humidifierEffect = 0;
  let newHumidifierWater = selectedEquipment.humidifierWater ?? 0;
  let shouldHumidifierRun = false;
  if (humidifierId && humidifierMode !== 'off') {
    if (humidifierMode === 'on') {
      if (newHumidifierWater > 0) shouldHumidifierRun = true;
    } else {
      if (climateControllerId && hasHumiditySensor && targetHumidity !== null) {
        if (seenHumidity < targetHumidity && newHumidifierWater > 0) shouldHumidifierRun = true;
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
        const maxDiff = 10;
        ratio = Math.min(1, diff / maxDiff);
        if (ratio < 0.01) ratio = 0;
      }
      const evaporationPerSecond = (humid.evaporationRate / 3600) * ratio;
      const waterUsedPerSec = evaporationPerSecond * seconds;
      if (waterUsedPerSec <= newHumidifierWater) {
        newHumidifierWater = newHumidifierWater - waterUsedPerSec;
        humidifierEffect = Math.min(air.mistMax, evaporationPerSecond * air.mistPerLiter * volumeFactor);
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
  let co2Limit: number = air.co2Max;
  let newCo2Remaining = co2Remaining;
  if (co2GeneratorId && co2Mode !== 'off') {
    const invItem = inventory.find((item) => item.id === co2GeneratorId && item.type === 'equipment');
    if (invItem && invItem.equipment && 'co2Boost' in invItem.equipment) {
      const gen = invItem.equipment as CO2Generator;
      let shouldRun = false;
      if (co2Mode === 'on') {
        if (newCo2Remaining > 0) shouldRun = true;
      } else if (co2Mode === 'auto' && isDay) {
        // В темноте растения CO₂ не берут, поэтому автоматика закрывает газ на ночь
        if (hasCo2Sensor && climateControllerId && targetCo2 !== null) {
          if (commonCo2 < targetCo2 && newCo2Remaining > 0) shouldRun = true;
        } else {
          // Без датчика газ идёт понемногу и не доходит до вредного уровня
          if (commonCo2 < CO2_WITHOUT_SENSOR && newCo2Remaining > 0) shouldRun = true;
        }
      }
      if (shouldRun) {
        // Автоматика закрывает клапан у цели, а в ручном режиме газ идёт без остановки
        co2Boost = gen.co2Boost * volumeFactor * seconds;
        if (co2Mode === 'auto') co2Limit = hasCo2Sensor && climateControllerId && targetCo2 !== null ? targetCo2 : CO2_WITHOUT_SENSOR;
        const drain = seconds / 3600;
        newCo2Remaining = Math.max(0, newCo2Remaining - drain);
      }
    }
  }

  // ---- 12. Влияние растений (если есть) ----
  let transpiration = 0;
  let co2Flow = 0;
  const realPlants = plants.filter(p => p.plantId !== 'virtual' && !isDead(p));
  for (const p of realPlants) {
    const activity = evaporationFactorByStage[p.stage] || 1;
    transpiration += air.transpiration * (p.waterLevel / 100) * activity * (isDay ? 1 : air.nightTranspiration);
    // На свету растения забирают CO₂, в темноте только дышат
    co2Flow += (isDay ? -air.co2Uptake : air.co2Breath) * activity;
  }

  // ---- 13. Расчёт климата ----
  const next = stepAir({ temperature: commonTemp, humidity: commonHumidity, co2: commonCo2 }, {
    outside,
    exchange,
    wallLoss: getWallLoss(room),
    heat: lampHeat * volumeFactor,
    transpiration: transpiration * volumeFactor,
    mist: humidifierEffect,
    co2Flow: co2Flow * volumeFactor,
    seconds,
  });
  const newCommonTemp = next.temperature;
  const newCommonHumidity = next.humidity;
  const newCommonCo2 = next.co2 < co2Limit ? Math.min(co2Limit, next.co2 + co2Boost) : next.co2;

  // ---- 14. Сохраняем климат в gameStore ----
  useGameStore.setState({
    climate: {
      temperature: newCommonTemp,
      humidity: newCommonHumidity,
      co2: newCommonCo2,
      at: getNow(),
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
  useGameStore.getState().runDoser(realPlants);

  // ---- 18. Обновление растений (если есть) ----
  const { healthBonus } = useGameStore.getState().getEquipmentBonus();
  const waterFloor = autoWaterId && autoWaterEnabled ? absence.automatedFloor : absence.waterFloor;
  const nutritionFloor = autoFertilizerId && autoFertilizerEnabled ? absence.automatedFloor : absence.nutritionFloor;
  // Влажный воздух, который не движется, – дом для грибка
  const hasAirflow = !!selectedEquipment.fanId || exchange > getLeak(room);
  const passed = (getNow() - (climateState?.at ?? getNow())) / 1000;
  if (Object.keys(helpers).length > 0 && passed > 0 && passed <= absence.afterSeconds) {
    useGameStore.setState({ helpers: tireHelpers(helpers, passed / DAY_DURATION_SECONDS) });
  }
  const bees = getPollinatorShare(plants, boxId, season);
  const basil = getBasilShare(plants);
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
    if (!strain || isDead(plant)) return plant;

    // Возраст накапливается по тикам, чтобы смена оборудования влияла только на будущий рост.
    // Для старых сохранений начинаем с фактического времени после посадки.
    const nowMs = getNow();
    const msPerDay = DAY_DURATION_SECONDS * 1000;
    const growthSpeed = isAsleep(plant) ? 0 : getGrowthSpeed(plant);
    const sinceLastUpdate = Math.max(0, nowMs - (plant.lastGrowthUpdate ?? nowMs));
    const elapsedDays = growOlder(plant, plant.growthDays ?? (nowMs - plant.plantedAt) / msPerDay, (sinceLastUpdate / msPerDay) * growthSpeed);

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
    const isFloweringLight = getDayLength(selectedEquipment) <= FLOWERING_HOURS;

    const minVegDays = strain.minVegDaysForFlowering ?? stages.defaultMinVegDaysForFlowering;

    if (isPhotoperiod && isFloweringLight && floweringTriggerDay === null) {
      // Пока игрока не было, растение могло дорасти до цветения: считаем с того дня, а не с возвращения
      if (elapsedDays >= minVegDays) floweringTriggerDay = Math.max(minVegDays, Math.min(elapsedDays, plant.growthDays ?? elapsedDays));
    }
    // Длинный день останавливает только подготовку к цветению. Бутоны, которые уже есть, не пропадают
    if (isPhotoperiod && !isFloweringLight && plant.stage !== 'flowering' && plant.stage !== 'fruiting') {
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
          if (elapsedDays - floweringTriggerDay >= FLOWERING_DELAY_DAYS) {
            const flowerStart = floweringTriggerDay + FLOWERING_DELAY_DAYS;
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
            progress = Math.min(100, (vegElapsed / Math.max(1, minVegDays - vegStart)) * 100);
          }
        } else {
          currentStage = PlantStageEnum.VEGETATIVE;
          progress = Math.min(100, (vegElapsed / Math.max(1, minVegDays - vegStart)) * 100);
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

    const substrate = findSubstrate(plant.substrateId);
    const hydro = findSystem(plant.potId);

    const potId = plant.potId;
    const potItem = potId ? inventory.find(i => i.id === potId) : null;
    const pot = potItem?.equipment as Pot | null;

    // Питает тот грунт, в котором растение посажено
    const nutritionBonus = substrate?.nutritionBonus ?? 1;
    const waterRetentionFactor = substrate ? 1 / substrate.waterRetention : 1;
    const volumeFactorForPot = pot ? 1 / (pot.volumeMultiplier || 1) : 1;
    const combinedWaterFactor = waterRetentionFactor * volumeFactorForPot;

    const cec = substrate?.cec ?? 20;
    const cecNormalized = cec / 20;
    const npkRetentionFactor = 1 / cecNormalized;

    const daySeconds = DAY_DURATION_SECONDS;
    const appetite = strain.appetite ?? 1;
    const hunger = appetite * getDiet(plant.strainId);
    // Сухой и тёплый воздух тянет воду, сырой почти не берёт. Погода и утепление бокса уже учтены в этом воздухе
    const thirst = getThirst(next, strain.idealConditions ?? IDEAL_CONDITIONS[plant.variety]);
    const baseWaterDrain = (dailyDrain.water / daySeconds) * stageMultiplier.water * appetite * thirst;
    const baseNPKDrain = (dailyDrain.npk / daySeconds) * stageMultiplier.npk * hunger;
    const baseNutritionDrain = (dailyDrain.nutrition / daySeconds) * stageMultiplier.nutrition * hunger;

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
      Math.max(away ? Math.min(level, hydro ? absence.automatedFloor : floor) : 0, level - perSecond * seconds);

    const flood = dryFlood(plant.flood ?? 0, sinceLastUpdate / 1000, plant.substrateId, thirst);
    const floodDamage = getFloodDamage(plant.flood ?? 0, flood, sinceLastUpdate / 1000);
    let newWater = drain(plant.waterLevel, effectiveWaterDrain, waterFloor);
    let newNutrition = drain(plant.nutrition, effectiveNutritionDrain, nutritionFloor);
    let newNitrogen = drain(plant.nitrogen, effectiveNPKDrain, nutritionFloor);
    let newPhosphorus = drain(plant.phosphorus, effectiveNPKDrain, nutritionFloor);
    let newPotassium = drain(plant.potassium, effectiveNPKDrain, nutritionFloor);

    // ---- Автополив ----
    let salts = plant.salts ?? 0;
    let micro = plant.micro ?? 0;
    let newLastAutoWaterTime = plant.lastAutoWaterTime || 0;
    if (hydro || (autoWaterId && autoWaterEnabled)) {
      const nowSec = getNow() / 1000;
      let shouldWater = false;
      if (hydro) {
        // Система качает раствор сама, пока в баке есть вода
        shouldWater = !ripe && newWater < PUMP_LEVEL && useGameStore.getState().selectedEquipment.tankWater >= 0.5 * (pot?.volumeMultiplier ?? 1);
      } else if (autoWaterMode === 'timer') {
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

        const solution = useGameStore.getState().getSolution();
        const tankHasWater = useGameStore.getState().useWaterFromTank(waterVolume);
        if (tankHasWater) {
          const fed = applyWatering({
            stage: currentStage,
            strainId: plant.strainId,
            substrateId: plant.substrateId,
            salts,
            micro,
            waterLevel: newWater,
            nutrition: newNutrition,
            nitrogen: newNitrogen,
            phosphorus: newPhosphorus,
            potassium: newPotassium,
          }, waterVolume, solution);
          salts = fed.salts ?? 0;
          micro = fed.micro ?? 0;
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
    const ideal = strain.idealConditions ?? IDEAL_CONDITIONS[plant.variety];
    const health = stepAilments(
      { plant, stage: currentStage, ideal, temperature: newCommonTemp, humidity: newCommonHumidity, season, hasAirflow, isOpen, isOverfed: getFeedState(plant) === 'burn' },
      { days: sinceLastUpdate / msPerDay, age: elapsedDays, level: profile.level, protection: boxProtection, helpers, basil, isCalm: away || ripe },
    );
    const diseaseHealthDrain = getAilmentDrain(health.diseases);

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
    const lightHours = getLightHours(selectedEquipment);

    if (lightId && lightHours !== 0 && uvEnabled) {
      const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
      if (light && light.hasUV && light.uvIntensity && light.uvIntensity > 0) {
        const factor = Math.min(1, uvIntensity / light.uvIntensity);
        uvBonus = 1 + factor * 0.05;
        if (lightHours !== null && lightHours > UV_SAFE_HOURS) {
          healthPenalty = factor * 0.1;
        }
      }
    }

    if (lightId && lightHours !== 0 && irEnabled) {
      const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
      if (light && light.hasIR && light.irIntensity && light.irIntensity > 0) {
        const factor = Math.min(1, irIntensity / light.irIntensity);
        irBonus = 1 + factor * 0.1;
      }
    }

    // ---- Здоровье ----
    let newHealth = plant.health;
    if (ideal) {
      const tempScore = rangeScore(newCommonTemp, ideal.tempMin, ideal.tempMax);
      const humidityScore = rangeScore(newCommonHumidity, ideal.humidityMin, ideal.humidityMax);
      const co2Score = rangeScore(newCommonCo2, ideal.co2Min, ideal.co2Max, 100);
      const npkScore = getFeedScore({ ...plant, stage: currentStage, nitrogen: newNitrogen, phosphorus: newPhosphorus, potassium: newPotassium });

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

      // Соли жгут корни. Закрытый бокс защищает от вредителей и спор
      healthFactor = Math.max(0, healthFactor - 0.6 * getBurn(salts));
      const diseasePenalty = diseaseHealthDrain * (1 - boxProtection / 200);
      healthFactor = Math.max(0, healthFactor - diseasePenalty);

      if (healthPenalty > 0) {
        healthFactor = Math.max(0, healthFactor - healthPenalty);
      }

      // Хороший горшок и свежий воздух помогают растению держаться
      const healthDelta = (healthFactor + healthBonus / 300 - 0.5) * 0.5;
      // С залитыми корнями растение не выздоравливает
      newHealth += healthDelta < 0 ? healthDelta * strain.stress : floodDamage > 0 ? 0 : healthDelta;
    } else {
      newHealth -= diseaseHealthDrain * 0.1;
    }
    if (newWater === 0 || newNutrition === 0) newHealth -= 0.2 * strain.stress;
    // Погубить растение может только перелив. Просохшее, но живое, снова набирает силы
    newHealth = Math.min(100, Math.max(Math.min(plant.health, absence.minHealth), newHealth));
    newHealth = Math.max(0, newHealth - floodDamage);
    if (ripe) newHealth = Math.max(plant.health, newHealth);

    // Шмели прилетают, только пока подсолнух и сосед цветут одновременно
    const bloomed = plant.stage === 'flowering' ? (currentStage === PlantStageEnum.FLOWERING ? daysInFlowering : floweringDuration) - (plant.daysInFlowering ?? 0) : 0;
    const beeDays = (plant.beeDays ?? 0) + (needsBees(plant.variety) ? Math.max(0, bloomed) * bees : 0);

    const grown = {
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
      diseases: health.diseases,
      pests: health.pests,
      ...(beeDays > 0 && { beeDays }),
      helped: health.helped.length > 0 ? health.helped : undefined,
      photoperiod: effectivePhotoperiod,
      lastAutoWaterTime: newLastAutoWaterTime,
      substrateMoisture: substrateMoisture,
      uvBonus: uvBonus,
      irBonus: irBonus,
      isLit: isDay,
      flood,
      salts,
      micro,
    };
    // Спелое растение уже набрало вес, дневник закрыт
    const lived = elapsedDays - (plant.growthDays ?? elapsedDays);
    if (ripe) return grown;
    return {
      ...grown,
      feedLog: addToLog(plant.feedLog, lived, grown),
      climateLog: addClimate(plant.climateLog, lived, grown),
      care: trackCare(grown, lived, sinceLastUpdate / 1000, growthSpeed === 0),
      diary: grown.stage === 'seed' ? plant.diary : addPoint(plant.diary, elapsedDays, grown),
    };
  });

  return updatedPlants;
};