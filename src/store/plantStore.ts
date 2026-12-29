import { choosePart, findPart, findSystem, getPartLeft, getPartNeed } from '../utils/hydro';
import { getNow } from '../utils/clock';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlantState } from '../types/plant';
import { findSubstrate, getPotLiters } from '../utils/soil';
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
import { applyBooster, canBoost, getBoost } from '../utils/boosters';
import { FROZEN_WEIGHT, getHarvestGrams } from '../utils/rosin';
import { getPortions } from '../utils/cooking';
import type { KeepMethod } from '../utils/rosin';
import { canGrowIn, getBeeFactor } from '../utils/neighbors';
import { applyWatering, flushSoil, getYieldFactor } from '../utils/nutrition';
import { SIMULATION } from '../config/simulation';
import { getTrainingFactor, TRAINING_LEVEL, TRAININGS } from '../utils/training';
import type { TrainingKind } from '../utils/training';
import { canHarvest, getLateLoss, getUnripe, getUnripeMass, getUnripeQuality } from '../utils/ripeness';
import { addCare } from '../utils/diary';
import { getPotFactor, getWavesLeft, startNextWave } from '../utils/waves';
import { getWaves, isHerb, WAVE_SHARE } from '../config/seeds/waves';
import { explainQuality } from '../utils/qualityReport';
import type { QualityLine, QualityReport } from '../utils/qualityReport';
import { addFlood, isDead, isWetEnough } from '../utils/flooding';
import { isInSeason, SEASON_BONUS } from '../data/seasons';
import type { Pot } from '../types/equipment';
import type { CustomerOrder } from '../data/orders';
import type { SeedStrain } from '../config/seeds/types';
import { PlantVariety } from '../types/plant';

export interface HarvestResult extends HarvestReward {
  name: string;
  variety: string;
  strainId: string;
  quality: number;
  rareSeed: boolean;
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
  /** Куст остался в горшке: сколько урожаев он ещё даст */
  wavesLeft: number;
  /** Растение в момент сбора: по нему рисуется дневник */
  plant: PlantState;
}

interface HarvestPreview {
  strain: SeedStrain;
  quality: number;
  report: QualityReport;
  /** Урожай ещё не дозрел: какое качество вышло бы у спелого и сколько веса он набрал, 0–1 */
  early: { quality: number; mass: number } | null;
  reward: HarvestReward;
  inSeason: boolean;
  grams: number;
  /** Прибавка к смолистости от удобрения */
  resinBoost: number;
  isPollinated: boolean;
  /** Во сколько раз формировка изменила вес урожая */
  training: number;
  /** Во сколько раз питание изменило вес урожая */
  feeding: number;
}

interface PlantStore {
  plants: PlantState[];
  selectedStrainId: string | null;
  setSelectedStrainId: (strainId: string) => void;
  /** mixId – своя смесь земли. Без неё берётся обычная земля */
  plantSeed: (plantedAtDay: number, strainId?: string, soilId?: string | null, chosenPotId?: string | null) => boolean;
  updatePlant: (plantId: string, newState: PlantState) => void;
  /** Качество урожая при таком уходе и из чего оно сложилось. Перезревшее теряет качество */
  getQualityReport: (plant: PlantState) => QualityReport;
  /** Собирает урожай. keep – не продавать, а высушить или заморозить. null, если собирать рано или нет места */
  harvest: (plantId: string, keep?: KeepMethod) => HarvestResult | null;
  /** Что даст растение, если собрать его сейчас. null, если собирать совсем рано */
  previewHarvest: (plantId: string) => HarvestPreview | null;
  waterPlant: (plantId: string, volume?: number) => boolean;
  /** Промывает землю чистой водой из крана: уносит соли после передозировки */
  flushPlant: (plantId: string) => void;
  /** fed – подкормлено, full – растение сыто, empty – нет удобрений */
  fertilizePlant: (plantId: string) => 'fed' | 'full' | 'empty';
  /** Вносит особое удобрение из запаса */
  boostPlant: (plantId: string, boosterId: string) => boolean;
  /** Формирует куст: top – прищипка канны, tie – подвязка, shoots – пасынки, bud – первый цветок перца, runners – усы клубники, pinch – прищипка базилика */
  trainPlant: (plantId: string, how: TrainingKind) => boolean;
  /** Собирает порцию пыльцы с цветущего растения */
  collectPollen: (plantId: string) => boolean;
  /** Опыляет цветущее растение. Семена появятся вместе с урожаем */
  pollinatePlant: (plantId: string, fatherId: string, name: string) => boolean;
  /** Свободный горшок для посадки: сначала экипированный, потом любой другой */
  getFreePotId: () => string | null;
  /** Все виды свободных горшков и систем, первым тот, что стоит в саду */
  getFreePotIds: () => string[];
  removePlant: (plantId: string) => void;
  updateHumidifierWater: (newWater: number) => void;
  getMaxPlants: () => number;
  getRemainingSlots: () => number;
  cureDisease: (plantId: string, disease: string) => void;
}

/** Растение тратит силы на семена, поэтому урожая меньше */
export const POLLINATED_CROP = 0.4;
/** С этого уровня открывается скрещивание */

/** Добавляет к разбору качества строку о том, что урожай сняли не вовремя */
const addRipeness = ({ quality, lines }: QualityReport, line: Omit<QualityLine, 'key'>): QualityReport => ({
  quality: quality + line.points, lines: [...lines, { key: 'ripeness' as const, ...line }].sort((a, b) => a.points - b.points),
});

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
      selectedStrainId: null,

      setSelectedStrainId: (strainId) => set({ selectedStrainId: strainId }),

      getMaxPlants: () => {
        const boxId = useGameStore.getState().selectedEquipment.boxId;
        return EQUIPMENT_SHOP.boxes.find((b) => b.id === boxId)?.plantSlots ?? 1;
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
          return owned > get().plants.filter((p) => p.potId === id).length;
        };
        const others = inventory.map((i) => i.id).filter((id) =>
          id !== equipped && getEquipSlot(id) === 'pot' && getRequiredEquipmentLevel(id) <= profile.level && isFree(id));
        return [...(isFree(equipped) ? [equipped] : []), ...others];
      },

      plantSeed: (plantedAtDay, strainId, soilId = null, chosenPotId) => {
        const finalStrainId = strainId || get().selectedStrainId;
        if (!finalStrainId) {
          console.warn('[plantSeed] Сорт не выбран');
          return false;
        }

        const gameStore = useGameStore.getState();
        let seedCount = gameStore.getSeedCount(finalStrainId);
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

        const selectedEquipment = useGameStore.getState().selectedEquipment;
        if (!canGrowIn(strain.category, selectedEquipment.boxId)) return false;
        const potId = chosenPotId ? get().getFreePotIds().find((id) => id === chosenPotId) : get().getFreePotId();
        if (!potId) {
          console.warn('[plantSeed] Нет свободного горшка');
          return false;
        }

        // В гидропонике вместо земли наполнитель или деталь. Не хватает – сажать не во что
        const system = findSystem(potId);
        const part = system && findPart(soilId ?? choosePart(system, finalStrainId, gameStore.inventory, get().plants));
        if (system && (!part || !system.hydro.parts.includes(part.id) || getPartLeft(part, gameStore.inventory, get().plants) < getPartNeed(part, finalStrainId))) return false;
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

        const useSuccess = gameStore.useSeed(finalStrainId);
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

        const bonus = useGameStore.getState().getEquipmentBonus();
        const totalGrowthTime = (strain.growthMinutes * 60) / (bonus.growthMultiplier || 1);
        const totalDays = (strain.growthMinutes * 60) / SIMULATION.time.dayDurationSeconds;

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

        const newPlant: PlantState = {
          plantId: generatePlantId(),
          variety: strain.category,
          strainId: strain.id,
          isAutoflower: !isPhotoperiod,
          stage: 'seed' as any,
          progress: 0,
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
          seedElapsedDays: 0,
          sproutElapsedDays: 0,
          daysInVeg: 0,
          floweringTriggerDay: null,
          daysInFlowering: 0,
          daysInFruiting: 0,
          isPhotoperiod,
          growthDays: 0,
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
        const report = explainQuality(plant, calculateQuality(plant, bonus.decor + bonus.filter), bonus);
        const loss = Math.min(report.quality, getLateLoss(plant));
        return loss ? addRipeness(report, { points: -loss, title: 'Перезрело', advice: 'Спелый урожай ждёт сутки без потерь. Соберите его за это время.' }) : report;
      },

      previewHarvest: (plantId) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        const strain = findStrain(plant?.strainId);
        if (!plant || !strain || !canHarvest(plant)) return null;

        const game = useGameStore.getState();
        const ripe = get().getQualityReport(plant);
        const unripe = getUnripe(plant);
        const mass = getUnripeMass(unripe);
        const report = unripe > 0
          ? addRipeness(ripe, { points: Math.round(ripe.quality * getUnripeQuality(unripe)) - ripe.quality, title: 'Собрано раньше срока', advice: 'Дождитесь полной спелости: в последние дни урожай набирает вес и аромат.' })
          : ripe;
        const { quality } = report;
        const inSeason = isInSeason(game.season, strain.category);
        const reward = getHarvestReward(strain, quality, game.profile.level, getRays(plant), inSeason ? SEASON_BONUS : 1);
        const isPollinated = plant.pollinated !== undefined;
        const crop = (1 + getBoost(plant, 'bloom')) * (isPollinated ? POLLINATED_CROP : 1) * getYieldFactor(plant) * getTrainingFactor(plant) * mass * getBeeFactor(plant)
          * getPotFactor(plant, game.inventory.find((i) => i.id === plant.potId)?.equipment as Pot | undefined);
        return {
          strain, quality, report, inSeason,
          early: unripe > 0 ? { quality: ripe.quality, mass } : null,
          reward: { ...reward, coins: Math.round(reward.coins * crop * getMasteryBonus(game.mastery, 'crop')), exp: Math.round(reward.exp * getMasteryBonus(game.mastery, 'science')) },
          grams: Math.round(getHarvestGrams(strain, quality) * crop),
          resinBoost: getBoost(plant, 'resin'),
          isPollinated,
          feeding: getYieldFactor(plant),
          training: getTrainingFactor(plant),
        };
      },

      harvest: (plantId, keep) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        const preview = get().previewHarvest(plantId);
        if (!plant || !preview) return null;
        const { strain, quality, report, reward, inSeason, grams, resinBoost } = preview;

        const game = useGameStore.getState();
        const levelBefore = game.profile.level;
        if (keep === 'pantry') {
          if (!game.storeHarvest(strain.category, quality, reward.coins)) return null;
        } else if (keep) {
          const store = keep === 'dry' ? game.dryHarvest : game.freezeHarvest;
          if (strain.category !== PlantVariety.WEED || !store({ strainId: strain.id, quality, grams, value: reward.coins, ...(resinBoost > 0 && { resinBoost }) })) return null;
        }

        // Редкое семя дают только за долгий урожай, иначе скороспелки приносили бы его каждые 17 минут
        const rareSeed = quality > 90 && strain.growth >= 480 && Math.random() < 0.2 * (getWaves(strain.category) > 1 ? WAVE_SHARE : 1);
        if (rareSeed) game.addSeed('weed-blue-dream');

        const next = startNextWave(plant);
        set((state) => ({ plants: state.plants.flatMap((p) => (p.plantId !== plantId ? [p] : next ? [next] : [])) }));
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
        const seeds = plant.pollinated ? game.createSeeds(strain.id, plant.pollinated.fatherId, plant.pollinated.name, quality) : [];
        const order = game.deliverHarvest(strain, quality);
        game.completeTutorialStep('harvest');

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
          seeds,
          albumNews,
          inSeason,
          order,
          newLevel: level > levelBefore ? level : null,
          report,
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
        const trained = TRAININGS[how](plant);
        if (trained === plant) return false;
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? trained : p)) }));
        return true;
      },

      collectPollen: (plantId) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        const game = useGameStore.getState();
        if (!plant || isHerb(plant.variety) || plant.stage !== 'flowering' || plant.health <= 0 || plant.pollenTaken || game.profile.level < BREEDING_LEVEL) return false;
        if (!game.addPollen(plant.strainId)) return false;
        game.trackEvent({ kind: 'pollen' });
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? { ...p, pollenTaken: true } : p)) }));
        return true;
      },

      pollinatePlant: (plantId, fatherId, name) => {
        const plant = get().plants.find((p) => p.plantId === plantId);
        const mother = findStrain(plant?.strainId);
        const father = findStrain(fatherId);
        const game = useGameStore.getState();
        if (!plant || !mother || !father || isHerb(plant.variety) || plant.stage !== 'flowering' || plant.health <= 0 || plant.pollinated) return false;
        if (!canCross(mother, father) || game.profile.level < BREEDING_LEVEL || game.ownStrains.length >= MAX_OWN_STRAINS) return false;
        // Своей пыльцы у растения достаточно
        if (fatherId !== plant.strainId && !game.usePollen(fatherId)) return false;
        set((state) => ({ plants: state.plants.map((p) => (p.plantId === plantId ? { ...p, pollinated: { fatherId, name } } : p)) }));
        game.trackEvent({ kind: 'pollinate' });
        return true;
      },

      removePlant: (plantId) => {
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