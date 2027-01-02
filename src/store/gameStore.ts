import { findPart } from '../utils/hydro';
import { getNow } from '../utils/clock';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Equipment, HelperKind, Pot, Light, Substrate, Box, Ventilation } from '../types/equipment';
import type { Season, Achievement, AchievementCategory } from '../types/game';
import { INITIAL_PROFILE } from '../data/initialData';
import { convertOldExperience, getLevel, convertEvenExperience, getDailyScale } from '../utils/levels';
import { keepSyncedAfterUpdate } from '../utils/saveSync';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { ICE } from '../config/equipment/extraction';
import { createProcessing } from './processing';
import type { ProcessingState } from './processing';
import { createBreeding } from './breeding';
import { createClones } from './clones';
import { createTray } from './tray';
import { createUnnamed } from './unnamed';
import type { UnnamedState } from './unnamed';
import type { TrayState } from './tray';
import type { CitrusTree } from '../utils/citrus';
import type { ClonesState } from './clones';
import type { BreedingState } from './breeding';
import { createDecor } from './decor';
import { createEvents } from './events';
import { createHoliday } from './holiday';
import type { HolidayState } from './holiday';
import { createRarity } from './rarity';
import { createSoil } from './soil';
import { createStorm } from './storm';
import type { StormState } from './storm';
import type { SoilState } from './soil';
import type { RarityState } from './rarity';
import { createKitchen } from './kitchen';
import type { KitchenState } from './kitchen';
import { createKnowledge } from './knowledge';
import type { KnowledgeState } from './knowledge';
import { createGearKits } from './gearKits';
import type { GearKitsState } from './gearKits';
import { createGardens } from './gardens';
import type { GardensState } from './gardens';
import { countParked, getFreeInventory, getOrderBox } from '../utils/gardens';
import { createLab } from './lab';
import type { LabState } from './lab';
import { createGames } from './games';
import { createJournal } from './journal';
import type { JournalState } from './journal';
import type { GamesState } from './games';
import { createMastery } from './mastery';
import type { MasteryState } from './mastery';
import { getMasteryBonus } from '../data/mastery';
import { createTank } from './tank';
import type { TankState } from './tank';
import type { EventState } from './events';
import type { DecorState } from './decor';
import { findStrain, setOwnStrains } from '../config/seeds/registry';
import { createDaily, fillDailyState } from './daily';
import type { DailyState } from './daily';
import { usePlantStore } from './plantStore';
import { blocksBox } from '../utils/neighbors';
import { DAY_DURATION_SECONDS } from '../utils/constants';
import { SEED_STRAINS } from '../data/seedData';
import { ACHIEVEMENTS } from '../data/achievements';
import { updateRosinAchievements, withNewAchievements } from '../utils/rosinAchievements';
import { getEquipSlot, getTankLiters, SLOT_KEYS } from '../utils/equipSlot';
import { HELPERS } from '../data/ailments';
import { getVictims, HELPER_DAYS } from '../utils/ailments';
import type { Helpers } from '../utils/ailments';
import { getFilterEffect } from '../utils/airFilter';
import { STARTER_KITS } from '../data/starterKits';
import type { KitId } from '../data/starterKits';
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

export interface SellOffer {
  /** Сколько уйдёт из инвентаря: штуки или миллилитры */
  amount: number;
  /** Сколько это штук, флаконов или упаковок */
  packs: number;
  /** Сколько их свободно всего */
  sparePacks: number;
  coins: number;
}

/** Какие приборы стоят в саду и как они настроены */
export interface GearSettings {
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
  heaterId: string | null;
  heaterTargetTemp: number | null;
  heaterMode: 'on' | 'off';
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
  filterId: string | null;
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
  /** Держать норму растений, а не числа ниже */
  autoFertilizerByPlan?: boolean;
  autoFertilizerPicks?: string[];
  /** Набор микроэлементов в растворе: 0 – нет, 1 – полный */
  tankMicro?: number;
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
}

export interface Climate {
  /** Движется ли воздух: вентилятор или вытяжка */
  hasAirflow?: boolean;
  temperature: number;
  humidity: number;
  co2: number;
  /** Каким был бы воздух без непогоды. Есть, только пока она идёт */
  calm?: { temperature: number; humidity: number };
  /** Выше этого CO₂ не поднимется: остальное унесёт вентиляция. Есть, только пока газ идёт */
  gasCeiling?: number;
  /** Когда климат считали в последний раз */
  at?: number;
}

interface GameState extends ProcessingState, DailyState, BreedingState, ClonesState, TrayState, UnnamedState, DecorState, EventState, HolidayState, RarityState, SoilState, StormState, TankState, MasteryState, GamesState, JournalState, KitchenState, LabState, KnowledgeState, GearKitsState, GardensState {
  /** Домашние цитрусовые. Действия с ними лежат в store/citrus.ts */
  trees: CitrusTree[];
  /** Режим разработчика: монеты не кончаются. Включает только сервер и только владельцу */
  devMode: boolean;
  /** Пробный сад бета-тестера: обычный отложен на сервере. Монеты кончаются, как у всех */
  betaMode: boolean;
  /** Дозатор из старого сохранения уже включили: раньше после установки он оставался выключенным */
  doserChecked?: boolean;
  /** Игрок подтвердил, что ему есть 18 лет */
  isAdult: boolean;
  confirmAdult: () => void;
  /** Пройденные шаги обучения */
  tutorialDone: TutorialStep[];
  completeTutorialStep: (step: TutorialStep) => void;
  skipTutorial: () => void;
  /** Снова показывает первые шаги и подсказки в разделах */
  restartTutorial: () => void;
  /** Разделы, где подсказка уже прочитана */
  seenHints: string[];
  closeHint: (id: string) => void;
  /** Номер последнего обновления, о котором игрок уже прочитал */
  newsSeen: number;
  markNewsSeen: (id: number) => void;
  profile: {
    coins: number;
    experience: number;
    level: number;
    totalHarvests: number;
  };
  inventory: InventoryItem[];
  selectedEquipment: GearSettings;
  climate: Climate;
  season: Season;
  day: number;
  lastSyncTime: number;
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
  /** Полученные части набора новичка */
  kitsTaken: KitId[];
  /** Кладёт набор в инвентарь и ставит в сад то, для чего есть свободное место */
  claimKit: (kit: KitId) => boolean;
  /** Последняя помощь друзей, которая уже учтена в этом саду */
  helpTaken: number;
  takeHelp: (lastId: number, coins: number) => void;
  receiveGift: (id: number, coins: number) => boolean;
  // Методы
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
  /** price – цена со скидкой, без неё берётся обычная */
  buySeed: (strainId: string, price?: number) => boolean;
  addSeed: (strainId: string) => boolean;
  buyEquipment: (type: string, id: string, price?: number) => boolean;
  equipItem: (type: string, id: string) => void;
  unequipItem: (type: string) => void;
  countEquipped: () => void;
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
  setHeaterMode: (mode: 'on' | 'off') => void;
  setHeaterTargetTemp: (temp: number | null) => void;
  setCoolerTargetTemp: (temp: number | null) => void;
  setExhaustMode: (mode: 'off' | 'on' | 'auto') => void;
  setAutoWaterEnabled: (enabled: boolean) => void;
  setHumidifierMode: (mode: 'auto' | 'on' | 'off') => void;
  /** Сколько штук можно продать: без экипированных и занятых растениями */
  getSpareQuantity: (id: string) => number;
  /** Сколько дадут за одну штуку (упаковку, флакон) или за всё свободное. null – продать нечего или нельзя */
  getSellOffer: (id: string, isAll?: boolean) => SellOffer | null;
  sellItem: (id: string, isAll?: boolean) => boolean;
  getEquipmentBonus: () => { growthMultiplier: number; healthBonus: number; nutritionBonus: number };
  useTreatment: (id: string) => boolean;
  /** Кто из полезных помощников в саду и сколько игровых дней ещё пробудет */
  helpers: Helpers;
  releaseHelper: (itemId: string) => boolean;
  advanceDay: () => void;
  syncDay: () => void;
  generateDailyQuests: () => void;
  updateQuestProgress: (type: QuestType, amount?: number) => void;
  claimQuestReward: (questId: string) => boolean;
  getTodayDate: () => string;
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
const withStarterKit = <T extends Pick<GameState, 'inventory' | 'selectedEquipment'> & Partial<GardensState>>(state: T): T => {
  // С двумя садами пустое место – выбор игрока, а вещь может стоять в другом саду
  if (state.parkedGarden) return state;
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
    (set, get, store) => withStarterKit<GameState>({
      ...createProcessing<GameState>(set, get),
      ...createDaily<GameState>(set, get),
      ...createBreeding<GameState>(set, get),
      ...createClones<GameState>(set, get),
      ...createTray<GameState>(set, get),
      trees: [],
      ...createUnnamed<GameState>(set, get),
      ...createDecor<GameState>(set, get),
      ...createEvents<GameState>(set, get),
      ...createRarity<GameState>(set, get),
      ...createHoliday<GameState>(set, get),
      ...createSoil<GameState>(set, get),
      ...createStorm<GameState>(set, get),
      ...createMastery<GameState>(set, get),
      ...createGames<GameState>(set, get),
      ...createKitchen<GameState>(set, get),
      ...createLab<GameState>(set, get),
      ...createKnowledge<GameState>(set, get),
      ...createGearKits<GameState>(set, get),
      ...createGardens<GameState>(set, get, () => store.getInitialState()),
      ...createJournal<GameState>(set, get),
      ...createTank<GameState>(set, get),
      devMode: false,
      betaMode: false,
      isAdult: false,
      doserChecked: true,
      confirmAdult: () => set({ isAdult: true }),
      tutorialDone: [],
      completeTutorialStep: (step) => {
        const done = get().tutorialDone;
        if (done.includes(step)) return;
        // При повторе обучения урожай мог созреть раньше: уход ещё впереди
        if (step === 'harvest' && !done.includes('water')) return;
        // Собранный урожай значит, что основы уже понятны
        set({ tutorialDone: step === 'harvest' ? [...TUTORIAL_STEPS] : [...done, step] });
      },
      skipTutorial: () => set({ tutorialDone: [...TUTORIAL_STEPS] }),
      restartTutorial: () => set({ tutorialDone: [], seenHints: [] }),
      seenHints: [],
      newsSeen: 0,
      markNewsSeen: (id) => set({ newsSeen: id }),
      closeHint: (id) => set((state) => (state.seenHints.includes(id) ? state : { seenHints: [...state.seenHints, id] })),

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
        heaterId: null,
        heaterTargetTemp: null,
        heaterMode: 'on',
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
        filterId: null,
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
      lastSyncTime: getNow() / 1000,
      dailyQuests: [],
      questsDate: '',
      externalTemperature: 20,
      baseExternalTemperature: 20,
      achievements: ACHIEVEMENTS.map(a => ({ ...a, current: 0, completed: false, claimed: false })),
      receivedGifts: [],
      kitsTaken: [],
      claimKit: (kit) => {
        const { kitsTaken, profile } = get();
        if (kitsTaken.includes(kit) || (kit === 'harvest' && profile.totalHarvests === 0)) return false;
        set({ kitsTaken: [...kitsTaken, kit] });
        for (const { id, type, count } of STARTER_KITS[kit]) {
          for (let i = 0; i < count; i++) {
            if (type === 'seed') get().addSeed(id);
            else get().buyEquipment(type, id, 0);
          }
          const slot = getEquipSlot(id);
          const key = slot && (SLOT_KEYS[slot] as keyof GameState['selectedEquipment']);
          if (slot && key && !get().selectedEquipment[key]) get().equipItem(slot, id);
        }
        return true;
      },
      helpTaken: 0,
      takeHelp: (lastId, coins) => set((state) => ({
        helpTaken: Math.max(state.helpTaken, lastId),
        profile: { ...state.profile, coins: state.profile.coins + coins },
      })),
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
        const now = getNow();
        const active = orders.filter((o) => isOrderDone(o) || o.expiresAt > now);
        if (active.length < MAX_ORDERS && now >= nextOrdersAt) set({ orders: fillOrders(active, profile.level, getOrderBox(get())) });
        else if (active.length < orders.length) set({ orders: active });
      },

      deliverHarvest: (strain, quality) => {
        const order = findOrderFor(get().orders, strain, quality);
        if (!order) return null;
        const updated = { ...order, delivered: order.delivered + 1 };
        set((state) => ({ orders: state.orders.map((o) => (o.id === order.id ? updated : o)) }));
        if (isOrderDone(updated)) get().trackEvent({ kind: 'order' });
        return updated;
      },

      claimOrder: (id) => {
        const order = get().orders.find((o) => o.id === id);
        if (!order || !isOrderDone(order)) return null;
        set((state) => ({ orders: state.orders.filter((o) => o.id !== id), nextOrdersAt: getNow() + ORDER_PAUSE_MS }));
        get().countOrder();
        const coins = Math.round(order.coins * getMasteryBonus(get().mastery, 'trade'));
        get().addCoins(coins);
        get().addExperience(order.exp);
        return { ...order, coins };
      },

      declineOrder: (id) =>
        set((state) => ({ orders: state.orders.filter((o) => o.id !== id), nextOrdersAt: getNow() + ORDER_PAUSE_MS })),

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

      buySeed: (strainId, salePrice) => {
        const strain = SEED_STRAINS.find(s => s.id === strainId);
        if (!strain) return false;
        const price = salePrice ?? strain.price;
        if (get().profile.coins < price) return false;
        set((state) => ({
          profile: { ...state.profile, coins: state.profile.coins - price }
        }));
        get().addSeed(strainId);
        return true;
      },

      // Добавляет семя в инвентарь бесплатно (подарки и награды)
      addSeed: (strainId) => {
        const strain = findStrain(strainId);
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
      buyEquipment: (type, id, salePrice) => {
        const shopMap: Record<string, any[]> = {
          'pot': [...EQUIPMENT_SHOP.pots, ...EQUIPMENT_SHOP.hydroSystems],
          'hydroPart': EQUIPMENT_SHOP.hydroParts,
          'light': EQUIPMENT_SHOP.lights,
          'substrate': EQUIPMENT_SHOP.substrates,
          'box': EQUIPMENT_SHOP.boxes,
          'ventilation': EQUIPMENT_SHOP.ventilations,
          'treatment': EQUIPMENT_SHOP.treatments,
          'automation': EQUIPMENT_SHOP.automations,
          'cooler': EQUIPMENT_SHOP.coolers,
          'heater': EQUIPMENT_SHOP.heaters,
          'co2': EQUIPMENT_SHOP.co2Generators,
          'timer': EQUIPMENT_SHOP.timers,
          'sensor': EQUIPMENT_SHOP.sensors,
          'climate': EQUIPMENT_SHOP.climateControllers,
          'humidifier': EQUIPMENT_SHOP.humidifiers,
          'variable-exhaust': EQUIPMENT_SHOP.variableExhausts,
          'filter': EQUIPMENT_SHOP.carbonFilters,
          'fertilizer': EQUIPMENT_SHOP.fertilizers,
          'booster': EQUIPMENT_SHOP.boosters,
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
          'kitchen': EQUIPMENT_SHOP.kitchen,
          'tool': EQUIPMENT_SHOP.tools,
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

        const price = salePrice ?? item.price;
        if (get().profile.coins < price) return false;

        set((state) => ({
          profile: { ...state.profile, coins: state.profile.coins - price }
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
        const key = SLOT_KEYS[type];
        if (!key || (type === 'box' && blocksBox(usePlantStore.getState().plants, id))) return;
        // Прибор, который работает в другом саду, сюда не поставить: нужен второй
        const { parkedGarden, inventory } = get();
        if (countParked(parkedGarden, id) > 0 && !getFreeInventory(inventory, parkedGarden).some((i) => i.id === id)) return;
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
            // Второе устройство автоматики могло уже дать бак побольше
            newTankCapacity = getTankLiters(id, type === 'auto-water' ? state.selectedEquipment.autoFertilizerId : state.selectedEquipment.autoWaterId);
            if (newTankWater > newTankCapacity) {
              newTankWater = newTankCapacity;
            }
          }
          return {
            selectedEquipment: {
              ...state.selectedEquipment,
              [key]: id,
              ...(type === 'co2' ? { co2Remaining } : {}),
              // Дозатор начинает работать сразу, как его поставили
              ...(type === 'auto-fertilizer' ? { autoFertilizerEnabled: true } : {}),
              ...(type === 'auto-water' || type === 'auto-fertilizer' ? { tankCapacity: newTankCapacity, tankWater: newTankWater } : {}),
            }
          };
        });
        get().countEquipped();
      },
      countEquipped: () => {
        get().updateQuestProgress('equip');
        const equipped = get().selectedEquipment;
        if (ACHIEVEMENT_SLOTS.every((slot) => equipped[slot])) {
          get().addAchievementProgress('equipment', 1);
        }
      },

      unequipItem: (type) => {
        const key = SLOT_KEYS[type];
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
            newTankCapacity = getTankLiters(other);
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
            // В режиме «Авто» выбранная скорость ни на что бы не влияла
            exhaustMode: speed === null ? 'auto' : 'on',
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
            autoFertilizerTargetN: Math.min(400, Math.max(0, value)),
          }
        }));
      },

      setAutoFertilizerTargetP: (value) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoFertilizerTargetP: Math.min(400, Math.max(0, value)),
          }
        }));
      },

      setAutoFertilizerTargetK: (value) => {
        set((state) => ({
          selectedEquipment: {
            ...state.selectedEquipment,
            autoFertilizerTargetK: Math.min(400, Math.max(0, value)),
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

      setHeaterMode: (mode) => set((state) => ({ selectedEquipment: { ...state.selectedEquipment, heaterMode: mode } })),
      setHeaterTargetTemp: (temp) => set((state) => ({ selectedEquipment: { ...state.selectedEquipment, heaterTargetTemp: temp } })),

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
        const { inventory, selectedEquipment, parkedGarden } = get();
        const owned = inventory.find((i) => i.id === id)?.quantity ?? 0;
        const equipped = Object.entries(selectedEquipment).some(([key, value]) => key.endsWith('Id') && value === id) ? 1 : 0;
        const { plants: here, parked } = usePlantStore.getState();
        const plants = [...here, ...parked];
        // Горшок нужен каждому растению свой, субстрат один на всех
        const pots = plants.filter((p) => p.potId === id).length;
        const seated = plants.filter((p) => p.substrateId === id).length;
        // Шарики заняты каждым растением, а истраченные детали уже списаны
        const part = findPart(id);
        const substrate = part ? (part.use === 'forever' ? seated : 0) : Math.min(1, seated);
        return Math.max(0, owned - Math.max(equipped + countParked(parkedGarden, id), pots, substrate));
      },

      getSellOffer: (id, isAll = false) => {
        const item = get().inventory.find((i) => i.id === id);
        const spare = get().getSpareQuantity(id);
        if (!item || spare <= 0) return null;

        const price = item.type === 'seed'
          ? SEED_STRAINS.find((s) => s.id === id)?.price
          : item.type === 'treatment'
            ? EQUIPMENT_SHOP.treatments.find((t) => t.id === id)?.price
            : allShopItems.find((e) => e.id === id)?.price;
        if (!price) return null;

        // Удобрения и pH-регуляторы хранятся в миллилитрах и продаются флаконами, мешки и бумага – упаковками
        const unit =
          EQUIPMENT_SHOP.fertilizers.find(f => f.id === id)?.volumePerUnit ??
          EQUIPMENT_SHOP.phAdjusters.find(p => p.id === id)?.volumePerUnit ??
          EQUIPMENT_SHOP.pressSupplies.find(s => s.id === id)?.packSize ??
          EQUIPMENT_SHOP.hydroParts.find(p => p.id === id)?.packSize ??
          (id === ICE.id ? ICE.packSize : undefined) ??
          1;
        const packs = Math.ceil(spare / unit);
        const amount = isAll ? spare : Math.min(spare, unit);
        // Каждая штука округляется отдельно: продать всё сразу не выгоднее, чем по одной
        const whole = Math.floor(amount / unit);
        const coins = whole * Math.floor(price / 2) + Math.floor((price / 2) * ((amount - whole * unit) / unit));
        return coins > 0 ? { amount, packs: isAll ? packs : 1, coins, sparePacks: packs } : null;
      },

      sellItem: (id, isAll = false) => {
        const offer = get().getSellOffer(id, isAll);
        if (!offer) return false;
        set((state) => ({
          inventory: state.inventory
            .map((inv) => (inv.id === id ? { ...inv, quantity: inv.quantity - offer.amount } : inv))
            .filter((inv) => inv.id !== id || inv.quantity > 0),
          profile: { ...state.profile, coins: state.profile.coins + offer.coins }
        }));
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
          bonus.healthBonus += (pot.bonusHealth || 0);
        }
        if (light && selectedEquipment.lightManualOverride !== 'off') {
          const dimLevel = selectedEquipment.lightDimLevel ?? 100;
          // Приглушённая лампа добавляет меньше света, но дневной свет никуда не девается
          bonus.growthMultiplier *= 1 + (light.lightEfficiency - 1) * (dimLevel / 100);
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

        const { coolerId, coolerMode, variableExhaustId, exhaustMode } = selectedEquipment;
        const vario = EQUIPMENT_SHOP.variableExhausts.find((v) => v.id === variableExhaustId);
        if (vario && exhaustMode !== 'off') {
          bonus.growthMultiplier *= vario.bonusGrowth;
          bonus.healthBonus += vario.bonusHealth;
        }
        const filtered = getFilterEffect(selectedEquipment);
        bonus.growthMultiplier *= filtered.growthMultiplier;
        bonus.healthBonus += filtered.healthBonus;
        if ((coolerMode ?? 'on') === 'on') bonus.growthMultiplier *= EQUIPMENT_SHOP.coolers.find((c) => c.id === coolerId)?.bonusGrowth ?? 1;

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
        const victims = getVictims(EQUIPMENT_SHOP.treatments.find((t) => t.id === id)?.type);
        if (victims.some((kind) => get().helpers[kind])) {
          set((state) => ({ helpers: Object.fromEntries(Object.entries(state.helpers).filter(([kind]) => !victims.includes(kind as HelperKind))) }));
        }
        get().addAchievementProgress('treatment', 1);
        return true;
      },

      helpers: {},
      releaseHelper: (itemId) => {
        const helper = HELPERS.find((h) => h.itemId === itemId);
        const { inventory, helpers } = get();
        const item = inventory.find((i) => i.id === itemId && i.type === 'treatment' && i.quantity > 0);
        // Пока прежние помощники полны сил, новых не выпускаем: они бы пропали зря
        if (!helper || !item || (helpers[helper.kind] ?? 0) > HELPER_DAYS) return false;
        set({
          inventory: inventory.flatMap((i) => (i !== item ? [i] : i.quantity > 1 ? [{ ...i, quantity: i.quantity - 1 }] : [])),
          helpers: { ...helpers, [helper.kind]: (helpers[helper.kind] ?? 0) + HELPER_DAYS },
        });
        get().addAchievementProgress('helpers', 1);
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
        const now = getNow() / 1000;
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
        const now = new Date(getNow());
        return now.toISOString().split('T')[0];
      },

      // Новые задания появляются раз в день
      generateDailyQuests: () => {
        if (get().getTodayDate() <= get().questsDate) return;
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
        const scale = getDailyScale(get().profile.level);
        const selected = shuffled.slice(0, 3).map((q, index) => ({
          ...q,
          reward: { coins: Math.round(q.reward.coins * scale), exp: Math.round(q.reward.exp * scale) },
          id: q.id + '_' + getNow() + '_' + index,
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
        if (type === 'water') get().trackEvent({ kind: 'water' });
        if (type === 'fertilize') get().trackEvent({ kind: 'feed' });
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
      // Седьмая: второй сад. Старая игра такое сохранение не откроет, иначе она продала бы приборы из него
      version: 7,
      // Новые достижения появляются и у тех, кто играл раньше
      merge: (saved, current) => {
        const old = { ...(saved ?? {}) } as Partial<GameState>;
        // В сохранении лежит копия вещи со старым названием
        old.inventory = old.inventory?.map((i) => {
          const duct = i.id === 'vent-exhaust-carbon' && EQUIPMENT_SHOP.ventilations.find((v) => v.id === i.id);
          return duct ? { ...i, name: duct.name, equipment: duct } : i;
        }) ?? current.inventory;
        const state = { ...current, ...old, ...fillDailyState(old) };
        const wake = <T extends { autoFertilizerId: string | null; autoFertilizerEnabled: boolean }>(eq: T): T => (eq.autoFertilizerId ? { ...eq, autoFertilizerEnabled: true } : eq);
        if (!old.doserChecked) {
          state.doserChecked = true;
          state.selectedEquipment = wake(state.selectedEquipment);
          // Набор приборов тоже помнит, что дозатор был выключен
          state.gearKits = state.gearKits?.map((kit) => (kit.gear.autoFertilizerId ? { ...kit, settings: { ...kit.settings, autoFertilizerEnabled: true } } : kit));
          if (state.parkedGarden) state.parkedGarden = { ...state.parkedGarden, selectedEquipment: wake(state.parkedGarden.selectedEquipment) };
        }
        return { ...state, achievements: updateRosinAchievements(withNewAchievements(state.achievements), state) };
      },
      // Старые сохранения: выдаём недостающий набор новичка, подарок и рабочий интервал автополива
      migrate: (saved, version) => {
        const state = withStarterKit(saved as GameState);
        const greenhouses = EQUIPMENT_SHOP.boxes.filter((b) => b.type === 'greenhouse').map((b) => b.id);
        // Теплица раньше была тёплой сама по себе, поэтому обогреватель её хозяевам в подарок
        const heater = version < 6 && EQUIPMENT_SHOP.heaters.find(() => state.inventory.some((i) => greenhouses.includes(i.id) && i.quantity > 0) && !state.inventory.some((i) => i.type === 'equipment' && i.id.startsWith('heater-')));
        const eq = heater && greenhouses.includes(state.selectedEquipment.boxId ?? '') ? { ...state.selectedEquipment, heaterId: heater.id } : state.selectedEquipment;
        const profile = version < 4
          ? { ...state.profile, experience: convertOldExperience(state.profile.experience) }
          : version < 5 ? { ...state.profile, experience: convertEvenExperience(state.profile.experience) } : state.profile;
        const updated = {
          ...state,
          profile,
          // Цены изменились, поэтому товары дня подбираем заново
          dayShop: version < 5 ? { date: '', offers: [] } : state.dayShop,
          // Кто уже собирал урожай, тому обучение не нужно
          tutorialDone: state.profile.totalHarvests > 0 ? [...TUTORIAL_STEPS] : state.tutorialDone ?? [],
          inventory: [
            ...state.inventory.filter((i) => i.quantity > 0),
            ...(heater ? [{ id: heater.id, type: 'equipment' as const, name: heater.name, quantity: 1, equipment: heater }] : []),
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

/** До этой суммы монеты пополняются в режиме разработчика */
const DEV_COINS = 1e9;

setOwnStrains(useGameStore.getState().ownStrains);
useGameStore.subscribe((state, before) => {
  if (state.ownStrains !== before.ownStrains) setOwnStrains(state.ownStrains);
  if (state.devMode && state.profile.coins < DEV_COINS) useGameStore.setState({ profile: { ...state.profile, coins: DEV_COINS } });
});
