import { choosePart, findPart, findSystem, getPartLeft, getPartNeed } from '../utils/hydro';
import { getNow } from '../utils/clock';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlantState } from '../types/plant';
import { findSubstrate, getPotLiters } from '../utils/soil';
import { getMixLife } from './soil';
import type { SoilReturn } from './soil';
import { GARDEN_STEPS } from '../data/gardens';
import { useGameStore } from './gameStore';
import { getMasteryBonus } from '../data/mastery';
import { getDecorBonus } from '../data/decor';
import { calculateQuality } from '../utils/qualityCalculator';
import { getRays } from '../utils/climateLog';
import { getFilterEffect } from '../utils/airFilter';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { BREEDING_LEVEL, canCross } from '../config/seeds/breeding';
import { MAX_OWN_STRAINS } from './breeding';
import type { SeedLot } from './breeding';
import type { AlbumNews } from './daily';
import { getHarvestReward } from '../utils/harvestReward';
import type { HarvestReward } from '../utils/harvestReward';
import { getEquipSlot, getRequiredEquipmentLevel } from '../utils/equipSlot';
import { applyFeeding, FEED_ML, isWellFed, pickFertilizer } from '../utils/feeding';
import { findStrain } from '../config/seeds/registry';
import { isUnnamed, toNamed } from '../config/seeds/unnamed';
import { applyBooster, canBoost, getBoost } from '../utils/boosters';
import { FROZEN_WEIGHT, getHarvestGrams } from '../utils/rosin';
import { getPortions } from '../utils/cooking';
import type { KeepMethod } from '../utils/rosin';
import { canGrowIn, getBeeFactor } from '../utils/neighbors';
import { applyWatering, flushSoil, getYieldFactor } from '../utils/nutrition';
import { SIMULATION } from '../config/simulation';
import { cutTop, getTrainingFactor, removeShoots, tieBranches, TRAINING_LEVEL } from '../utils/training';
import { addCare } from '../utils/diary';
import { getPotFactor, getWavesLeft, startNextWave } from '../utils/waves';
import { canPick, getRipeness } from '../utils/ripeness';
import type { Ripeness } from '../utils/ripeness';
import { getPotCrop } from '../utils/pots';
import { canGraft, getGraftNature, getGraftPrice, getPairKey, GRAFT_LEVEL } from '../utils/graft';
import { getCutPrice, getCutProblem, getNatureCrop, inheritNature, NATURE_LEVEL, rollNature } from '../utils/nature';
import { getWaves, isHerb, WAVE_SHARE } from '../config/seeds/waves';
import { explainQuality } from '../utils/qualityReport';
import type { QualityReport } from '../utils/qualityReport';
import { getFreshScent } from '../utils/scent';
import type { FreshScent } from '../utils/scent';
import { addFlood, isDead, isWetEnough } from '../utils/flooding';
import { isInSeason, SEASON_BONUS } from '../data/seasons';
import type { Pot } from '../types/equipment';
import type { Season } from '../types/game';
import type { CustomerOrder } from '../data/orders';
import type { SeedStrain } from '../config/seeds/types';
import { PlantVariety } from '../types/plant';

export interface HarvestResult extends HarvestReward {
  name: string;
  variety: string;
  strainId: string;
  quality: number;
  rareSeed: boolean;
  /** Сорт был неизвестен, и его имя открылось при сборе */
  isNamed: boolean;
  /** В урожае нашлось семя без подписи */
  foundUnnamed: boolean;
  /** Семена от опыления */
  seeds: SeedLot[];
  /** Новый сорт в альбоме или рекорд качества */
  albumNews: AlbumNews;
  /** Урожай продан с сезонной надбавкой */
  inSeason: boolean;
  /** Заказ, в который засчитан урожай */
  order: CustomerOrder | null;
  /** Новый уровень, если урожай его поднял */
  newLevel: number | null;
  /** Урожай не продан, а отправлен в мастерскую или кладовую. У кладовой вместо граммов порции */
  kept: { how: KeepMethod; grams: number } | null;
  /** Из чего сложилось качество */
  report: QualityReport;
  /** Насколько удачно выбран момент */
  ripeness: Ripeness;
  /** Чем пахнет канна */
  scent: FreshScent | null;
  /** Куст остался в горшке: сколько урожаев он ещё даст */
  wavesLeft: number;
  /** Куда делись земля и ботва. null – куст ещё растёт или не оставил ничего */
  soil: SoilReturn | null;
  /** Растение в момент сбора: по нему рисуется дневник */
  plant: PlantState;
}

interface HarvestPreview {
  strain: SeedStrain;
  quality: number;
  reward: HarvestReward;
  inSeason: boolean;
  grams: number;
  /** Прибавка к смолистости от удобрения */
  resinBoost: number;
  isPollinated: boolean;
  /** Во сколько раз формировка изменила вес урожая */
  training: number;
  /** Во сколько раз характер куста и взятые черенки изменили вес урожая */
  nature: number;
  /** Во сколько раз питание изменило вес урожая */
  feeding: number;
  /** Насколько удачен момент. Нет в прогнозе: когда игрок соберёт урожай, неизвестно */
  ripeness?: Ripeness;
  scent: FreshScent | null;
}

/** Что ещё можно выбрать при посадке: проросшее семя с блюдца и чужие корни для томата */
export interface PlantingExtra { sproutId?: string; rootId?: string }

interface PlantStore {
  plants: PlantState[];
  /** Растения сада, где игрока сейчас нет. Живут как с закрытой игрой */
  parked: PlantState[];
  /** Растения обоих садов */
  getAllPlants: () => PlantState[];
  selectedStrainId: string | null;
  setSelectedStrainId: (strainId: string) => void;
  /** soilId – своя смесь земли. Без неё берётся обычная земля. lineId – посадить черенок из питомника, а не семя */
  plantSeed: (plantedAtDay: number, strainId?: string, soilId?: string | null, chosenPotId?: string | null, lineId?: string, extra?: PlantingExtra) => boolean;
  updatePlant: (plantId: string, newState: PlantState) => void;
  /** Качество, если собрать растение сейчас, и из чего оно сложилось */
  getQualityReport: (plant: PlantState) => QualityReport;
  /** Собирает урожай, спелый или почти спелый. keep – не продавать, а высушить или заморозить. null, если собирать рано или нет места */
  harvest: (plantId: string, keep?: KeepMethod) => HarvestResult | null;
  /** Что даст растение, если собрать его сейчас. null, если снимать ещё нечего */
  previewHarvest: (plantId: string) => HarvestPreview | null;
  /** Что дало бы такое растение, даже если оно ещё не созрело. guess – другое качество или время года */
  estimateHarvest: (plant: PlantState, guess?: { quality?: number; season?: Season; ripeness?: Ripeness }) => HarvestPreview | null;
  waterPlant: (plantId: string, volume?: number) => boolean;
  /** Промывает землю чистой водой из крана: уносит соли после передозировки */
  flushPlant: (plantId: string) => void;
  /** fed – подкормлено, full – растение сыто, empty – нет удобрений */
  fertilizePlant: (plantId: string) => 'fed' | 'full' | 'empty';
  /** Вносит особое удобрение из запаса */
  boostPlant: (plantId: string, boosterId: string) => boolean;
  /** Формирует куст: top – прищипка, tie – подвязка, shoots – пасынки */
  trainPlant: (plantId: string, how: 'top' | 'tie' | 'shoots') => boolean;
  /** Берёт черенок и возвращает его название в питомнике. null – взять нельзя */
  takeCutting: (plantId: string) => string | null;
  /** Собирает порцию пыльцы с цветущего растения */
  collectPollen: (plantId: string) => boolean;
  /** Опыляет цветущее растение. Семена появятся вместе с урожаем */
  pollinatePlant: (plantId: string, fatherId: string, name: string) => boolean;
  /** Свободный горшок для посадки: сначала экипированный, потом любой другой */
  getFreePotId: () => string | null;
  /** Все виды свободных горшков и систем, первым тот, что стоит в саду */
  getFreePotIds: () => string[];
  /** Ответ на вопрос, что за сорт. null – игрок не знает. true – угадал */
  nameStrain: (plantId: string, answer: string | null) => boolean;
  removePlant: (plantId: string) => void;
  updateHumidifierWater: (newWater: number) => void;
  getMaxPlants: () => number;
  getRemainingSlots: () => number;
  cureDisease: (plantId: string, disease: string) => void;
}

/** Растение тратит силы на семена, поэтому урожая меньше */
export const POLLINATED_CROP = 0.4;
/** С этого уровня открывается скрещивание */

const generatePlantId = () => 'plant_' + getNow() + '_' + Math.random().toString(36).substr(2, 9);

/** Сорта стали расти разное время. Посаженное раньше не должно зреть дольше, чем посаженное сейчас */
const speedUpOldPlant = (plant: PlantState): PlantState => {
  const strain = findStrain(plant.strainId);
  if (!strain || plant.wavesDone) return plant;
  const { time, stages } = SIMULATION;
  const seed = plant.seedDurationDays ?? stages.defaultSeedDuration;
  const sprout = plant.sproutDurationDays ?? stages.defaultSproutDuration;
  const flowering = plant.floweringDurationDays ?? stages.defaultFloweringDuration;
  const fruiting = plant.fruitingDurationDays ?? stages.defaultFruitingDuration;
  const veg = plant.vegDurationDays ?? (plant.isPhotoperiod ? 0 : stages.defaultVegDurationAuto);
  const k = (strain.growthMinutes * 60) / time.dayDurationSeconds / (seed + sprout + veg + flowering + fruiting);
  if (k >= 1) return plant;
  const growthDays = plant.growthDays ?? (getNow() - plant.plantedAt) / (time.dayDurationSeconds * 1000);
  return {
    ...plant,
    seedDurationDays: seed * k,
    sproutDurationDays: sprout * k,
    vegDurationDays: plant.isPhotoperiod ? null : veg * k,
    floweringDurationDays: flowering * k,
    fruitingDurationDays: fruiting * k,
    growthDays: growthDays * k,
    floweringTriggerDay: plant.floweringTriggerDay == null ? null : plant.floweringTriggerDay * k,
  };
};

export const usePlantStore = create<PlantStore>()(
  persist(
    (set, get) => ({
      plants: [],
      parked: [],
      selectedStrainId: null,

      setSelectedStrainId: (strainId) => set({ selectedStrainId: strainId }),

      getAllPlants: () => [...get().plants, ...get().parked],

      getMaxPlants: () => {
        const { selectedEquipment, gardenNow, gardenPlaces } = useGameStore.getState();
        const slots = EQUIPMENT_SHOP.boxes.find((b) => b.id === selectedEquipment.boxId)?.plantSlots ?? 1;
        // Во втором саду мест столько, сколько куплено, даже если бокс больше
        return gardenNow === 2 ? Math.min(slots, gardenPlaces || GARDEN_STEPS[0].places) : slots;
      },

      getRemainingSlots: () => {
        const max = get().getMaxPlants();
        const current = get().plants.length;
        return Math.max(0, max - current);
      },

      getFreePotId: (): string | null => get().getFreePotIds()[0] ?? null,

      getFreePotIds: (): string[] => {
        const { inventory, selectedEquipment, profile } = useGameStore.getState();
        const equipped = selectedEquipment.potId;
        if (!equipped) return [];
        const isFree = (id: string) => {
          const owned = inventory.find((i) => i.id === id)?.quantity ?? 0;
          return owned > get().getAllPlants().filter((p) => p.potId === id).length;
        };
        const others = inventory.map((i) => i.id).filter((id) =>
          id !== equipped && getEquipSlot(id) === 'pot' && getRequiredEquipmentLevel(id) <= profile.level && isFree(id));
        return [...(isFree(equipped) ? [equipped] : []), ...others];
      },

      plantSeed: (plantedAtDay, strainId, soilId = null, chosenPotId, lineId, { sproutId, rootId } = {}) => {
        const line = lineId ? useGameStore.getState().clones.find((c) => c.id === lineId) : undefined;
        if (lineId && !line?.cuttings) return false;
        const soaked = sproutId ? useGameStore.getState().tray.seeds.find((s) => s.id === sproutId) : undefined;
        if (sproutId && !soaked) return false;
        const finalStrainId = line?.strainId || soaked?.strainId || strainId || get().selectedStrainId;
        if (!finalStrainId) {
          console.warn('[plantSeed] Сорт не выбран');
          return false;
        }

        const gameStore = useGameStore.getState();
        let seedCount = line?.cuttings ?? (soaked && 1) ?? gameStore.getSeedCount(finalStrainId);
        console.log('[plantSeed] Проверка семян для id:', finalStrainId, 'количество:', seedCount);

        let foundSeedItem = null;
        if (seedCount === 0) {
          const strain = findStrain(finalStrainId);
          if (strain) {
            const item = gameStore.inventory.find(i => 
              i.type === 'seed' && i.name.toLowerCase() === strain.name.toLowerCase()
            );
            if (item && item.quantity > 0) {
              seedCount = item.quantity;
              foundSeedItem = item;
              console.log('[plantSeed] Нашли по имени', strain.name, 'количество:', seedCount);
            }
          }
        }

        if (seedCount < 1) {
          console.warn('[plantSeed] Нет семян этого сорта');
          return false;
        }

        const remaining = get().getRemainingSlots();
        if (remaining <= 0) {
          console.warn('[plantSeed] Нет свободных мест в боксе');
          return false;
        }

        const strain = findStrain(finalStrainId);
        if (!strain) {
          console.warn('[plantSeed] Сорт не найден');
          return false;
        }

        // Подвой – сорт, который игрок уже вырастил
        const root = rootId ? findStrain(rootId) : undefined;
        const graftPrice = root ? getGraftPrice(strain) : 0;
        if (rootId && (!root || !canGraft(strain, root) || !gameStore.album[rootId] || gameStore.profile.level < GRAFT_LEVEL || gameStore.profile.coins < graftPrice)) return false;

        const selectedEquipment = useGameStore.getState().selectedEquipment;
        if (!canGrowIn(strain.category, selectedEquipment.boxId)) return false;
        const potId = chosenPotId ? get().getFreePotIds().find((id) => id === chosenPotId) : get().getFreePotId();
        if (!potId) {
          console.warn('[plantSeed] Нет свободного горшка');
          return false;
        }

        // В гидропонике вместо земли наполнитель или деталь. Не хватает – сажать не во что
        const system = findSystem(potId);
        const part = system && findPart(soilId ?? choosePart(system, finalStrainId, gameStore.inventory, get().getAllPlants()));
        if (system && (!part || !system.hydro.parts.includes(part.id) || getPartLeft(part, gameStore.inventory, get().getAllPlants()) < getPartNeed(part, finalStrainId))) return false;
        const mixId = system ? null : soilId;
        if (mixId && !gameStore.mixes.some((m) => m.id === mixId && m.liters >= getPotLiters(potId))) return false;
        if (!system && !mixId && !selectedEquipment.substrateId) return false;

        let originalId: string | null = null;
        if (foundSeedItem && foundSeedItem.id !== finalStrainId) {
          originalId = foundSeedItem.id;
          const inventory = gameStore.inventory;
          const idx = inventory.findIndex(i => i.id === originalId && i.type === 'seed');
          if (idx !== -1) {
            inventory[idx].id = finalStrainId;
            useGameStore.setState({ inventory: [...inventory] });
            console.log('[plantSeed] Временно исправлен id семени с', originalId, 'на', finalStrainId);
          }
        }

        const sprouted = soaked && gameStore.takeSprout(soaked.id);
        const useSuccess = line ? gameStore.spendCutting(line.id) : soaked ? !!sprouted : gameStore.useSeed(finalStrainId);
        if (!useSuccess) {
          console.warn('[plantSeed] Не удалось использовать семя');
          if (originalId && foundSeedItem) {
            const inventory = gameStore.inventory;
            const idx = inventory.findIndex(i => i.id === finalStrainId && i.type === 'seed');
            if (idx !== -1) {
              inventory[idx].id = originalId;
              useGameStore.setState({ inventory: [...inventory] });
            }
          }
          return false;
        }

        if (originalId && foundSeedItem) {
          const inventory = gameStore.inventory;
          const idx = inventory.findIndex(i => i.id === finalStrainId && i.type === 'seed');
          if (idx !== -1) {
            inventory[idx].id = originalId;
            useGameStore.setState({ inventory: [...inventory] });
            console.log('[plantSeed] Восстановлен оригинальный id семени', originalId);
          }
        }

        if (graftPrice > 0) useGameStore.setState((state) => ({ profile: { ...state.profile, coins: state.profile.coins - graftPrice } }));

        const bonus = useGameStore.getState().getEquipmentBonus();
        const totalGrowthTime = (strain.growthMinutes * 60) / (bonus.growthMultiplier || 1);
        const totalDays = (strain.growthMinutes * 60) / SIMULATION.time.dayDurationSeconds;

        const ownSoil = mixId ? gameStore.mixes.find((m) => m.id === mixId) : undefined;
        if (mixId) useGameStore.getState().spendMix(mixId, getPotLiters(potId));
        if (part && part.use !== 'forever') {
          const need = getPartNeed(part, finalStrainId);
          useGameStore.setState((state) => ({
            inventory: state.inventory.map((i) => (i.id === part.id ? { ...i, quantity: i.quantity - need } : i)).filter((i) => i.id !== part.id || i.quantity > 0),
          }));
        }
        const substrateId = part?.id ?? mixId ?? selectedEquipment.substrateId;
        const initialNPK = findSubstrate(substrateId)?.initialNPK ?? { n: 50, p: 50, k: 50 };

        const ideal = strain.idealConditions;

        // 🔥 ВЫЧИСЛЯЕМ ДЛИТЕЛЬНОСТИ СТАДИЙ
        const seedDuration = strain.seedDurationDays;
        const sproutDuration = strain.sproutDurationDays;
        let vegDuration: number | null = null;
        // Всё, что не фотопериодное, зацветает само (овощи, кактусы, автоцветы)
        const isPhotoperiod = strain.floweringType === 'photoperiod';
        if (!isPhotoperiod) {
          vegDuration = strain.autoflowerTransitionDays;
        } else {
          vegDuration = null; // для фотопериодов вегетация не ограничена
        }
        const floweringDuration = strain.floweringDurationDays;
        const fruitingDuration = strain.fruitingDurationDays;

        // Черенок и готовый корешок стадию семени уже прошли, а недозревшее семя – только часть её
        const woke = line ? 1 : sprouted?.done ?? 0;

        const newPlant: PlantState = {
          plantId: generatePlantId(),
          variety: strain.category,
          strainId: strain.id,
          isAutoflower: !isPhotoperiod,
          stage: woke >= 1 ? 'sprout' : 'seed',
          progress: woke >= 1 ? 0 : woke * 100,
          plantedAt: getNow(),
          plantedAtDay,
          totalGrowthTime,
          totalDays,
          health: 100,
          waterLevel: 100,
          lightLevel: 100,
          nutrition: 100,
          temperature: 25,
          humidity: 60,
          co2: 400,
          nitrogen: initialNPK.n,
          phosphorus: initialNPK.p,
          potassium: initialNPK.k,
          potId,
          lightId: selectedEquipment.lightId ?? undefined,
          substrateId: substrateId ?? undefined,
          ...(ownSoil && { soilLife: getMixLife(ownSoil) }),
          boxId: selectedEquipment.boxId ?? undefined,
          exhaustId: selectedEquipment.exhaustId ?? undefined,
          fanId: selectedEquipment.fanId ?? undefined,
          diseases: [],
          quality: null,
          photoperiod: ideal ? ideal.photoperiodVeg : 16,
          humidifierWater: selectedEquipment.humidifierWater ?? 0,
          lastAutoWaterTime: 0,
          substrateMoisture: 100,
          uvBonus: 1,
          irBonus: 1,
          // 🔥 НОВЫЕ ПОЛЯ
          seedDurationDays: seedDuration,
          sproutDurationDays: sproutDuration,
          vegDurationDays: vegDuration,
          floweringDurationDays: floweringDuration,
          fruitingDurationDays: fruitingDuration,
          seedElapsedDays: seedDuration * woke,
          sproutElapsedDays: 0,
          daysInVeg: 0,
          floweringTriggerDay: null,
          daysInFlowering: 0,
          daysInFruiting: 0,
          isPhotoperiod,
          growthDays: seedDuration * woke,
          ...(line ? { nature: line.nature, lineId: line.id } : gameStore.profile.level >= NATURE_LEVEL && { nature: rollNature(strain) }),
          ...(root && { graft: { rootId: root.id, nature: getGraftNature(strain, root), days: 0, good: 0 } }),
          potRules: 2,
          lastGrowthUpdate: getNow(),
        };

        set((state) => ({
          plants: [...state.plants, newPlant]
        }));

        const game = useGameStore.getState();
        game.addAchievementProgress('planting', 1);
        game.completeTutorialStep('plant');

        console.log(`[plantStore] Посажено растение ${newPlant.plantId} (${strain.name})`);
        return true;
      },

      updatePlant: (plantId, newState) => {
        set((state) => ({
          plants: state.plants.map(p => p.plantId === plantId ? newState : p)
        }));
      },

      getQualityReport: (plant) => {
        const { decorOwned, selectedEquipment } = useGameStore.getState();
        const bonus = { decor: getDecorBonus(decorOwned), filter: Math.round(getFilterEffect(selectedEquipment).quality) };
        return explainQuality(plant, calculateQuality(plant, bonus.decor + bonus.filter), bonus);
      },

      previewHarvest: (plantId) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        if (!plant || !canPick(plant)) return null;
        const ripeness = getRipeness(plant);
        return get().estimateHarvest(plant, { ripeness, quality: Math.round(get().getQualityReport(plant).quality * ripeness.quality) });
      },

      estimateHarvest: (plant, guess = {}) => {
        const strain = findStrain(plant.strainId);
        if (!strain) return null;
        const game = useGameStore.getState();
        const quality = guess.quality ?? get().getQualityReport(plant).quality;
        const inSeason = isInSeason(guess.season ?? game.season, strain.category);
        const reward = getHarvestReward(strain, quality, game.profile.level, getRays(plant), inSeason ? SEASON_BONUS : 1);
        const isPollinated = plant.pollinated !== undefined;
        const potCrop = getPotCrop(plant);
        const timing = guess.ripeness?.crop ?? 1;
        const crop = timing * potCrop * (1 + getBoost(plant, 'bloom')) * (isPollinated ? POLLINATED_CROP : 1) * getYieldFactor(plant) * getTrainingFactor(plant) * getBeeFactor(plant) * getNatureCrop(plant)
          * getPotFactor(plant, game.inventory.find((i) => i.id === plant.potId)?.equipment as Pot | undefined);
        return {
          strain, quality, inSeason,
          reward: { ...reward, coins: Math.round(reward.coins * crop * getMasteryBonus(game.mastery, 'crop')), exp: Math.round(reward.exp * Math.min(1, timing) * potCrop * getMasteryBonus(game.mastery, 'science')) },
          grams: Math.round(getHarvestGrams(strain, quality) * crop),
          resinBoost: getBoost(plant, 'resin'),
          isPollinated,
          feeding: getYieldFactor(plant),
          training: getTrainingFactor(plant),
          nature: getNatureCrop(plant),
          ripeness: guess.ripeness,
          scent: guess.ripeness ? getFreshScent(plant, quality, guess.ripeness) : null,
        };
      },

      harvest: (plantId, keep) => {
        const isHidden = isUnnamed(get().plants.find((p) => p.plantId === plantId)?.strainId);
        // Имя неизвестного сорта открывается при сборе: дальше это обычный урожай
        if (isHidden && get().previewHarvest(plantId)) set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? { ...p, strainId: toNamed(p.strainId!) } : p)) }));
        const plant = get().plants.find((p) => p.plantId === plantId);
        const preview = get().previewHarvest(plantId);
        if (!plant || !preview) return null;
        const { strain, quality, reward, inSeason, grams, resinBoost, scent } = preview;
        const ripeness = preview.ripeness ?? getRipeness(plant);

        const game = useGameStore.getState();
        const levelBefore = game.profile.level;
        const full = get().getQualityReport(plant);
        const report: QualityReport = quality === full.quality ? full : {
          quality,
          lines: [...full.lines, { key: 'early' as const, points: quality - full.quality, title: 'Сняли раньше срока', advice: 'Дайте урожаю дозреть. Лупа покажет лучший момент.' }].sort((a, b) => a.points - b.points),
        };
        if (keep === 'pantry') {
          if (!game.storeHarvest(strain.category, quality, reward.coins)) return null;
        } else if (keep) {
          const store = keep === 'dry' ? game.dryHarvest : game.freezeHarvest;
          if (strain.category !== PlantVariety.WEED || !store({ strainId: strain.id, quality, grams, value: reward.coins, ...(resinBoost > 0 && { resinBoost }), ...(scent && { scent: scent.strength }) })) return null;
        }
        game.noteScent(strain.id, scent?.strength);

        // Редкое семя дают только за долгий урожай, иначе скороспелки приносили бы его каждые 17 минут
        const rareSeed = quality > 90 && strain.growth >= 480 && Math.random() < 0.2 * (getWaves(strain.category) > 1 ? WAVE_SHARE : 1);
        if (rareSeed) game.addSeed('weed-blue-dream');

        const next = startNextWave(plant);
        set((state) => ({ plants: state.plants.flatMap((p) => (p.plantId !== plantId ? [p] : next ? [next] : [])) }));
        const soil = next ? null : game.returnSoil(plant);
        if (!keep) game.addCoins(reward.coins);
        game.addExperience(reward.exp);
        useGameStore.setState((state) => ({
          profile: { ...state.profile, totalHarvests: state.profile.totalHarvests + 1 },
        }));
        game.addAchievementProgress('harvest', 1);
        game.addAchievementProgress('strain', 1, plant.strainId);
        game.updateQuestProgress('harvest');
        game.trackEvent({ kind: 'harvest', variety: strain.category, strainId: strain.id, quality, isKept: !!keep && keep !== 'pantry', isStored: keep === 'pantry' });
        const news = game.recordHarvest(strain.id, quality);
        // В альбоме только сорта из магазина, а свои лежат в банке семян
        const albumNews = strain.own && news === 'new' ? null : news;
        const seeds = plant.pollinated ? game.createSeeds(strain.id, plant.pollinated.fatherId, plant.pollinated.name, quality,
          inheritNature(plant.nature, plant.pollinated.fatherId === strain.id ? plant.nature : plant.pollinated.nature)) : [];
        game.logHarvest(plant, quality);
        if (plant.graft) game.learnGrafts([getPairKey(strain.id, plant.graft.rootId)]);
        const order = game.deliverHarvest(strain, quality);
        game.completeTutorialStep('harvest');

        const foundUnnamed = game.findUnnamed(get().getAllPlants().some((p) => isUnnamed(p.strainId)));

        const level = useGameStore.getState().profile.level;
        return {
          coins: keep ? 0 : reward.coins,
          exp: reward.exp,
          kept: keep ? { how: keep, grams: keep === 'pantry' ? getPortions(strain.category) : keep === 'freeze' ? grams * FROZEN_WEIGHT : grams } : null,
          name: strain.name,
          variety: plant.variety,
          strainId: strain.id,
          quality,
          rareSeed,
          isNamed: isHidden,
          foundUnnamed,
          seeds,
          albumNews,
          inSeason,
          order,
          newLevel: level > levelBefore ? level : null,
          report,
          ripeness,
          scent,
          soil,
          wavesLeft: next ? getWavesLeft(next) : 0,
          plant,
        };
      },

      waterPlant: (plantId, volume) => {
        const state = get();
        const plantIndex = state.plants.findIndex((p) => p.plantId === plantId);
        if (plantIndex === -1) return false;

        const plant = state.plants[plantIndex];
        if (isDead(plant)) return false;
        const gameStore = useGameStore.getState();
        const inventory = gameStore.inventory;

        const potId = plant.potId;
        const potItem = potId ? inventory.find(i => i.id === potId) : null;
        const pot = potItem?.equipment as any;
        const actualVolume = volume ?? 0.5 * (pot?.volumeMultiplier ?? 1);

        const tankWater = gameStore.selectedEquipment.tankWater ?? 0;
        if (tankWater < actualVolume) {
          console.warn(`[waterPlant] Недостаточно воды в баке! Нужно ${actualVolume.toFixed(1)} л`);
          return false;
        }

        const solution = gameStore.getSolution();
        // В обучении просят полить только что посаженное: за это не наказываем. Гидропоника лишнее возвращает в бак
        const canFlood = gameStore.tutorialDone.includes('water') && !findSystem(plant.potId);

        const successWater = gameStore.useWaterFromTank(actualVolume);
        if (!successWater) {
          console.warn(`[waterPlant] Не удалось израсходовать воду`);
          return false;
        }

        set((state) => ({
          plants: state.plants.map((p) =>
            p.plantId === plantId
              ? { ...p, ...applyWatering(p, actualVolume, solution), ...(canFlood && { flood: addFlood(p) }), care: addCare(p.care, { pours: 1, excess: canFlood && isWetEnough(p) ? 1 : 0 }) }
              : p
          ),
        }));

        // Лишний полив вредит, поэтому в задания не идёт
        if (!isWetEnough(plant)) gameStore.updateQuestProgress('water');
        gameStore.completeTutorialStep('water');
        return true;
      },

      flushPlant: (plantId) =>
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? flushSoil(p) : p)) })),

      fertilizePlant: (plantId) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        if (!plant || isDead(plant)) return 'empty';
        if (isWellFed(plant)) {
          useGameStore.getState().completeTutorialStep('fertilize');
          return 'full';
        }
        // Корни в растворе, поэтому подкормка – это крепость раствора в баке
        if (findSystem(plant.potId)) {
          if (useGameStore.getState().mixTank(get().plants) <= 0) return useGameStore.getState().inventory.some((i) => i.type === 'fertilizer' && i.quantity > 0) ? 'full' : 'empty';
          get().waterPlant(plantId);
          useGameStore.getState().updateQuestProgress('fertilize');
          useGameStore.getState().completeTutorialStep('fertilize');
          return 'fed';
        }
        const best = pickFertilizer(useGameStore.getState().inventory, plant.stage);
        if (!best) return 'empty';

        const ml = Math.min(FEED_ML, best.quantity);
        useGameStore.setState((state) => ({
          inventory: state.inventory
            .map((i) => (i.id === best.config.id ? { ...i, quantity: i.quantity - ml } : i))
            .filter((i) => i.id !== best.config.id || i.quantity > 0),
        }));
        set((state) => ({
          plants: state.plants.map((p) => (p.plantId === plantId ? { ...applyFeeding(p, best.config, ml), care: addCare(p.care, { feeds: 1 }) } : p)),
        }));
        useGameStore.getState().updateQuestProgress('fertilize');
        useGameStore.getState().completeTutorialStep('fertilize');
        return 'fed';
      },

      boostPlant: (plantId, boosterId) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        const booster = EQUIPMENT_SHOP.boosters.find((b) => b.id === boosterId);
        const game = useGameStore.getState();
        if (!plant || !booster || !canBoost(booster.kind, plant) || !game.inventory.some((i) => i.id === boosterId && i.quantity > 0)) return false;
        useGameStore.setState((state) => ({
          inventory: state.inventory
            .map((i) => (i.id === boosterId ? { ...i, quantity: i.quantity - 1 } : i))
            .filter((i) => i.id !== boosterId || i.quantity > 0),
        }));
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? applyBooster(booster.kind, p) : p)) }));
        game.updateQuestProgress('fertilize');
        return true;
      },

      trainPlant: (plantId, how) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        if (!plant || useGameStore.getState().profile.level < TRAINING_LEVEL) return false;
        const trained = { top: cutTop, tie: tieBranches, shoots: removeShoots }[how](plant);
        if (trained === plant) return false;
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? trained : p)) }));
        return true;
      },

      takeCutting: (plantId) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        const strain = findStrain(plant?.strainId);
        const game = useGameStore.getState();
        if (!plant || !strain || getCutProblem(plant) || game.profile.level < NATURE_LEVEL || game.profile.coins < getCutPrice(strain)) return null;
        const line = game.addCutting(plant, strain.name);
        if (!line) return null;
        useGameStore.setState((state) => ({ profile: { ...state.profile, coins: state.profile.coins - getCutPrice(strain) } }));
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? { ...p, cuts: (p.cuts ?? 0) + 1, lineId: line.id } : p)) }));
        return line.name;
      },

      collectPollen: (plantId) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        const game = useGameStore.getState();
        if (!plant || isHerb(plant.variety) || plant.stage !== 'flowering' || plant.health <= 0 || plant.pollenTaken || isUnnamed(plant.strainId) || game.profile.level < BREEDING_LEVEL) return false;
        if (!game.addPollen(plant.strainId, plant.nature)) return false;
        game.trackEvent({ kind: 'pollen' });
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? { ...p, pollenTaken: true } : p)) }));
        return true;
      },

      pollinatePlant: (plantId, fatherId, name) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        const mother = findStrain(plant?.strainId);
        const father = findStrain(fatherId);
        const game = useGameStore.getState();
        if (!plant || !mother || !father || isHerb(plant.variety) || plant.stage !== 'flowering' || plant.health <= 0 || plant.pollinated || isUnnamed(plant.strainId)) return false;
        if (!canCross(mother, father) || game.profile.level < BREEDING_LEVEL || game.ownStrains.length >= MAX_OWN_STRAINS) return false;
        const nature = fatherId === plant.strainId ? undefined : game.pollenNature[fatherId]?.[0];
        // Своей пыльцы у растения достаточно
        if (fatherId !== plant.strainId && !game.usePollen(fatherId)) return false;
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? { ...p, pollinated: { fatherId, name, ...(nature && { nature }) } } : p)) }));
        game.trackEvent({ kind: 'pollinate' });
        return true;
      },

      nameStrain: (plantId, answer) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        if (!plant || plant.guessed || !isUnnamed(plant.strainId) || plant.health <= 0 || plant.stage === 'seed' || plant.stage === 'sprout') return false;
        const real = toNamed(plant.strainId!);
        const isRight = answer === real;
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? { ...p, ...(isRight ? { strainId: real } : { guessed: answer ?? 'none' }) } : p)) }));
        if (isRight) useGameStore.getState().noteRecognized(real);
        return isRight;
      },

      removePlant: (plantId) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        if (plant) useGameStore.getState().returnSoil(plant);
        set((state) => ({
          plants: state.plants.filter(p => p.plantId !== plantId)
        }));
      },

      updateHumidifierWater: (newWater) => {
        set((state) => ({
          plants: state.plants.map(p => ({
            ...p,
            humidifierWater: newWater,
          }))
        }));
      },

      cureDisease: (plantId, disease) => {
        set((state) => ({
          plants: state.plants.map(p =>
            p.plantId === plantId
              ? {
                  ...p,
                  diseases: p.diseases.filter(d => d !== disease),
                  pests: { ...p.pests, [disease]: 0 },
                  diseaseProtection: {
                    ...p.diseaseProtection,
                    [disease]: (p.growthDays ?? 0) + SIMULATION.diseases.protectionDays,
                  },
                }
              : p
          )
        }));
        console.log(`[cureDisease] Болезнь ${disease} удалена у растения ${plantId}`);
      },
    }),
    {
      name: 'plant-storage',
      version: 1,
      migrate: (saved) => {
        const state = saved as PlantStore;
        return { ...state, plants: (state.plants ?? []).map(speedUpOldPlant) };
      },
    }
  )
);