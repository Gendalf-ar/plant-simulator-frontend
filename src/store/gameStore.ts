import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Equipment, Pot, Light, Substrate, Box, Ventilation } from '../types/equipment';
import type { Season, Achievement, AchievementCategory } from '../types/game';
import { INITIAL_PROFILE } from '../data/initialData';
import { convertOldExperience, getLevel } from '../utils/levels';
import { keepSyncedAfterUpdate } from '../utils/saveSync';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { ICE } from '../config/equipment/extraction';
import { createProcessing } from './processing';
import type { ProcessingState } from './processing';
import { usePlantStore } from './plantStore';
import { DAY_DURATION_SECONDS } from '../utils/constants';
import { SEED_STRAINS } from '../data/seedData';
import { ACHIEVEMENTS } from '../data/achievements';
import { updateRosinAchievements, withNewAchievements } from '../utils/rosinAchievements';
import { getEquipSlot } from '../utils/equipSlot';
import { TUTORIAL_STEPS } from '../data/tutorial';
import type { TutorialStep } from '../data/tutorial';
import { getSeasonAfter } from '../utils/weather';
import { fillOrders, findOrderFor, isOrderDone, MAX_ORDERS, ORDER_PAUSE_MS } from '../data/orders';
import type { CustomerOrder } from '../data/orders';
import type { SeedStrain } from '../config/seeds/types';

const allShopItems = Object.values(EQUIPMENT_SHOP).flatMap((category: any) =>
  Array.isArray(category) ? category : []
);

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

interface InventoryItem {
  id: string;
  type: 'seed' | 'equipment' | 'treatment' | 'fertilizer' | 'phAdjuster' | 'phMeter' | 'tdsMeter' | 'autoPHMeter' | 'autoTDSMeter';
  name: string;
  quantity: number;
  equipment?: Equipment;
}

interface GameState extends ProcessingState {
  /** Пройденные шаги обучения */
  tutorialDone: TutorialStep[];
  completeTutorialStep: (step: TutorialStep) => void;
  skipTutorial: () => void;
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
    uvEnabled: boolean;
    irEnabled: boolean;
    uvIntensity: number;
    irIntensity: number;
    exhaustCurrentPower: number | null;
    tankCapacity: number;
    tankWater: number;
    tankFertilizerAmount: number;
    tankPH: number;
    tankTDS: number;
    targetPH: number | null;
    phMeterId: string | null;
    tdsMeterId: string | null;
    autoPHMeterId: string | null;
    autoTDSMeterId: string | null;
    tankNPK: { n: number; p: number; k: number };
  };
  climate: {
    temperature: number;
    humidity: number;
    co2: number;
  };
  season: Season;
  day: number;
  lastSyncTime: number;
  dailyStreak: number;
  lastDailyRewardDate: string;
  dailyQuests: DailyQuest[];
  questsDate: string;
  externalTemperature: number;
  baseExternalTemperature: number;
  achievements: Achievement[];
  orders: CustomerOrder[];
  /** Раньше этого времени новые заказы не приходят */
  nextOrdersAt: number;
  /** Убирает просроченные заказы и приносит новые */
  refreshOrders: () => void;
  /** Засчитывает урожай в подходящий заказ и возвращает его */
  deliverHarvest: (strain: SeedStrain, quality: number) => CustomerOrder | null;
  claimOrder: (id: string) => CustomerOrder | null;
  declineOrder: (id: string) => void;
  /** Номера подарков от друзей, которые уже получены */
  receivedGifts: number[];
  receiveGift: (id: number, coins: number) => boolean;
  // Методы
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
  buySeed: (strainId: string) => boolean;
  addSeed: (strainId: string) => boolean;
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
  /** Сколько штук можно продать: без экипированных и занятых растениями */
  getSpareQuantity: (id: string) => number;
  sellItem: (id: string) => boolean;
  getEquipmentBonus: () => { growthMultiplier: number; healthBonus: number; nutritionBonus: number };
  useTreatment: (id: string) => boolean;
  advanceDay: () => void;
  syncDay: () => void;
  checkAndClaimDailyReward: () => { canClaim: boolean; reward: { coins: number; exp: number; streak: number; extra?: string } | null };
  claimDailyReward: () => void;
  generateDailyQuests: () => void;
  updateQuestProgress: (type: QuestType, amount?: number) => void;
  claimQuestReward: (questId: string) => boolean;
  getTodayDate: () => string;
  getCurrentStreak: () => number;
  getSeedCount: (strainId: string) => number;
  useSeed: (strainId: string) => boolean;
  setExternalTemperature: (temp: number) => void;
  setBaseExternalTemperature: (temp: number) => void;
  addAchievementProgress: (category: AchievementCategory, amount?: number, strainId?: string) => void;
  claimAchievement: (id: string) => boolean;
  getAchievements: () => Achievement[];
  setUVEnabled: (enabled: boolean) => void;
  setIREnabled: (enabled: boolean) => void;
  setUVIntensity: (value: number) => void;
  setIRIntensity: (value: number) => void;
  getUVBonus: () => number;
  getIRBonus: () => number;
  refillTank: () => void;
  useWaterFromTank: (volume: number) => boolean;
  addFertilizerToTank: (fertilizerId: string, amountMl: number) => void;
  addPHAdjuster: (adjusterId: string, amountMl: number) => void;
  setTargetPH: (target: number | null) => void;
  setPHMeter: (id: string | null) => void;
  setTDSMeter: (id: string | null) => void;
  setAutoPHMeter: (id: string | null) => void;
  setAutoTDSMeter: (id: string | null) => void;
}

// Набор новичка: без бокса, горшка и субстрата посадить семя нельзя,
// а стартовых монет может не хватить и на семя, и на горшок
const STARTER_KIT = [
  { slot: 'box', key: 'boxId', item: EQUIPMENT_SHOP.boxes[0] },
  { slot: 'pot', key: 'potId', item: EQUIPMENT_SHOP.pots[0] },
  { slot: 'substrate', key: 'substrateId', item: EQUIPMENT_SHOP.substrates[0] },
] as const;

// Подарок новичку: быстрый сорт и флакон удобрения, чтобы первый урожай был в первый же вечер
const WELCOME_GIFT: InventoryItem[] = [
  { id: 'tomato-skorospelka', type: 'seed', name: 'Скороспелка', quantity: 1 },
  { id: 'fertilizer-veg-basic', type: 'fertilizer', name: 'Вегетационное (базовое)', quantity: 1000 },
];

const DEFAULT_AUTO_WATER_INTERVAL = 120;

/** Добавляет в инвентарь и экипирует то, чего из набора новичка не хватает */
const withStarterKit = <T extends Pick<GameState, 'inventory' | 'selectedEquipment'>>(state: T): T => {
  const inventory = [...state.inventory];
  const selectedEquipment = { ...state.selectedEquipment };
  for (const { slot, key, item } of STARTER_KIT) {
    let owned = inventory.find((i) => getEquipSlot(i.id) === slot);
    if (!owned) {
      owned = { id: item.id, type: 'equipment', name: item.name, quantity: 1, equipment: item };
      inventory.push(owned);
    }
    if (!selectedEquipment[key]) selectedEquipment[key] = owned.id;
  }
  return { ...state, inventory, selectedEquipment };
};

// Слоты для достижения «Полный комплект»
const ACHIEVEMENT_SLOTS = [
  'potId', 'lightId', 'substrateId', 'boxId', 'exhaustId', 'fanId', 'autoWaterId', 'autoFertilizerId',
  'coolerId', 'co2GeneratorId', 'timerId', 'sensorCo2Id', 'sensorTempId', 'sensorHumidityId',
  'sensorSubstrateId', 'climateControllerId', 'humidifierId', 'variableExhaustId',
] as const;

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => withStarterKit<GameState>({
      ...createProcessing<GameState>(set, get),
      tutorialDone: [],
      completeTutorialStep: (step) => {
        const done = get().tutorialDone;
        if (done.includes(step)) return;
        // Собранный урожай значит, что основы уже понятны
        set({ tutorialDone: step === 'harvest' ? [...TUTORIAL_STEPS] : [...done, step] });
      },
      skipTutorial: () => set({ tutorialDone: [...TUTORIAL_STEPS] }),

      profile: INITIAL_PROFILE,
      inventory: WELCOME_GIFT.map((item) => ({ ...item })),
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
        autoWaterInterval: DEFAULT_AUTO_WATER_INTERVAL,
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
        exhaustCurrentPower: null,
        tankCapacity: 5,
        tankWater: 5,
        tankFertilizerAmount: 0,
        tankPH: 7.0,
        tankTDS: 0,
        targetPH: null,
        phMeterId: null,
        tdsMeterId: null,
        autoPHMeterId: null,
        autoTDSMeterId: null,
        tankNPK: { n: 0, p: 0, k: 0 },
      },
      climate: {
        temperature: 25,
        humidity: 60,
        co2: 400,
      },
      season: 'spring',
      day: 1,
      lastSyncTime: Date.now() / 1000,
      dailyStreak: 0,
      lastDailyRewardDate: '',
      dailyQuests: [],
      questsDate: '',
      externalTemperature: 20,
      baseExternalTemperature: 20,
      achievements: ACHIEVEMENTS.map(a => ({ ...a, current: 0, completed: false, claimed: false })),
      receivedGifts: [],
      // Монеты и отметка о подарке меняются вместе, поэтому в любом сохранении они сходятся
      receiveGift: (id, coins) => {
        if (get().receivedGifts.includes(id)) return false;
        set((state) => ({
          receivedGifts: [...state.receivedGifts, id],
          profile: { ...state.profile, coins: state.profile.coins + coins },
        }));
        return true;
      },

      orders: [],
      nextOrdersAt: 0,

      refreshOrders: () => {
        const { orders, nextOrdersAt, profile } = get();
        const now = Date.now();
        const active = orders.filter((o) => isOrderDone(o) || o.expiresAt > now);
        if (active.length < MAX_ORDERS && now >= nextOrdersAt) set({ orders: fillOrders(active, profile.level) });
        else if (active.length < orders.length) set({ orders: active });
      },

      deliverHarvest: (strain, quality) => {
        const order = findOrderFor(get().orders, strain, quality);
        if (!order) return null;
        const updated = { ...order, delivered: order.delivered + 1 };
        set((state) => ({ orders: state.orders.map((o) => (o.id === order.id ? updated : o)) }));
        return updated;
      },

      claimOrder: (id) => {
        const order = get().orders.find((o) => o.id === id);
        if (!order || !isOrderDone(order)) return null;
        set((state) => ({ orders: state.orders.filter((o) => o.id !== id), nextOrdersAt: Date.now() + ORDER_PAUSE_MS }));
        get().addCoins(order.coins);
        get().addExperience(order.exp);
        return order;
      },

      declineOrder: (id) =>
        set((state) => ({ orders: state.orders.filter((o) => o.id !== id), nextOrdersAt: Date.now() + ORDER_PAUSE_MS })),

      // ---------- Базовые методы (без изменений) ----------
      addCoins: (amount) => {
        set((state) => ({
          profile: { ...state.profile, coins: state.profile.coins + amount }
        }));
        get().addAchievementProgress('coins', amount);
      },

      addExperience: (amount) =>
        set((state) => {
          const newExp = state.profile.experience + amount;
          const newLevel = getLevel(newExp);
          return {
            profile: {
              ...state.profile,
              experience: newExp,
              level: newLevel,
            },
            achievements: state.achievements.map((ach) =>
              ach.category === 'level' && !ach.completed
                ? { ...ach, current: Math.min(newLevel, ach.condition), completed: newLevel >= ach.condition }
                : ach
            ),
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
        get().addSeed(strainId);
        return true;
      },

      // Добавляет семя в инвентарь бесплатно (подарки и награды)
      addSeed: (strainId) => {
        const strain = SEED_STRAINS.find(s => s.id === strainId);
        if (!strain) return false;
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

      // 🔥 ИСПРАВЛЕННЫЙ buyEquipment – для лечения сохраняется equipment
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
          'fertilizer': EQUIPMENT_SHOP.fertilizers,
          'phAdjuster': EQUIPMENT_SHOP.phAdjusters,
          'phMeter': EQUIPMENT_SHOP.phMeters,
          'tdsMeter': EQUIPMENT_SHOP.tdsMeters,
          'autoPHMeter': EQUIPMENT_SHOP.autoPHMeters,
          'autoTDSMeter': EQUIPMENT_SHOP.autoTDSMeters,
          'press': EQUIPMENT_SHOP.presses,
          'pressSupply': EQUIPMENT_SHOP.pressSupplies,
          'drying': EQUIPMENT_SHOP.dryingRacks,
          'extraction': EQUIPMENT_SHOP.extraction,
          'freezer': EQUIPMENT_SHOP.freezers,
        };

        const items = shopMap[type];
        if (!items) {
          console.warn(`[buyEquipment] Неизвестный тип: ${type}`);
          return false;
        }

        const item = items.find((i) => i.id === id);
        if (!item) {
          console.warn(`[buyEquipment] Товар с id ${id} не найден в категории ${type}`);
          return false;
        }

        const { coins } = get().profile;
        if (coins < item.price) return false;

        set((state) => ({
          profile: { ...state.profile, coins: state.profile.coins - item.price }
        }));

        let invType: InventoryItem['type'];
        if (type === 'treatment') invType = 'treatment';
        else if (type === 'fertilizer') invType = 'fertilizer';
        else if (type === 'phAdjuster') invType = 'phAdjuster';
        else if (type === 'phMeter') invType = 'phMeter';
        else if (type === 'tdsMeter') invType = 'tdsMeter';
        else if (type === 'autoPHMeter') invType = 'autoPHMeter';
        else if (type === 'autoTDSMeter') invType = 'autoTDSMeter';
        else invType = 'equipment';

        let quantityToAdd: number = item.packSize ?? 1;
        if (invType === 'fertilizer') {
          const config = EQUIPMENT_SHOP.fertilizers.find(f => f.id === id);
          quantityToAdd = config?.volumePerUnit || 1000;
        } else if (invType === 'phAdjuster') {
          const config = EQUIPMENT_SHOP.phAdjusters.find(p => p.id === id);
          quantityToAdd = config?.volumePerUnit || 1000;
        }

        set((state) => {
          const existing = state.inventory.find(
            (inv) => inv.id === id && inv.type === invType
          );
          if (existing) {
            return {
              inventory: state.inventory.map((inv) =>
                inv.id === id && inv.type === invType
                  ? { ...inv, quantity: inv.quantity + quantityToAdd }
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
                  quantity: quantityToAdd,
                  // 🔥 Для лечения сохраняем equipment (для остальных расходников – undefined)
                  equipment: (invType === 'fertilizer' || invType === 'phAdjuster' || invType === 'phMeter' || invType === 'tdsMeter' || invType === 'autoPHMeter' || invType === 'autoTDSMeter')
                    ? undefined
                    : item,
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
          'ph-meter': 'phMeterId',
          'tds-meter': 'tdsMeterId',
          'auto-ph-meter': 'autoPHMeterId',
          'auto-tds-meter': 'autoTDSMeterId',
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
          let newTankCapacity = state.selectedEquipment.tankCapacity;
          let newTankWater = state.selectedEquipment.tankWater;
          if (type === 'auto-water' || type === 'auto-fertilizer') {
            newTankCapacity = 10;
            if (newTankWater > newTankCapacity) {
              newTankWater = newTankCapacity;
            }
          }
          return {
            selectedEquipment: {
              ...state.selectedEquipment,
              [key]: id,
              ...(type === 'co2' ? { co2Remaining } : {}),
              ...(type === 'auto-water' || type === 'auto-fertilizer' ? { tankCapacity: newTankCapacity, tankWater: newTankWater } : {}),
            }
          };
        });
        get().updateQuestProgress('equip');
        const equipped = get().selectedEquipment;
        if (ACHIEVEMENT_SLOTS.every((slot) => equipped[slot])) {
          get().addAchievementProgress('equipment', 1);
        }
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
          'ph-meter': 'phMeterId',
          'tds-meter': 'tdsMeterId',
          'auto-ph-meter': 'autoPHMeterId',
          'auto-tds-meter': 'autoTDSMeterId',
        };
        const key = keyMap[type];
        if (!key) {
          console.warn(`[unequipItem] Неизвестный тип: ${type}`);
          return;
        }
        set((state) => {
          let newTankCapacity = state.selectedEquipment.tankCapacity;
          let newTankWater = state.selectedEquipment.tankWater;
          if (type === 'auto-water' || type === 'auto-fertilizer') {
            // Большой бак остаётся, пока экипировано второе устройство автоматики
            const other = type === 'auto-water' ? state.selectedEquipment.autoFertilizerId : state.selectedEquipment.autoWaterId;
            newTankCapacity = other ? 10 : 5;
            if (newTankWater > newTankCapacity) {
              newTankWater = newTankCapacity;
            }
          }
          return {
            selectedEquipment: {
              ...state.selectedEquipment,
              [key]: null,
              ...(type === 'auto-water' || type === 'auto-fertilizer' ? { tankCapacity: newTankCapacity, tankWater: newTankWater } : {}),
            }
          };
        });
      },

      // ---------- Остальные методы (без изменений) ----------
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

      getSpareQuantity: (id): number => {
        const { inventory, selectedEquipment } = get();
        const owned = inventory.find((i) => i.id === id)?.quantity ?? 0;
        const equipped = Object.entries(selectedEquipment).some(([key, value]) => key.endsWith('Id') && value === id) ? 1 : 0;
        const plants = usePlantStore.getState().plants;
        // Горшок нужен каждому растению свой, субстрат один на всех
        const pots = plants.filter((p) => p.potId === id).length;
        const substrate = plants.some((p) => p.substrateId === id) ? 1 : 0;
        return Math.max(0, owned - Math.max(equipped, pots, substrate));
      },

      sellItem: (id) => {
        const { inventory } = get();
        const itemIndex = inventory.findIndex((i) => i.id === id);
        if (itemIndex === -1) {
          console.warn(`[sellItem] Предмет с id ${id} не найден в инвентаре`);
          return false;
        }
        const item = inventory[itemIndex];

        if (get().getSpareQuantity(id) <= 0) {
          console.warn(`[sellItem] ${item.name} экипирован или занят растением, продажа невозможна`);
          return false;
        }

        let price = 0;
        if (item.type === 'seed') {
          const strain = SEED_STRAINS.find(s => s.id === item.id);
          if (strain) price = strain.price;
        } else if (item.type === 'treatment') {
          const treatment = EQUIPMENT_SHOP.treatments.find(t => t.id === item.id);
          if (treatment) price = treatment.price;
        } else if (item.type === 'equipment' || item.type === 'fertilizer' || item.type === 'phAdjuster' || item.type === 'phMeter' || item.type === 'tdsMeter' || item.type === 'autoPHMeter' || item.type === 'autoTDSMeter') {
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

        // Удобрения и pH-регуляторы хранятся в миллилитрах и продаются флаконами, мешки и бумага – упаковками
        const unit =
          EQUIPMENT_SHOP.fertilizers.find(f => f.id === id)?.volumePerUnit ??
          EQUIPMENT_SHOP.phAdjusters.find(p => p.id === id)?.volumePerUnit ??
          EQUIPMENT_SHOP.pressSupplies.find(s => s.id === id)?.packSize ??
          (id === ICE.id ? ICE.packSize : undefined) ??
          1;
        const amount = Math.min(item.quantity, unit);
        const sellPrice = Math.floor((price / 2) * (amount / unit));
        if (sellPrice <= 0) return false;

        set((state) => ({
          inventory: state.inventory
            .map((inv) => (inv.id === id ? { ...inv, quantity: inv.quantity - amount } : inv))
            .filter((inv) => inv.id !== id || inv.quantity > 0),
          profile: { ...state.profile, coins: state.profile.coins + sellPrice }
        }));

        console.log(`[sellItem] ${item.name} продан за ${sellPrice} монет`);
        return true;
      },

      getEquipmentBonus: () => {
        const { selectedEquipment, inventory } = get();
        const bonus = { growthMultiplier: 1, healthBonus: 0, nutritionBonus: 1 };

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
        }
        if (light) {
          const dimLevel = selectedEquipment.lightDimLevel ?? 100;
          const dimFactor = dimLevel / 100;
          bonus.growthMultiplier *= light.lightEfficiency * dimFactor;
        }
        if (substrate) {
          bonus.nutritionBonus = substrate.nutritionBonus;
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
          ).filter((inv) => inv.type !== 'treatment' || inv.quantity > 0)
        }));
        get().addAchievementProgress('treatment', 1);
        return true;
      },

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

      setExternalTemperature: (temp) => set({ externalTemperature: temp }),
      setBaseExternalTemperature: (temp) => set({ baseExternalTemperature: temp }),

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
        const ach = get().achievements.find(a => a.id === id);
        if (!ach || !ach.completed || ach.claimed) return false;
        set((state) => ({
          achievements: state.achievements.map(a => (a.id === id ? { ...a, claimed: true } : a)),
        }));
        get().addCoins(ach.reward.coins);
        get().addExperience(ach.reward.exp);
        return true;
      },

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
        set((state) => ({ day: state.day + 1, season: getSeasonAfter(state.season, state.day, 1) }));
      },

      syncDay: () => {
        const { day, season, lastSyncTime } = get();
        const now = Date.now() / 1000;
        const daysPassed = Math.floor((now - lastSyncTime) / DAY_DURATION_SECONDS);
        if (daysPassed <= 0) return;

        set({
          day: day + daysPassed,
          season: getSeasonAfter(season, day, daysPassed),
          // Остаток неполного дня сохраняем, иначе при частых вызовах день не наступит
          lastSyncTime: lastSyncTime + daysPassed * DAY_DURATION_SECONDS,
        });
      },

      getTodayDate: () => {
        const now = new Date();
        return now.toISOString().split('T')[0];
      },

      // Серия живёт, только если награду забрали сегодня или вчера
      getCurrentStreak: () => {
        const { dailyStreak, lastDailyRewardDate } = get();
        const today = get().getTodayDate();
        const yesterday = new Date(Date.parse(today) - 24 * 3600 * 1000).toISOString().split('T')[0];
        return lastDailyRewardDate === today || lastDailyRewardDate === yesterday ? dailyStreak : 0;
      },

      checkAndClaimDailyReward: () => {
        const today = get().getTodayDate();
        const lastDate = get().lastDailyRewardDate;
        const streak = get().getCurrentStreak();
        const canClaim = lastDate !== today;
        if (!canClaim) return { canClaim: false, reward: null };
        const day = streak + 1;
        let coins = 0, exp = 0, extra = '';
        if (day === 1) { coins = 50; exp = 10; }
        else if (day === 2) { coins = 75; exp = 15; }
        else if (day === 3) { coins = 100; exp = 20; }
        else if (day === 4) { coins = 150; exp = 25; }
        else if (day === 5) { coins = 200; exp = 30; extra = 'Редкое семя'; }
        else if (day === 6) { coins = 250; exp = 35; }
        else if (day >= 7) { coins = 500; exp = 50; extra = 'Достижение "Неделя в игре"'; }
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
          get().addSeed(rareStrainId);
        }
        get().generateDailyQuests();
        console.log(`🎁 Ежедневная награда получена! День ${streak}, +${coins} монет, +${exp} опыта. ${extra || ''}`);
      },

      // Новые задания появляются раз в день
      generateDailyQuests: () => {
        if (get().questsDate === get().getTodayDate()) return;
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
        // Выполненные, но не полученные задания остаются
        set((state) => ({
          dailyQuests: [...state.dailyQuests.filter((q) => q.completed), ...selected],
          questsDate: get().getTodayDate(),
        }));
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
        if (updated) set({ dailyQuests: newQuests });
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

      // ---------- Бак и полив (без изменений) ----------
      refillTank: () => {
        set((state) => {
          const capacity = state.selectedEquipment.tankCapacity ?? 5;
          const currentWater = state.selectedEquipment.tankWater ?? 0;
          const currentTDS = state.selectedEquipment.tankTDS ?? 0;
          const currentNPK = state.selectedEquipment.tankNPK || { n: 0, p: 0, k: 0 };
          let newTDS = currentTDS;
          let newNPK = { ...currentNPK };

          if (currentWater < capacity && currentWater > 0) {
            const dilutionFactor = currentWater / capacity;
            newTDS = currentTDS * dilutionFactor;
            newNPK = {
              n: currentNPK.n * dilutionFactor,
              p: currentNPK.p * dilutionFactor,
              k: currentNPK.k * dilutionFactor,
            };
          } else if (currentWater === 0) {
            newTDS = 0;
            newNPK = { n: 0, p: 0, k: 0 };
          }

          return {
            selectedEquipment: {
              ...state.selectedEquipment,
              tankWater: capacity,
              tankTDS: newTDS,
              tankNPK: newNPK,
            }
          };
        });
        const capacity = get().selectedEquipment.tankCapacity ?? 5;
        console.log(`[refillTank] Бак наполнен до ${capacity} л, NPK разбавлен`);
      },

      useWaterFromTank: (volume) => {
        const state = get();
        const currentWater = state.selectedEquipment.tankWater ?? 0;
        if (currentWater < volume) {
          console.warn(`[useWaterFromTank] Недостаточно воды: ${currentWater} л, требуется ${volume} л`);
          return false;
        }

        const newWater = currentWater - volume;
        const currentFertilizer = state.selectedEquipment.tankFertilizerAmount ?? 0;
        let newFertilizer = currentFertilizer;
        if (currentWater > 0 && currentFertilizer > 0) {
          const consumed = (currentFertilizer / currentWater) * volume;
          newFertilizer = Math.max(0, currentFertilizer - consumed);
        }

        set({
          selectedEquipment: {
            ...state.selectedEquipment,
            tankWater: newWater,
            tankFertilizerAmount: newFertilizer,
          }
        });

        console.log(`[useWaterFromTank] Израсходовано ${volume} л воды, ${(currentFertilizer - newFertilizer).toFixed(1)} мл удобрений. Осталось: ${newWater} л, ${newFertilizer.toFixed(1)} мл удобрений.`);
        return true;
      },

      addFertilizerToTank: (fertilizerId, amountMl) => {
        const { inventory, selectedEquipment } = get();
        const item = inventory.find(i => i.id === fertilizerId && i.type === 'fertilizer');
        if (!item) {
          console.warn(`[addFertilizerToTank] Удобрение ${fertilizerId} не найдено`);
          return;
        }
        if (item.quantity < amountMl) {
          console.warn(`[addFertilizerToTank] Недостаточно удобрений: доступно ${item.quantity} мл, запрошено ${amountMl} мл`);
          return;
        }

        const config = EQUIPMENT_SHOP.fertilizers.find(f => f.id === fertilizerId);
        if (!config) {
          console.warn(`[addFertilizerToTank] Конфиг для ${fertilizerId} не найден`);
          return;
        }

        const newQuantity = item.quantity - amountMl;
        const newInventory = inventory.map(i => {
          if (i.id === fertilizerId && i.type === 'fertilizer') {
            return { ...i, quantity: newQuantity };
          }
          return i;
        }).filter(i => i.quantity > 0 || (i.type !== 'fertilizer' && i.type !== 'phAdjuster'));

        set({ inventory: newInventory });

        const currentWater = selectedEquipment.tankWater ?? 0;
        const currentNPK = selectedEquipment.tankNPK || { n: 0, p: 0, k: 0 };
        const currentTDS = selectedEquipment.tankTDS ?? 0;

        const waterVolume = currentWater > 0 ? currentWater : 1;

        if (waterVolume === 0) {
          const newAmount = selectedEquipment.tankFertilizerAmount + amountMl;
          set((state) => ({
            selectedEquipment: {
              ...state.selectedEquipment,
              tankFertilizerAmount: newAmount,
              tankTDS: 0,
              tankNPK: { n: 0, p: 0, k: 0 },
            }
          }));
          console.log(`[addFertilizerToTank] Добавлено ${amountMl} мл удобрений, но воды нет, NPK не учитывается`);
          return;
        }

        const addedN = amountMl * 1000 * (config.npkPercent.n / 100);
        const addedP = amountMl * 1000 * (config.npkPercent.p / 100);
        const addedK = amountMl * 1000 * (config.npkPercent.k / 100);

        const currentN = currentNPK.n * waterVolume;
        const currentP = currentNPK.p * waterVolume;
        const currentK = currentNPK.k * waterVolume;

        const newN = currentN + addedN;
        const newP = currentP + addedP;
        const newK = currentK + addedK;

        const newNPK = {
          n: newN / waterVolume,
          p: newP / waterVolume,
          k: newK / waterVolume,
        };

        const tdsIncrease = amountMl * 10;
        const newTDS = Math.min(2000, currentTDS + tdsIncrease);
        const newAmount = selectedEquipment.tankFertilizerAmount + amountMl;

        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            tankFertilizerAmount: newAmount,
            tankTDS: newTDS,
            tankNPK: newNPK,
          }
        }));

        console.log(`[addFertilizerToTank] Добавлено ${amountMl} мл ${config.name}. Новый NPK: N=${newNPK.n.toFixed(1)} ppm, P=${newNPK.p.toFixed(1)} ppm, K=${newNPK.k.toFixed(1)} ppm, TDS=${newTDS} ppm`);
      },

      addPHAdjuster: (adjusterId, amountMl) => {
        const { inventory, selectedEquipment } = get();
        const item = inventory.find(i => i.id === adjusterId && i.type === 'phAdjuster');
        if (!item) {
          console.warn(`[addPHAdjuster] PH-регулятор ${adjusterId} не найден`);
          return;
        }
        if (item.quantity < amountMl) {
          console.warn(`[addPHAdjuster] Недостаточно PH-регулятора: доступно ${item.quantity} мл, запрошено ${amountMl} мл`);
          return;
        }

        const newQuantity = item.quantity - amountMl;
        const newInventory = inventory.map(i => {
          if (i.id === adjusterId && i.type === 'phAdjuster') {
            return { ...i, quantity: newQuantity };
          }
          return i;
        }).filter(i => i.quantity > 0 || (i.type !== 'phAdjuster' && i.type !== 'fertilizer'));

        set({ inventory: newInventory });

        const config = EQUIPMENT_SHOP.phAdjusters.find(p => p.id === adjusterId);
        const strength = config?.strength || 0.1;
        const isUp = adjusterId.includes('ph-up');
        let newPH = selectedEquipment.tankPH;
        const delta = amountMl * strength;
        if (isUp) {
          newPH = Math.min(14, newPH + delta);
        } else {
          newPH = Math.max(0, newPH - delta);
        }

        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            tankPH: newPH,
          }
        }));

        console.log(`[addPHAdjuster] Добавлено ${amountMl} мл ${item.name}. Новый pH: ${newPH.toFixed(1)}`);
      },

      setTargetPH: (target) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            targetPH: target,
          }
        })),

      setPHMeter: (id) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            phMeterId: id,
          }
        })),

      setTDSMeter: (id) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            tdsMeterId: id,
          }
        })),

      setAutoPHMeter: (id) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoPHMeterId: id,
          }
        })),

      setAutoTDSMeter: (id) =>
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoTDSMeterId: id,
          }
        })),
    }),
    {
      name: 'game-storage',
      version: 4,
      // Новые достижения появляются и у тех, кто играл раньше
      merge: (saved, current) => {
        const state = { ...current, ...(saved as Partial<GameState>) };
        return { ...state, achievements: updateRosinAchievements(withNewAchievements(state.achievements), state) };
      },
      // Старые сохранения: выдаём недостающий набор новичка, подарок и рабочий интервал автополива
      migrate: (saved, version) => {
        const state = withStarterKit(saved as GameState);
        const eq = state.selectedEquipment;
        const profile = version < 4
          ? { ...state.profile, experience: convertOldExperience(state.profile.experience) }
          : state.profile;
        const updated = {
          ...state,
          profile,
          // Кто уже собирал урожай, тому обучение не нужно
          tutorialDone: state.profile.totalHarvests > 0 ? [...TUTORIAL_STEPS] : state.tutorialDone ?? [],
          inventory: [
            ...state.inventory.filter((i) => i.quantity > 0),
            ...WELCOME_GIFT.filter((gift) => version < 2 && !state.inventory.some((i) => i.id === gift.id && i.quantity > 0)),
          ],
          selectedEquipment: {
            ...eq,
            autoWaterInterval: !eq.autoWaterInterval || eq.autoWaterInterval === 3600 ? DEFAULT_AUTO_WATER_INTERVAL : eq.autoWaterInterval,
          },
        };
        keepSyncedAfterUpdate(state, updated);
        return updated;
      },
    }
  )
);