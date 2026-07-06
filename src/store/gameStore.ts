// src/store/gameStore.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Equipment, Pot, Light, Substrate, Box, Ventilation } from '../types/equipment';
import type { Season, Achievement, AchievementCategory } from '../types/game';
import { INITIAL_PROFILE } from '../data/initialData';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { usePlantStore } from './plantStore';
import { DAY_DURATION_SECONDS } from '../utils/constants';
import { SEED_STRAINS } from '../data/seedData';
import { ACHIEVEMENTS } from '../data/achievements';

// Предварительно собираем все предметы магазина для быстрого поиска цены
const allShopItems = Object.values(EQUIPMENT_SHOP).flatMap((category: any) =>
  Array.isArray(category) ? category : []
);

// Типы для ежедневных заданий
export type QuestType = 'water' | 'fertilize' | 'harvest' | 'login' | 'equip';
export interface DailyQuest {
  id: string;
  type: QuestType;
  description: string;
  target: number;
  current: number;
  reward: { coins: number; exp: number };
  completed: boolean;
}

// 🔥 Расширяем типы инвентаря для правильной экипировки
interface InventoryItem {
  id: string;
  type: 'seed' | 'equipment' | 'treatment' | 'light' | 'pot' | 'substrate' | 'box' | 'exhaust' | 'fan' | 'auto-water' | 'auto-fertilizer' | 'cooler' | 'co2' | 'timer' | 'sensor' | 'climate' | 'humidifier' | 'variable-exhaust';
  name: string;
  quantity: number;
  equipment?: Equipment;
}

interface GameState {
  profile: {
    coins: number;
    experience: number;
    level: number;
    totalHarvests: number;
  };
  inventory: InventoryItem[];
  selectedEquipment: {
    potId: string | null;
    lightId: string | null;
    substrateId: string | null;
    boxId: string | null;
    exhaustId: string | null;
    fanId: string | null;
    autoWaterId: string | null;
    autoFertilizerId: string | null;
    coolerId: string | null;
    coolerTargetTemp: number | null;
    co2GeneratorId: string | null;
    timerId: string | null;
    timerOnHour: number | null;
    timerOffHour: number | null;
    lightDimLevel: number | null;
    lightSpectrumMode: 'veg' | 'flower' | 'full' | null;
    lightManualOverride: 'on' | 'off' | null;
    sensorCo2Id: string | null;
    sensorTempId: string | null;
    sensorHumidityId: string | null;
    sensorSubstrateId: string | null;
    climateControllerId: string | null;
    humidifierId: string | null;
    variableExhaustId: string | null;
    targetTemperature: number | null;
    targetHumidity: number | null;
    targetCo2: number | null;
    humidifierWater: number | null;
    co2Remaining: number | null;
    humidifierManual: boolean;
    exhaustManualSpeed: number | null;
    autoWaterMode: 'timer' | 'sensor';
    autoWaterInterval: number;
    autoWaterThreshold: number;
    autoFertilizerEnabled: boolean;
    autoFertilizerTargetN: number;
    autoFertilizerTargetP: number;
    autoFertilizerTargetK: number;
    co2Mode: 'auto' | 'on' | 'off';
    coolerMode: 'on' | 'off';
    exhaustMode: 'off' | 'on' | 'auto';
    autoWaterEnabled: boolean;
    humidifierMode: 'auto' | 'on' | 'off';
    // ✅ UV/IR
    uvEnabled: boolean;
    irEnabled: boolean;
    uvIntensity: number;
    irIntensity: number;
  };
  season: Season;
  day: number;
  lastSyncTime: number;
  dailyStreak: number;
  lastDailyRewardDate: string;
  dailyQuests: DailyQuest[];
  externalTemperature: number;
  achievements: Achievement[];
  // Методы
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
  buySeed: (strainId: string) => boolean;
  buyEquipment: (type: string, id: string) => boolean;
  equipItem: (type: string, id: string) => void;
  unequipItem: (type: string) => void;
  setTimerHours: (onHour: number, offHour: number) => void;
  setLightDimLevel: (level: number | null) => void;
  setLightSpectrumMode: (mode: 'veg' | 'flower' | 'full' | null) => void;
  setLightManualOverride: (mode: 'on' | 'off' | null) => void;
  setTargetTemperature: (temp: number | null) => void;
  setTargetHumidity: (humidity: number | null) => void;
  setTargetCo2: (co2: number | null) => void;
  refillHumidifier: () => void;
  refillCo2: () => void;
  setHumidifierManual: (enabled: boolean) => void;
  setExhaustManualSpeed: (speed: number | null) => void;
  setAutoWaterMode: (mode: 'timer' | 'sensor') => void;
  setAutoWaterInterval: (seconds: number) => void;
  setAutoWaterThreshold: (threshold: number) => void;
  setAutoFertilizerEnabled: (enabled: boolean) => void;
  setAutoFertilizerTargetN: (value: number) => void;
  setAutoFertilizerTargetP: (value: number) => void;
  setAutoFertilizerTargetK: (value: number) => void;
  setCo2Mode: (mode: 'auto' | 'on' | 'off') => void;
  setCoolerMode: (mode: 'on' | 'off') => void;
  setCoolerTargetTemp: (temp: number | null) => void;
  setExhaustMode: (mode: 'off' | 'on' | 'auto') => void;
  setAutoWaterEnabled: (enabled: boolean) => void;
  setHumidifierMode: (mode: 'auto' | 'on' | 'off') => void;
  sellItem: (id: string) => boolean;
  getEquipmentBonus: () => { growthMultiplier: number; healthBonus: number; waterEfficiency: number };
  useTreatment: (id: string) => boolean;
  advanceDay: () => void;
  syncDay: () => void;
  // Daily rewards
  checkAndClaimDailyReward: () => { canClaim: boolean; reward: { coins: number; exp: number; streak: number; extra?: string } | null };
  claimDailyReward: () => void;
  generateDailyQuests: () => void;
  updateQuestProgress: (type: QuestType, amount?: number) => void;
  claimQuestReward: (questId: string) => boolean;
  getTodayDate: () => string;
  // Семена
  getSeedCount: (strainId: string) => number;
  useSeed: (strainId: string) => boolean;
  // Внешняя температура
  setExternalTemperature: (temp: number) => void;
  // Достижения
  addAchievementProgress: (category: AchievementCategory, amount?: number, strainId?: string) => void;
  claimAchievement: (id: string) => boolean;
  getAchievements: () => Achievement[];
  // UV/IR методы
  setUVEnabled: (enabled: boolean) => void;
  setIREnabled: (enabled: boolean) => void;
  setUVIntensity: (value: number) => void;
  setIRIntensity: (value: number) => void;
  getUVBonus: () => number;
  getIRBonus: () => number;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      profile: INITIAL_PROFILE,
      inventory: [],
      selectedEquipment: {
        potId: null,
        lightId: null,
        substrateId: null,
        boxId: null,
        exhaustId: null,
        fanId: null,
        autoWaterId: null,
        autoFertilizerId: null,
        coolerId: null,
        coolerTargetTemp: null,
        co2GeneratorId: null,
        timerId: null,
        timerOnHour: 8,
        timerOffHour: 20,
        lightDimLevel: null,
        lightSpectrumMode: null,
        lightManualOverride: null,
        sensorCo2Id: null,
        sensorTempId: null,
        sensorHumidityId: null,
        sensorSubstrateId: null,
        climateControllerId: null,
        humidifierId: null,
        variableExhaustId: null,
        targetTemperature: null,
        targetHumidity: null,
        targetCo2: null,
        humidifierWater: null,
        co2Remaining: null,
        humidifierManual: false,
        exhaustManualSpeed: null,
        autoWaterMode: 'timer',
        autoWaterInterval: 3600,
        autoWaterThreshold: 40,
        autoFertilizerEnabled: false,
        autoFertilizerTargetN: 50,
        autoFertilizerTargetP: 50,
        autoFertilizerTargetK: 50,
        co2Mode: 'auto',
        coolerMode: 'on',
        exhaustMode: 'auto',
        autoWaterEnabled: true,
        humidifierMode: 'auto',
        uvEnabled: false,
        irEnabled: false,
        uvIntensity: 0,
        irIntensity: 0,
      },
      season: 'spring',
      day: 1,
      lastSyncTime: Date.now() / 1000,
      dailyStreak: 0,
      lastDailyRewardDate: '',
      dailyQuests: [],
      externalTemperature: 20,
      achievements: ACHIEVEMENTS.map(a => ({ ...a, current: 0, completed: false })),

      // ---- Методы ----
      addCoins: (amount) => {
        set((state) => ({
          profile: { ...state.profile, coins: state.profile.coins + amount }
        }));
        get().addAchievementProgress('coins', amount);
      },

      addExperience: (amount) =>
        set((state) => {
          const newExp = state.profile.experience + amount;
          const newLevel = Math.floor(newExp / 100) + 1;
          return {
            profile: {
              ...state.profile,
              experience: newExp,
              level: newLevel,
            }
          };
        }),

      buySeed: (strainId) => {
        const strain = SEED_STRAINS.find(s => s.id === strainId);
        if (!strain) return false;
        const { coins } = get().profile;
        if (coins < strain.price) return false;
        set((state) => ({
          profile: { ...state.profile, coins: state.profile.coins - strain.price }
        }));
        set((state) => {
          const existing = state.inventory.find(
            (item) => item.type === 'seed' && item.id === strainId
          );
          if (existing) {
            return {
              inventory: state.inventory.map((item) =>
                item.id === strainId && item.type === 'seed'
                  ? { ...item, quantity: item.quantity + 1 }
                  : item
              )
            };
          } else {
            return {
              inventory: [
                ...state.inventory,
                {
                  id: strainId,
                  type: 'seed',
                  name: strain.name,
                  quantity: 1
                }
              ]
            };
          }
        });
        return true;
      },

      // 🔥 ИСПРАВЛЕННЫЙ buyEquipment
      buyEquipment: (type, id) => {
        const shopMap: Record<string, any[]> = {
          'pot': EQUIPMENT_SHOP.pots,
          'light': EQUIPMENT_SHOP.lights,
          'substrate': EQUIPMENT_SHOP.substrates,
          'box': EQUIPMENT_SHOP.boxes,
          'ventilation': EQUIPMENT_SHOP.ventilations,
          'treatment': EQUIPMENT_SHOP.treatments,
          'automation': EQUIPMENT_SHOP.automations,
          'cooler': EQUIPMENT_SHOP.coolers,
          'co2': EQUIPMENT_SHOP.co2Generators,
          'timer': EQUIPMENT_SHOP.timers,
          'sensor': EQUIPMENT_SHOP.sensors,
          'climate': EQUIPMENT_SHOP.climateControllers,
          'humidifier': EQUIPMENT_SHOP.humidifiers,
          'variable-exhaust': EQUIPMENT_SHOP.variableExhausts,
        };

        const items = shopMap[type];
        if (!items) return false;

        const item = items.find((i) => i.id === id);
        if (!item) return false;

        const { coins } = get().profile;
        if (coins < item.price) return false;

        set((state) => ({
          profile: { ...state.profile, coins: state.profile.coins - item.price }
        }));

        // Определяем тип инвентаря
        let invType: InventoryItem['type'];
        if (type === 'treatment') invType = 'treatment';
        else if (type === 'pot') invType = 'pot';
        else if (type === 'light') invType = 'light';
        else if (type === 'substrate') invType = 'substrate';
        else if (type === 'box') invType = 'box';
        else if (type === 'ventilation') invType = 'exhaust'; // по умолчанию exhaust, но можно уточнять
        else if (type === 'automation') {
          // Проверяем id, чтобы определить water или fertilizer
          if (id.includes('water') || id.includes('капель')) invType = 'auto-water';
          else if (id.includes('fertilizer') || id.includes('дозатор')) invType = 'auto-fertilizer';
          else invType = 'auto-water'; // fallback
        }
        else if (type === 'cooler') invType = 'cooler';
        else if (type === 'co2') invType = 'co2';
        else if (type === 'timer') invType = 'timer';
        else if (type === 'sensor') {
          // Уточняем тип датчика по id (co2, temp, humidity, substrate)
          if (id.includes('co2')) invType = 'sensor';
          else if (id.includes('temp')) invType = 'sensor';
          else if (id.includes('humidity')) invType = 'sensor';
          else if (id.includes('substrate')) invType = 'sensor';
          else invType = 'sensor';
        }
        else if (type === 'climate') invType = 'climate';
        else if (type === 'humidifier') invType = 'humidifier';
        else if (type === 'variable-exhaust') invType = 'variable-exhaust';
        else invType = 'equipment';

        set((state) => {
          const existing = state.inventory.find(
            (inv) => inv.id === id && inv.type === invType
          );
          if (existing) {
            return {
              inventory: state.inventory.map((inv) =>
                inv.id === id && inv.type === invType
                  ? { ...inv, quantity: inv.quantity + 1 }
                  : inv
              )
            };
          } else {
            return {
              inventory: [
                ...state.inventory,
                {
                  id,
                  type: invType,
                  name: item.name,
                  quantity: 1,
                  equipment: type === 'treatment' ? undefined : item,
                }
              ]
            };
          }
        });

        return true;
      },

      equipItem: (type, id) => {
        const keyMap: Record<string, string> = {
          'pot': 'potId',
          'light': 'lightId',
          'substrate': 'substrateId',
          'box': 'boxId',
          'exhaust': 'exhaustId',
          'fan': 'fanId',
          'auto-water': 'autoWaterId',
          'auto-fertilizer': 'autoFertilizerId',
          'cooler': 'coolerId',
          'co2': 'co2GeneratorId',
          'timer': 'timerId',
          'sensor-co2': 'sensorCo2Id',
          'sensor-temp': 'sensorTempId',
          'sensor-humidity': 'sensorHumidityId',
          'sensor-substrate': 'sensorSubstrateId',
          'sensor': 'sensorCo2Id',
          'climate': 'climateControllerId',
          'humidifier': 'humidifierId',
          'variable-exhaust': 'variableExhaustId',
        };
        const key = keyMap[type];
        if (!key) return;
        set((state) => {
          let co2Remaining = state.selectedEquipment.co2Remaining;
          if (type === 'co2' && co2Remaining === null) {
            const item = state.inventory.find(i => i.id === id && i.type === 'equipment');
            if (item?.equipment && 'durationHours' in item.equipment) {
              co2Remaining = (item.equipment as any).durationHours || 0;
            } else {
              co2Remaining = 0;
            }
          }
          return {
            selectedEquipment: {
              ...state.selectedEquipment,
              [key]: id,
              ...(type === 'co2' ? { co2Remaining } : {}),
            }
          };
        });
        get().updateQuestProgress('equip');
      },

      unequipItem: (type) => {
        const keyMap: Record<string, string> = {
          'pot': 'potId',
          'light': 'lightId',
          'substrate': 'substrateId',
          'box': 'boxId',
          'exhaust': 'exhaustId',
          'fan': 'fanId',
          'auto-water': 'autoWaterId',
          'auto-fertilizer': 'autoFertilizerId',
          'cooler': 'coolerId',
          'co2': 'co2GeneratorId',
          'timer': 'timerId',
          'sensor-co2': 'sensorCo2Id',
          'sensor-temp': 'sensorTempId',
          'sensor-humidity': 'sensorHumidityId',
          'sensor-substrate': 'sensorSubstrateId',
          'sensor': 'sensorCo2Id',
          'climate': 'climateControllerId',
          'humidifier': 'humidifierId',
          'variable-exhaust': 'variableExhaustId',
        };
        const key = keyMap[type];
        if (!key) {
          console.warn(`[unequipItem] Неизвестный тип: ${type}`);
          return;
        }
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            [key]: null,
          }
        }));
      },

      // ---- Остальные методы (без изменений) ----
      setTimerHours: (onHour, offHour) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            timerOnHour: onHour,
            timerOffHour: offHour,
          }
        }));
      },

      setLightDimLevel: (level) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            lightDimLevel: level,
          }
        }));
      },

      setLightSpectrumMode: (mode) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            lightSpectrumMode: mode,
          }
        }));
      },

      setLightManualOverride: (mode) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            lightManualOverride: mode,
          }
        }));
      },

      setTargetTemperature: (temp) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            targetTemperature: temp,
          }
        }));
      },

      setTargetHumidity: (humidity) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            targetHumidity: humidity,
          }
        }));
      },

      setTargetCo2: (co2) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            targetCo2: co2,
          }
        }));
      },

      refillHumidifier: () => {
        const { selectedEquipment, inventory } = get();
        const humidifierId = selectedEquipment.humidifierId;
        if (!humidifierId) return;
        const item = inventory.find((i) => i.id === humidifierId && i.type === 'equipment');
        if (!item || !item.equipment || !('capacity' in item.equipment)) return;
        const capacity = (item.equipment as any).capacity || 3;
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            humidifierWater: capacity,
          }
        }));
        const { plants } = usePlantStore.getState();
        if (plants.length > 0) {
          plants.forEach(() => usePlantStore.getState().updateHumidifierWater(capacity));
        }
      },

      refillCo2: () => {
        const { selectedEquipment, inventory } = get();
        const co2Id = selectedEquipment.co2GeneratorId;
        if (!co2Id) return;
        const item = inventory.find((i) => i.id === co2Id && i.type === 'equipment');
        if (!item || !item.equipment || !('durationHours' in item.equipment)) return;
        const duration = (item.equipment as any).durationHours || 0;
        const { coins } = get().profile;
        if (coins < 50) return;
        set((state) => ({
          profile: { ...state.profile, coins: state.profile.coins - 50 },
          selectedEquipment: {
            ...state.selectedEquipment,
            co2Remaining: duration,
          }
        }));
      },

      setHumidifierManual: (enabled) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            humidifierManual: enabled,
          }
        }));
      },

      setExhaustManualSpeed: (speed) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            exhaustManualSpeed: speed,
          }
        }));
      },

      setAutoWaterMode: (mode) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoWaterMode: mode,
          }
        }));
      },

      setAutoWaterInterval: (seconds) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoWaterInterval: seconds,
          }
        }));
      },

      setAutoWaterThreshold: (threshold) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoWaterThreshold: threshold,
          }
        }));
      },

      setAutoFertilizerEnabled: (enabled) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoFertilizerEnabled: enabled,
          }
        }));
      },

      setAutoFertilizerTargetN: (value) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoFertilizerTargetN: Math.min(100, Math.max(0, value)),
          }
        }));
      },

      setAutoFertilizerTargetP: (value) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoFertilizerTargetP: Math.min(100, Math.max(0, value)),
          }
        }));
      },

      setAutoFertilizerTargetK: (value) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoFertilizerTargetK: Math.min(100, Math.max(0, value)),
          }
        }));
      },

      setCo2Mode: (mode) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            co2Mode: mode,
          }
        })),

      setCoolerMode: (mode) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            coolerMode: mode,
          }
        })),

      setCoolerTargetTemp: (temp) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            coolerTargetTemp: temp,
          }
        })),

      setExhaustMode: (mode) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            exhaustMode: mode,
          }
        })),

      setAutoWaterEnabled: (enabled) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoWaterEnabled: enabled,
          }
        })),

      setHumidifierMode: (mode) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            humidifierMode: mode,
          }
        })),

      sellItem: (id) => {
        const { inventory } = get();
        const itemIndex = inventory.findIndex((i) => i.id === id);
        if (itemIndex === -1) {
          console.warn(`[sellItem] Предмет с id ${id} не найден в инвентаре`);
          return false;
        }
        const item = inventory[itemIndex];

        const isEquipped = (() => {
          const eq = get().selectedEquipment;
          const keys = Object.keys(eq);
          for (const key of keys) {
            if (key.endsWith('Id') && eq[key as keyof typeof eq] === id) {
              return true;
            }
          }
          return false;
        })();

        if (isEquipped) {
          console.warn(`[sellItem] ${item.name} экипирован, продажа невозможна`);
          return false;
        }

        let price = 0;
        if (item.type === 'seed') {
          const strain = SEED_STRAINS.find(s => s.id === item.id);
          if (strain) price = strain.price;
        } else if (item.type === 'treatment') {
          const treatment = EQUIPMENT_SHOP.treatments.find(t => t.id === item.id);
          if (treatment) price = treatment.price;
        } else if (item.type === 'equipment' || item.type === 'light' || item.type === 'pot' || item.type === 'substrate' || item.type === 'box' || item.type === 'exhaust' || item.type === 'fan' || item.type === 'auto-water' || item.type === 'auto-fertilizer' || item.type === 'cooler' || item.type === 'co2' || item.type === 'timer' || item.type === 'sensor' || item.type === 'climate' || item.type === 'humidifier' || item.type === 'variable-exhaust') {
          const found = allShopItems.find(e => e.id === item.id);
          if (found) {
            price = found.price;
          } else {
            console.warn(`[sellItem] Предмет ${item.name} (${item.id}) не найден в магазине`);
          }
        }

        if (price === 0) {
          console.warn(`[sellItem] Цена для ${item.name} равна 0 или не найдена. Продажа невозможна.`);
          return false;
        }

        if (item.quantity > 1) {
          set((state) => ({
            inventory: state.inventory.map((inv) =>
              inv.id === id ? { ...inv, quantity: inv.quantity - 1 } : inv
            )
          }));
        } else {
          set((state) => ({
            inventory: state.inventory.filter((inv) => inv.id !== id)
          }));
        }

        const sellPrice = Math.floor(price / 2);
        set((state) => ({
          profile: { ...state.profile, coins: state.profile.coins + sellPrice }
        }));

        console.log(`[sellItem] ${item.name} продан за ${sellPrice} монет`);
        return true;
      },

      getEquipmentBonus: () => {
        const { selectedEquipment, inventory } = get();
        const bonus = { growthMultiplier: 1, healthBonus: 0, waterEfficiency: 1 };

        const findEquip = (id: string | null) => {
          if (!id) return null;
          const inv = inventory.find((item) => item.id === id && item.type === 'equipment');
          return inv?.equipment || null;
        };

        const pot = findEquip(selectedEquipment.potId) as Pot | null;
        const light = findEquip(selectedEquipment.lightId) as Light | null;
        const substrate = findEquip(selectedEquipment.substrateId) as Substrate | null;
        const box = findEquip(selectedEquipment.boxId) as Box | null;
        const exhaust = findEquip(selectedEquipment.exhaustId) as Ventilation | null;
        const fan = findEquip(selectedEquipment.fanId) as Ventilation | null;

        if (pot) {
          bonus.growthMultiplier *= (pot.bonusGrowth || 1);
          bonus.healthBonus += (pot.bonusHealth || 0);
          bonus.waterEfficiency *= (pot.volumeMultiplier || 1);
        }
        if (light) {
          const dimLevel = selectedEquipment.lightDimLevel ?? 100;
          const dimFactor = dimLevel / 100;
          bonus.growthMultiplier *= light.lightEfficiency * dimFactor;
        }
        if (substrate) {
          bonus.healthBonus += substrate.nutritionBonus;
          bonus.waterEfficiency *= substrate.waterRetention;
        }
        if (box) {
          if (box.climateControl) bonus.growthMultiplier *= 1.1;
        }
        if (exhaust) {
          bonus.growthMultiplier *= (exhaust.bonusGrowth || 1);
          bonus.healthBonus += (exhaust.bonusHealth || 0);
        }
        if (fan) {
          bonus.growthMultiplier *= (fan.bonusGrowth || 1);
          bonus.healthBonus += (fan.bonusHealth || 0);
        }

        return bonus;
      },

      useTreatment: (id) => {
        const { inventory } = get();
        const item = inventory.find((inv) => inv.id === id && inv.type === 'treatment');
        if (!item || item.quantity <= 0) return false;

        set((state) => ({
          inventory: state.inventory.map((inv) =>
            inv.id === id && inv.type === 'treatment'
              ? { ...inv, quantity: inv.quantity - 1 }
              : inv
          )
        }));
        get().addAchievementProgress('treatment', 1);
        return true;
      },

      // ---- Семена ----
      getSeedCount: (strainId) => {
        const item = get().inventory.find(i => i.id === strainId && i.type === 'seed');
        return item ? item.quantity : 0;
      },

      useSeed: (strainId) => {
        let success = false;
        set((state) => {
          const item = state.inventory.find(i => i.id === strainId && i.type === 'seed');
          if (!item || item.quantity <= 0) return state;
          const newInventory = state.inventory.map(i => {
            if (i.id === strainId && i.type === 'seed') {
              return { ...i, quantity: i.quantity - 1 };
            }
            return i;
          }).filter(i => i.quantity > 0 || i.type !== 'seed');
          success = true;
          return { inventory: newInventory };
        });
        return success;
      },

      // ---- Внешняя температура ----
      setExternalTemperature: (temp) => set({ externalTemperature: temp }),

      // ---- Достижения ----
      getAchievements: () => get().achievements,

      addAchievementProgress: (category, amount = 1, strainId) => {
        set((state) => {
          const updated = state.achievements.map((ach) => {
            if (ach.completed) return ach;
            if (ach.category !== category) return ach;

            if (category === 'strain' && strainId) {
              const isTomato = strainId.includes('tomato');
              const isWeed = strainId.includes('weed');
              if (ach.id.includes('tomato') && !isTomato) return ach;
              if (ach.id.includes('weed') && !isWeed) return ach;
            }

            const newCurrent = ach.current + amount;
            const completed = newCurrent >= ach.condition;
            return { ...ach, current: newCurrent, completed };
          });
          return { achievements: updated };
        });
      },

      claimAchievement: (id) => {
        let success = false;
        set((state) => {
          const ach = state.achievements.find(a => a.id === id);
          if (!ach || !ach.completed) return state;
          state.profile.coins += ach.reward.coins;
          state.profile.experience += ach.reward.exp;
          success = true;
          return state;
        });
        return success;
      },

      // ✅ UV/IR
      setUVEnabled: (enabled) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            uvEnabled: enabled,
          }
        })),

      setIREnabled: (enabled) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            irEnabled: enabled,
          }
        })),

      setUVIntensity: (value) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            uvIntensity: Math.max(0, Math.min(100, value)),
          }
        })),

      setIRIntensity: (value) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            irIntensity: Math.max(0, Math.min(100, value)),
          }
        })),

      getUVBonus: () => {
        const { uvEnabled, uvIntensity, lightId } = get().selectedEquipment;
        if (!uvEnabled || !lightId) return 0;
        const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
        if (!light || !light.hasUV) return 0;
        const maxUV = light.uvIntensity || 0;
        if (maxUV === 0) return 0;
        const factor = uvIntensity / maxUV;
        return factor * 0.05;
      },

      getIRBonus: () => {
        const { irEnabled, irIntensity, lightId } = get().selectedEquipment;
        if (!irEnabled || !lightId) return 0;
        const light = EQUIPMENT_SHOP.lights.find(l => l.id === lightId);
        if (!light || !light.hasIR) return 0;
        const maxIR = light.irIntensity || 0;
        if (maxIR === 0) return 0;
        const factor = irIntensity / maxIR;
        return factor * 0.1;
      },

      advanceDay: () => {
        set((state) => {
          const newDay = state.day + 1;
          let newSeason = state.season;
          if (newDay % 7 === 0) {
            const seasons: Season[] = ['spring', 'summer', 'autumn', 'winter'];
            const currentIdx = seasons.indexOf(state.season);
            newSeason = seasons[(currentIdx + 1) % 4];
          }
          return { day: newDay, season: newSeason };
        });
      },

      syncDay: () => {
        set((state) => {
          const now = Date.now() / 1000;
          const elapsed = now - state.lastSyncTime;
          const daysPassed = Math.floor(elapsed / DAY_DURATION_SECONDS);
          if (daysPassed > 0) {
            let newDay = state.day + daysPassed;
            let newSeason = state.season;
            for (let i = 0; i < daysPassed; i++) {
              const dayCheck = state.day + i;
              if (dayCheck % 7 === 0) {
                const seasons: Season[] = ['spring', 'summer', 'autumn', 'winter'];
                const currentIdx = seasons.indexOf(state.season);
                newSeason = seasons[(currentIdx + 1) % 4];
              }
            }
            return {
              day: newDay,
              season: newSeason,
              lastSyncTime: now,
            };
          }
          return { lastSyncTime: now };
        });
      },

      // ---- Daily Rewards ----
      getTodayDate: () => {
        const now = new Date();
        return now.toISOString().split('T')[0];
      },

      checkAndClaimDailyReward: () => {
        const today = get().getTodayDate();
        const lastDate = get().lastDailyRewardDate;
        const streak = get().dailyStreak;
        const canClaim = lastDate !== today;
        if (!canClaim) {
          return { canClaim: false, reward: null };
        }
        const day = streak + 1;
        let coins = 0, exp = 0, extra = '';
        if (day === 1) { coins = 50; exp = 10; }
        else if (day === 2) { coins = 75; exp = 15; }
        else if (day === 3) { coins = 100; exp = 20; }
        else if (day === 4) { coins = 150; exp = 25; }
        else if (day === 5) { coins = 200; exp = 30; extra = '🎁 Редкое семя'; }
        else if (day === 6) { coins = 250; exp = 35; }
        else if (day >= 7) { coins = 500; exp = 50; extra = '🏆 Достижение "Неделя в игре"'; }
        else { coins = 50; exp = 10; }
        return { canClaim: true, reward: { coins, exp, streak: day, extra } };
      },

      claimDailyReward: () => {
        const result = get().checkAndClaimDailyReward();
        if (!result.canClaim || !result.reward) return;
        const { coins, exp, streak, extra } = result.reward;
        get().addCoins(coins);
        get().addExperience(exp);
        set({
          dailyStreak: streak,
          lastDailyRewardDate: get().getTodayDate(),
        });
        if (streak === 5) {
          const rareStrainId = 'weed-blue-dream';
          get().buySeed(rareStrainId);
        }
        get().generateDailyQuests();
        console.log(`🎁 Ежедневная награда получена! День ${streak}, +${coins} монет, +${exp} опыта. ${extra || ''}`);
      },

      generateDailyQuests: () => {
        const questTemplates: Omit<DailyQuest, 'current' | 'completed'>[] = [
          { id: 'water1', type: 'water', description: 'Полей растение 3 раза', target: 3, reward: { coins: 40, exp: 10 } },
          { id: 'water2', type: 'water', description: 'Полей растение 5 раз', target: 5, reward: { coins: 60, exp: 15 } },
          { id: 'fertilize1', type: 'fertilize', description: 'Удобри растение 2 раза', target: 2, reward: { coins: 30, exp: 8 } },
          { id: 'fertilize2', type: 'fertilize', description: 'Удобри растение 4 раза', target: 4, reward: { coins: 50, exp: 12 } },
          { id: 'harvest1', type: 'harvest', description: 'Собери урожай 1 раз', target: 1, reward: { coins: 80, exp: 20 } },
          { id: 'harvest2', type: 'harvest', description: 'Собери урожай 2 раза', target: 2, reward: { coins: 120, exp: 30 } },
          { id: 'login1', type: 'login', description: 'Проведи в игре 5 минут', target: 5, reward: { coins: 30, exp: 5 } },
          { id: 'equip1', type: 'equip', description: 'Экипируй новое оборудование', target: 1, reward: { coins: 50, exp: 10 } },
        ];
        const shuffled = [...questTemplates].sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, 3).map((q, index) => ({
          ...q,
          id: q.id + '_' + Date.now() + '_' + index,
          current: 0,
          completed: false,
        }));
        set({ dailyQuests: selected });
        console.log('📋 Сгенерированы новые задания:', selected);
      },

      updateQuestProgress: (type: QuestType, amount: number = 1) => {
        const { dailyQuests } = get();
        let updated = false;
        const newQuests = dailyQuests.map((quest) => {
          if (quest.completed || quest.type !== type) return quest;
          const newCurrent = Math.min(quest.current + amount, quest.target);
          if (newCurrent >= quest.target) {
            updated = true;
            return { ...quest, current: newCurrent, completed: true };
          }
          updated = true;
          return { ...quest, current: newCurrent };
        });
        if (updated) {
          set({ dailyQuests: newQuests });
        }
      },

      claimQuestReward: (questId) => {
        const { dailyQuests } = get();
        const quest = dailyQuests.find(q => q.id === questId);
        if (!quest || !quest.completed) return false;
        set((state) => ({
          dailyQuests: state.dailyQuests.filter(q => q.id !== questId),
        }));
        get().addCoins(quest.reward.coins);
        get().addExperience(quest.reward.exp);
        console.log(`✅ Задание выполнено! Получено ${quest.reward.coins} монет, ${quest.reward.exp} опыта.`);
        return true;
      },
    }),
    { name: 'game-storage' }
  )
);