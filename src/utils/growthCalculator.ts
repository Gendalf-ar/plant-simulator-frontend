// src/utils/growthCalculator.ts
import { getNow } from './clock';
import type { PlantState, PlantStage } from '../types/plant';
import { PlantStage as PlantStageEnum } from '../types/plant';
import type { Cooler, VariableExhaust, Humidifier, Pot } from '../types/equipment';
import { IDEAL_CONDITIONS, DAY_DURATION_SECONDS } from './constants';
import { SIMULATION } from '../config/simulation';
import { FLOWERING_HOURS, getDayLength, getDaylight, getLightHours, isLightCurrentlyOn } from './lighting';
import { addToLog, applyWatering, getBurn, getFeedScore, getFeedState } from './nutrition';
import { readSensor, SENSOR_RANGE } from './sensors';
import { rangeScore } from './conditions';
import { getBasilShare, getPollinatorShare, needsBees } from './neighbors';
import { getAilmentDrain, stepAilments, tireHelpers } from './ailments';
import { addCareLog } from './careLog';
import { addClimate } from './climateLog';
import { addScentLog } from './scent';
import { addPoint, trackCare } from './diary';
import { getGrowthSpeed } from './growthTime';
import { heal } from './graft';
import { getNatureStress } from './nature';
import { getClimateTargets, getCoolerTarget, getHeaterTarget } from './climateTargets';
import { isAsleep, isRipe } from './plantNeeds';
import { growOlder } from './training';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { useGameStore } from '../store/gameStore';
import { getDrain } from './drain';
import { dryFlood, getDrySeconds, getFloodDamage, isDead } from './flooding';
import { findSystem, PUMP_LEVEL } from './hydro';
import { getAwayFloors } from './awayFloors';
import { findStrain } from '../config/seeds/registry';
import { getLifeStage } from './lifeStage';
import { isGreenhouse } from './place';
import { getExposure, getGround, getStormAir, getStormGrowth, getStormShare, getStormThirst, isStormOn, isThreat, RAIN_PER_MINUTE } from './storm';
import { getOutdoorTemperature, getStreetTemperature, getWeather } from './weather';
import { getExhaustExchange, getGasCeiling, getLeak, getThermostatHeat, getVentForDamp, getVentForHeat, getWallLoss, stepAir, warmHumidity } from './air';
import type { GasFlow } from './air';

// ========== ДОСТУП К ПАРАМЕТРАМ СИМУЛЯЦИИ ==========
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

/** Насколько CO₂ может упасть, прежде чем контроллер снова откроет вытяжку, ppm */
const STALE_CO2 = 40;

/** До какого CO₂ работает генератор, если датчика или контроллера нет */
export const CO2_WITHOUT_SENSOR = 650;
/** Ультрафиолет вредит, только если лампа почти не гаснет */
const UV_SAFE_HOURS = 18;

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========
/** Добавляет растению принятую на себя часть непогоды */
const takeStorm = (storms: PlantState['storms'], share: number): PlantState['storms'] =>
  ({ ...storms, hit: (storms?.hit ?? 0) + share, now: (storms?.now ?? 0) + share });

export const updatePlants = (plants: PlantState[]): PlantState[] => {
  // ---- Получаем состояние игры ----
  const { selectedEquipment, inventory, season, day, profile, helpers, climate: climateState } = useGameStore.getState();

  // ---- 1. Базовый климат (из хранилища или начальные значения) ----
  // В непогоду прибор показывает улицу, а расчёт идёт от спокойного воздуха
  let commonTemp = climateState?.calm?.temperature ?? climateState?.temperature ?? 25;
  let commonHumidity = climateState?.calm?.humidity ?? climateState?.humidity ?? 60;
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
  // Теплица стоит на улице: приборы греют и остужают воздух в ней самой, а не вокруг
  const onStreet = isGreenhouse(boxId);
  const streetTemp = getStreetTemperature(season, day, hour);
  useGameStore.getState().setBaseExternalTemperature(onStreet ? streetTemp : baseExternalTemp);

  let roomTemp = useGameStore.getState().externalTemperature;
  if (roomTemp === undefined || roomTemp === null || isNaN(roomTemp)) {
    roomTemp = baseExternalTemp;
  }

  const coolerId = selectedEquipment.coolerId;
  const coolerMode = selectedEquipment.coolerMode ?? 'on';
  const cooling = coolerMode === 'on' ? EQUIPMENT_SHOP.coolers.find((c) => c.id === coolerId) : undefined;
  const heating = (selectedEquipment.heaterMode ?? 'on') === 'on' ? EQUIPMENT_SHOP.heaters.find((h) => h.id === selectedEquipment.heaterId) : undefined;
  const coolerTarget = getCoolerTarget(selectedEquipment, targets);
  // Греть теплее, чем остужает кондиционер, нет смысла
  const heaterTarget = Math.min(getHeaterTarget(selectedEquipment, targets), cooling ? coolerTarget : 99);
  if (!onStreet && heating && commonTemp < heaterTarget && roomTemp < heaterTarget) {
    roomTemp = Math.min(heaterTarget, roomTemp + heating.heatingPower * 0.0002 * seconds);
  }
  if (!onStreet && coolerId && coolerMode === 'on') {
    const coolerItem = inventory.find(item => item.id === coolerId && item.type === 'equipment');
    if (coolerItem && coolerItem.equipment && 'coolingPower' in coolerItem.equipment) {
      const cooler = coolerItem.equipment as Cooler;
      const target = coolerTarget;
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
  if (!onStreet) roomTemp = Math.max(air.roomMin, roomTemp);
  const roomBalance = onStreet && season === 'winter'
    ? streetTemp + Math.max(0, air.glassWarmth - streetTemp) * air.glassShare
    : air.roomTemperature + (baseExternalTemp - air.roomTemperature) * air.streetShare;
  roomTemp += (roomBalance - roomTemp) * (1 - Math.exp(-air.roomDrift * seconds));
  roomTemp = Math.max(-15, Math.min(45, roomTemp));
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
  const seenTemp = readSensor(commonTemp, selectedEquipment.sensorTempId, SENSOR_RANGE.temperature);
  const seenHumidity = readSensor(commonHumidity, selectedEquipment.sensorHumidityId, SENSOR_RANGE.humidity);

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

  // ---- 7а. Влияние растений (если есть) ----
  let transpiration = 0;
  let co2Flow = 0;
  const realPlants = plants.filter(p => p.plantId !== 'virtual' && !isDead(p));
  for (const p of realPlants) {
    const activity = evaporationFactorByStage[p.stage] || 1;
    transpiration += air.transpiration * (p.waterLevel / 100) * activity * (isDay ? 1 : air.nightTranspiration);
    // На свету растения забирают CO₂, в темноте только дышат
    co2Flow += (isDay ? -air.co2Uptake : air.co2Breath) * activity;
  }

  // ---- 7б. Осушение ----
  // Кондиционер собирает влагу на холодном радиаторе: чем дальше до цели, тем суше воздух он гонит
  const isDrying = !!cooling && !!climateControllerId && hasHumiditySensor && targetHumidity !== null;
  const dryness = isDrying ? Math.min(1, Math.max(0, (seenHumidity - targetHumidity! + air.dryFrom) / (2 * air.dryFrom))) : 0;
  let freshHumidity = Math.min(100, warmHumidity(outside.humidity, roomTemp, commonTemp));
  if (dryness > 0 && !onStreet) {
    const dried = Math.max(air.dryMin, targetHumidity! - air.dryDepth * dryness);
    if (dried < freshHumidity) {
      freshHumidity = dried;
      outside.humidity = warmHumidity(dried, commonTemp, roomTemp);
    }
  }
  // В теплице он стоит внутри и сушит её воздух сам
  const dryRate = dryness > 0 && onStreet ? dryness * cooling!.coolingPower * air.dryPerPower * volumeFactor : 0;
  const moisture = (transpiration + (onStreet && season === 'winter' ? air.groundMoisture : 0)) * volumeFactor;

  // ---- 8. Обмен воздуха ----
  // Вентилятор только перемешивает воздух внутри, а меняет его вытяжка
  let exchange = getLeak(room);
  const exhaust = EQUIPMENT_SHOP.ventilations.find((v) => v.id === exhaustId && v.type === 'exhaust');
  if (exhaust) exchange += getExhaustExchange(exhaust.power, room);

  // ---- 9. Регулируемая вытяжка ----
  let varExhaustPower = 0;
  let exhaustPowerPercent: number | null = null;
  let isExhaustResting = false;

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
          // Сколько оборотов нужно, чтобы дать такой обмен воздуха: щели и обычная вытяжка уже дают часть
          const toRatio = (need: number) => {
            const perPower = getExhaustExchange(1, room);
            return perPower > 0 ? Math.min(1, Math.max(0, ((need - exchange) / perPower - vent.minPower) / (vent.maxPower - vent.minPower))) : 0;
          };
          // В большом боксе та же вытяжка меняет воздух медленнее, поэтому и поправка мельче
          const gain = Math.min(1, baseBoxVolume / room.volume);
          let powerFromTemp = 0;
          if (targetTemperature !== null) {
            // Проветривать есть смысл, только если снаружи прохладнее
            if (roomTemp < commonTemp) powerFromTemp = toRatio(getVentForHeat({ target: targetTemperature, seen: seenTemp, gain, outside: roomTemp, heat: lampHeat * volumeFactor, wallLoss: getWallLoss(room) }));
          }
          let powerFromHum = 0;
          if (hasHumiditySensor && targetHumidity !== null) {
            if (freshHumidity < commonHumidity) powerFromHum = toRatio(getVentForDamp({ target: targetHumidity, seen: seenHumidity, gain, fresh: freshHumidity, moisture }));
          }
          const combinedRatio = Math.max(0.1, powerFromTemp, powerFromHum);
          // Проветривание унесло бы нужное тепло и влагу. Но без свежего воздуха растения останутся без CO₂
          const isDry = hasHumiditySensor && targetHumidity !== null && seenHumidity < targetHumidity;
          const isCold = targetTemperature !== null && seenTemp < targetTemperature && roomTemp < commonTemp;
          isExhaustResting = powerFromTemp === 0 && powerFromHum === 0 && (isDry || isCold) && commonCo2 > air.outdoorCo2 - STALE_CO2;
          // Обороты меняются плавно: мотор не прыгает с малых на полные из-за одной ступеньки датчика
          const before = selectedEquipment.exhaustCurrentPower;
          const now = before === null || before === undefined ? combinedRatio : before / 100;
          const ramp = air.ventRamp * seconds;
          // Из-за мелочи обороты не трогаем, иначе мотор дрожал бы
          const wanted = Math.abs(combinedRatio - now) < air.ventDeadband ? now : combinedRatio;
          targetPower = vent.minPower + (vent.maxPower - vent.minPower) * Math.min(now + ramp, Math.max(now - ramp, wanted));
        } else {
          // Без контроллера вытяжка тихо проветривает, чтобы не пересушить воздух
          targetPower = vent.minPower;
        }
      }
      varExhaustPower = Math.min(vent.maxPower, Math.max(vent.minPower, targetPower));
      const powerPercent = Math.round(((varExhaustPower - vent.minPower) / (vent.maxPower - vent.minPower)) * 100);
      exhaustPowerPercent = Math.max(0, Math.min(100, powerPercent));
      if (!isExhaustResting) exchange += getExhaustExchange(varExhaustPower, room);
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
        const maxDiff = 4;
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
  let gas: GasFlow | undefined;
  let newCo2Remaining = co2Remaining;
  if (co2GeneratorId && co2Mode !== 'off') {
    // В старых сохранениях у купленного прибора записана прежняя подача, поэтому берём её из магазина
    const gen = EQUIPMENT_SHOP.co2Generators.find((item) => item.id === co2GeneratorId);
    if (gen) {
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
        // Автоматика прикрывает клапан у цели, а в ручном режиме газ идёт в полную силу
        const isManual = co2Mode === 'on';
        gas = {
          target: isManual ? Infinity : hasCo2Sensor && climateControllerId && targetCo2 !== null ? targetCo2 : CO2_WITHOUT_SENSOR,
          maxFlow: gen.co2Boost * volumeFactor,
        };
        const drain = seconds / 3600;
        newCo2Remaining = Math.max(0, newCo2Remaining - drain);
      }
    }
  }

  // Влажный воздух, который не движется, – дом для грибка
  const hasAirflow = !!selectedEquipment.fanId || exchange > getLeak(room) || isExhaustResting;

  // ---- 13. Расчёт климата ----
  const wallLoss = getWallLoss(room);
  const watt = air.lampHeatPerWatt * volumeFactor;
  let deviceHeat = 0;
  if (onStreet) {
    const state = { temperature: commonTemp, outside: roomTemp, heatRate: exchange + wallLoss, heat: lampHeat * volumeFactor };
    const coolerHeat = (cooling?.coolingPower ?? 0) * air.coolerWatts * watt;
    const fromCooler = cooling ? getThermostatHeat({ ...state, target: coolerTarget, maxHeat: cooling.heats ? coolerHeat : 0, maxCool: coolerHeat }) : 0;
    const fromHeater = heating ? getThermostatHeat({ ...state, target: heaterTarget, maxHeat: heating.heatingPower * watt, maxCool: 0 }) : 0;
    deviceHeat = fromHeater > 0 ? Math.max(fromHeater, fromCooler) : fromCooler;
  }
  const next = stepAir({ temperature: commonTemp, humidity: commonHumidity, co2: commonCo2 }, {
    outside,
    exchange,
    wallLoss,
    heat: lampHeat * volumeFactor + deviceHeat,
    transpiration: moisture,
    mist: humidifierEffect - dryRate,
    co2Flow: co2Flow * volumeFactor,
    gas,
    seconds,
  });
  const newCommonTemp = next.temperature;
  const newCommonHumidity = next.humidity;
  const newCommonCo2 = next.co2;

  // ---- 13а. Непогода ----
  const ground = getGround(boxId);
  const planned = useGameStore.getState().storm;
  const storm = planned && isStormOn(planned, getNow()) && isThreat(planned.kind, ground) ? planned : null;
  const calm = { temperature: newCommonTemp, humidity: newCommonHumidity };
  // Под стеклом прибор показывает то, что чувствуют растения
  const shown = storm ? getStormAir(storm.kind, calm, ground === 'open' ? 1 : Math.max(0, ...realPlants.map((p) => getExposure(storm, p, selectedEquipment)))) : calm;

  // ---- 14. Сохраняем климат в gameStore ----
  useGameStore.setState({
    climate: {
      ...shown,
      ...(storm && { calm }),
      co2: newCommonCo2,
      at: getNow(),
      hasAirflow,
      ...(gas && { gasCeiling: getGasCeiling(outside.co2, exchange, co2Flow * volumeFactor, gas.maxFlow) }),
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
  useGameStore.getState().runDoser(realPlants, (getNow() - (climateState?.at ?? getNow())) / 1000);

  // ---- 18. Обновление растений (если есть) ----
  const { healthBonus } = useGameStore.getState().getEquipmentBonus();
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
    const sinceLastUpdate = Math.max(0, nowMs - (plant.lastGrowthUpdate ?? nowMs));
    const ideal = strain.idealConditions ?? IDEAL_CONDITIONS[plant.variety];
    // Пока игрока нет, мороз в теплице не вредит: зима за это время могла и пройти
    const isSpared = onStreet && sinceLastUpdate / 1000 > absence.afterSeconds;
    const temperature = isSpared ? Math.max(ideal.tempMin, newCommonTemp) : newCommonTemp;
    const frozen = !isRipe(plant) && temperature <= ideal.tempMin - air.frozenGap;
    const exposure = storm && sinceLastUpdate / 1000 <= absence.afterSeconds ? getExposure(storm, plant, selectedEquipment) : 0;
    const felt = storm && exposure > 0 ? getStormAir(storm.kind, { temperature, humidity: newCommonHumidity }, exposure) : { temperature, humidity: newCommonHumidity };
    const grower = plant.storms?.now || exposure > 0 ? { ...plant, ...calm } : isSpared ? { ...plant, frozen: false, temperature: Math.max(ideal.tempMin, plant.temperature) } : plant;
    const growthSpeed = isAsleep(grower) ? 0 : getGrowthSpeed(grower) * (storm ? getStormGrowth(storm.kind, exposure) : 1);
    const elapsedDays = growOlder(plant, plant.growthDays ?? (nowMs - plant.plantedAt) / msPerDay, (sinceLastUpdate / msPerDay) * growthSpeed);

    const life = getLifeStage(plant, strain, elapsedDays, getDayLength(selectedEquipment) <= FLOWERING_HOURS);
    const { stage: currentStage } = life;

    const hydro = findSystem(plant.potId);

    const potId = plant.potId;
    const potItem = potId ? inventory.find(i => i.id === potId) : null;
    const pot = potItem?.equipment as Pot | null;

    const stress = strain.stress * getNatureStress(plant);
    const { thirst, ...use } = getDrain({ ...plant, stage: currentStage, progress: life.progress }, strain, next, pot?.volumeMultiplier);

    // Спелое растение ждёт хозяина и ничего не тратит
    const ripe = isRipe(plant);
    const seconds = ripe ? 0 : sinceLastUpdate / 1000;
    const away = seconds > absence.afterSeconds;
    const drain = (level: number, perSecond: number, floor: number) =>
      Math.max(away ? Math.min(level, floor) : 0, level - perSecond * seconds);
    const floors = getAwayFloors({ autoWaterId, autoWaterEnabled, autoFertilizerId, autoFertilizerEnabled }, potId);

    const flood = dryFlood(plant.flood ?? 0, sinceLastUpdate / 1000, plant.substrateId, thirst);
    // Корни страдают, только пока земля мокрая, а не всё время, что игрока не было
    const floodDamage = getFloodDamage(plant.flood ?? 0, flood, Math.min(sinceLastUpdate / 1000, getDrySeconds(plant.flood ?? 0, plant.substrateId, thirst, 0)));
    let newWater = drain(plant.waterLevel, use.water * (storm ? getStormThirst(storm.kind, exposure) : 1), floors.water);
    if (storm?.kind === 'rain' && !ripe) newWater = Math.min(100, newWater + (RAIN_PER_MINUTE / 60) * exposure * seconds);
    let newNutrition = drain(plant.nutrition, use.nutrition, floors.food);
    let newNitrogen = drain(plant.nitrogen, use.npk, floors.food);
    let newPhosphorus = drain(plant.phosphorus, use.npk, floors.food);
    let newPotassium = drain(plant.potassium, use.npk, floors.food);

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
            soilLife: plant.soilLife,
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
    const health = stepAilments(
      { plant, stage: currentStage, ideal, temperature, humidity: felt.humidity, season, hasAirflow, isOpen, isOverfed: getFeedState(plant) === 'burn' },
      { days: sinceLastUpdate / msPerDay, age: elapsedDays, level: profile.level, protection: boxProtection, helpers, basil, isCalm: away || ripe || frozen },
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
      const tempScore = rangeScore(temperature, ideal.tempMin, ideal.tempMax);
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
      newHealth += healthDelta < 0 ? healthDelta * stress : floodDamage > 0 ? 0 : healthDelta;
    } else {
      newHealth -= diseaseHealthDrain * 0.1;
    }
    if (newWater === 0 || newNutrition === 0) newHealth -= 0.2 * stress;
    // Погубить растение может только перелив. Просохшее, но живое, снова набирает силы
    newHealth = Math.min(100, Math.max(Math.min(plant.health, absence.minHealth), newHealth));
    newHealth = Math.max(0, newHealth - floodDamage);
    if (ripe) newHealth = Math.max(plant.health, newHealth);
    // Непогода тормозит рост и портит качество, но не губит
    if (exposure > 0 && floodDamage === 0) newHealth = Math.max(Math.min(plant.health, 100), newHealth);
    // Замёрзшее растение не слабеет, а ждёт тепла
    if (frozen && floodDamage === 0) newHealth = Math.max(plant.health, newHealth);

    // Шмели прилетают, только пока подсолнух и сосед цветут одновременно
    const bloomed = plant.stage === 'flowering' ? (currentStage === PlantStageEnum.FLOWERING ? life.daysInFlowering : plant.floweringDurationDays ?? stages.defaultFloweringDuration) - (plant.daysInFlowering ?? 0) : 0;
    const beeDays = (plant.beeDays ?? 0) + (needsBees(plant.variety) ? Math.max(0, bloomed) * bees : 0);

    const grown = {
      ...plant,
      ...life,
      growthDays: elapsedDays,
      lastGrowthUpdate: nowMs,
      waterLevel: newWater,
      nutrition: newNutrition,
      nitrogen: newNitrogen,
      phosphorus: newPhosphorus,
      potassium: newPotassium,
      ...felt,
      co2: newCommonCo2,
      ...(storm && exposure > 0 && { storms: takeStorm(plant.storms, exposure * getStormShare(storm, seconds)) }),
      frozen: frozen || undefined,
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
    // Спелое растение уже набрало вес, дневник закрыт. Если оно созрело без игрока, дни после спелости не в счёт
    const lived = Math.max(0, elapsedDays - (plant.growthDays ?? elapsedDays) - (life.ripeDays ?? 0));
    if (ripe) return grown;
    if (grown.graft && plant.stage === 'sprout') grown.graft = heal(grown.graft, lived, grown.temperature, grown.humidity);
    // Непогода учтена отдельно, поэтому в записи об уходе идёт спокойный воздух
    const logged = exposure > 0 ? { ...grown, temperature, humidity: newCommonHumidity } : grown;
    return {
      ...grown,
      feedLog: addToLog(plant.feedLog, lived, logged),
      climateLog: addClimate(plant.climateLog, lived, logged),
      scentLog: addScentLog(plant.scentLog, lived, logged),
      careLog: addCareLog(plant.careLog, lived, sinceLastUpdate / msPerDay, logged, strain),
      care: trackCare(grown, lived, sinceLastUpdate / 1000, growthSpeed === 0),
      diary: grown.stage === 'seed' ? plant.diary : addPoint(plant.diary, elapsedDays, grown),
    };
  });

  return updatedPlants;
};