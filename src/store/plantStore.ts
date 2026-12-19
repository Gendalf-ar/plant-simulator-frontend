import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlantState } from '../types/plant';
import type { Substrate } from '../types/equipment';
import { useGameStore } from './gameStore';
import { calculateQuality } from '../utils/qualityCalculator';
import { BASE_REWARDS } from '../utils/constants';
import { SEED_STRAINS } from '../data/seedData';

interface PlantStore {
  plants: PlantState[];
  selectedStrainId: string | null;
  setSelectedStrainId: (strainId: string) => void;
  plantSeed: (plantedAtDay: number, strainId?: string) => boolean;
  updatePlant: (plantId: string, newState: PlantState) => void;
  harvest: (plantId: string) => void;
  waterPlant: (plantId: string, volume?: number) => void;
  fertilizePlant: (plantId: string) => void;
  removePlant: (plantId: string) => void;
  updateHumidifierWater: (newWater: number) => void;
  getMaxPlants: () => number;
  getRemainingSlots: () => number;
  cureDisease: (plantId: string, disease: string) => void;
}

const generatePlantId = () => 'plant_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

export const usePlantStore = create<PlantStore>()(
  persist(
    (set, get) => ({
      plants: [],
      selectedStrainId: null,

      setSelectedStrainId: (strainId) => set({ selectedStrainId: strainId }),

      getMaxPlants: () => {
        const boxId = useGameStore.getState().selectedEquipment.boxId;
        if (!boxId) return 1;
        const inv = useGameStore.getState().inventory.find(i => i.id === boxId && i.type === 'equipment');
        if (!inv || !inv.equipment || !('volume' in inv.equipment)) return 1;
        const volume = (inv.equipment as any).volume || 200;
        return Math.max(1, Math.floor(volume / 50));
      },

      getRemainingSlots: () => {
        const max = get().getMaxPlants();
        const current = get().plants.length;
        return Math.max(0, max - current);
      },

      plantSeed: (plantedAtDay, strainId) => {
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
          const strain = SEED_STRAINS.find(s => s.id === finalStrainId);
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

        const strain = SEED_STRAINS.find(s => s.id === finalStrainId);
        if (!strain) {
          console.warn('[plantSeed] Сорт не найден');
          return false;
        }

        const selectedEquipment = useGameStore.getState().selectedEquipment;
        if (!selectedEquipment.potId) {
          console.warn('[plantSeed] Нет экипированного горшка');
          return false;
        }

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
        const totalGrowthTime = strain.baseGrowthDays * 24 * 3600 / (bonus.growthMultiplier || 1);
        const totalDays = strain.baseGrowthDays;

        const substrateId = selectedEquipment.substrateId;
        let initialNPK = { n: 50, p: 50, k: 50 };

        if (substrateId) {
          const inv = useGameStore.getState().inventory.find(
            (item) => item.id === substrateId && item.type === 'equipment'
          );
          if (inv && inv.equipment && 'initialNPK' in inv.equipment) {
            const sub = inv.equipment as Substrate;
            if (sub.initialNPK) {
              initialNPK = sub.initialNPK;
            }
          }
        }

        const ideal = strain.idealConditions;

        // 🔥 ВЫЧИСЛЯЕМ ДЛИТЕЛЬНОСТИ СТАДИЙ
        const seedDuration = strain.seedDurationDays ?? (1 + Math.floor(Math.random() * 3));
        const sproutDuration = strain.sproutDurationDays ?? 3;
        let vegDuration: number | null = null;
        // Всё, что не фотопериодное, зацветает само (овощи, кактусы, автоцветы)
        const isPhotoperiod = strain.floweringType === 'photoperiod';
        if (!isPhotoperiod) {
          vegDuration = strain.autoflowerTransitionDays ?? 30;
        } else {
          vegDuration = null; // для фотопериодов вегетация не ограничена
        }
        const floweringDuration = strain.floweringDurationDays ?? 40;
        const fruitingDuration = strain.fruitingDurationDays ?? 15;

        const newPlant: PlantState = {
          plantId: generatePlantId(),
          variety: strain.category,
          strainId: strain.id,
          isAutoflower: !isPhotoperiod,
          stage: 'seed' as any,
          progress: 0,
          plantedAt: Date.now(),
          plantedAtDay,
          totalGrowthTime,
          totalDays,
          health: 100 + bonus.healthBonus,
          waterLevel: 100,
          lightLevel: 100,
          nutrition: 100,
          temperature: 25,
          humidity: 60,
          co2: 400,
          nitrogen: initialNPK.n,
          phosphorus: initialNPK.p,
          potassium: initialNPK.k,
          potId: selectedEquipment.potId ?? undefined,
          lightId: selectedEquipment.lightId ?? undefined,
          substrateId: selectedEquipment.substrateId ?? undefined,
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
          lastGrowthUpdate: Date.now(),
        };

        set((state) => ({
          plants: [...state.plants, newPlant]
        }));

        const game = useGameStore.getState();
        game.addAchievementProgress('planting', 1);
        game.addAchievementProgress('strain', 1, finalStrainId);

        console.log(`[plantStore] Посажено растение ${newPlant.plantId} (${strain.name})`);
        return true;
      },

      updatePlant: (plantId, newState) => {
        set((state) => ({
          plants: state.plants.map(p => p.plantId === plantId ? newState : p)
        }));
      },

      harvest: (plantId) => {
        set((state) => {
          const plant = state.plants.find(p => p.plantId === plantId);
          if (!plant) return state;

          if (plant.stage === 'fruiting' && plant.health > 0) {
            const quality = calculateQuality(plant);
            const rewards = BASE_REWARDS[plant.variety];
            if (!rewards) {
              console.warn('[harvest] Награды не найдены для сорта', plant.variety);
              return { plants: state.plants.filter(p => p.plantId !== plantId) };
            }

            const qualityFactor = 1 + (quality / 100) * 2;
            const profile = useGameStore.getState().profile;
            const levelBonus = 1 + profile.level * 0.05;

            const uvBonus = plant.uvBonus || 1;
            const irBonus = plant.irBonus || 1;

            let coins = Math.round(rewards.coins * qualityFactor * levelBonus * rewards.varietyMultiplier * uvBonus * irBonus);
            let exp = Math.round(rewards.exp * qualityFactor * levelBonus * rewards.varietyMultiplier * uvBonus * irBonus);

            if (quality > 90) {
              const bonusCoins = Math.round(coins * 0.2);
              coins += bonusCoins;
              exp += Math.round(exp * 0.2);
              console.log(`🌟 Качество ${quality}%! Бонус +${bonusCoins} монет`);
            }

            if (quality > 90 && Math.random() < 0.2) {
              const rareSeedId = 'weed-blue-dream';
              useGameStore.getState().addSeed(rareSeedId);
              console.log(`🎁 Вы получили редкое семя конопли!`);
            }

            useGameStore.getState().addCoins(coins);
            useGameStore.getState().addExperience(exp);

            const profileUpdate = useGameStore.getState().profile;
            useGameStore.setState({
              profile: { ...profileUpdate, totalHarvests: profileUpdate.totalHarvests + 1 }
            });

            useGameStore.getState().addAchievementProgress('harvest', 1);
            useGameStore.getState().updateQuestProgress('harvest');

            console.log(`🌾 Урожай собран! Качество: ${quality}% | Монет: ${coins} | Опыта: ${exp} (UV x${uvBonus}, IR x${irBonus})`);
          } else if (plant.health <= 0) {
            console.log(`🌱 Растение ${plant.plantId} погибло`);
          }

          return {
            plants: state.plants.filter(p => p.plantId !== plantId)
          };
        });
      },

      waterPlant: (plantId, volume) => {
        const state = get();
        const plantIndex = state.plants.findIndex((p) => p.plantId === plantId);
        if (plantIndex === -1) return;

        const plant = state.plants[plantIndex];
        const gameStore = useGameStore.getState();
        const inventory = gameStore.inventory;

        const potId = plant.potId;
        const potItem = potId ? inventory.find(i => i.id === potId) : null;
        const pot = potItem?.equipment as any;
        const baseVolume = volume ?? 0.5;
        const volumeMultiplier = pot?.volumeMultiplier ?? 1;
        const actualVolume = baseVolume * volumeMultiplier;

        const tankWater = gameStore.selectedEquipment.tankWater ?? 0;
        if (tankWater < actualVolume) {
          console.warn(`[waterPlant] Недостаточно воды в баке! Нужно ${actualVolume.toFixed(1)} л`);
          return;
        }

        const tankNPK = gameStore.selectedEquipment.tankNPK || { n: 0, p: 0, k: 0 };

        const successWater = gameStore.useWaterFromTank(actualVolume);
        if (!successWater) {
          console.warn(`[waterPlant] Не удалось израсходовать воду`);
          return;
        }

        const nReceived = tankNPK.n * actualVolume;
        const pReceived = tankNPK.p * actualVolume;
        const kReceived = tankNPK.k * actualVolume;

        const nIncrease = Math.min(20, nReceived / 10);
        const pIncrease = Math.min(20, pReceived / 10);
        const kIncrease = Math.min(20, kReceived / 10);

        const newWater = Math.min(100, plant.waterLevel + 20);
        const newHumidity = Math.min(100, plant.humidity + 5);
        const newN = Math.min(100, (plant.nitrogen || 0) + nIncrease);
        const newP = Math.min(100, (plant.phosphorus || 0) + pIncrease);
        const newK = Math.min(100, (plant.potassium || 0) + kIncrease);

        set((state) => ({
          plants: state.plants.map((p) =>
            p.plantId === plantId
              ? {
                  ...p,
                  waterLevel: newWater,
                  humidity: newHumidity,
                  nitrogen: newN,
                  phosphorus: newP,
                  potassium: newK,
                }
              : p
          ),
        }));

        gameStore.updateQuestProgress('water');
        console.log(`[waterPlant] Полив выполнен, израсходовано ${actualVolume.toFixed(1)} л воды, получено N=${nReceived.toFixed(1)} мг, P=${pReceived.toFixed(1)} мг, K=${kReceived.toFixed(1)} мг`);
      },

      fertilizePlant: (plantId) => {
        set((state) => ({
          plants: state.plants.map(p => {
            if (p.plantId !== plantId) return p;
            const newNutrition = Math.min(100, p.nutrition + 10);
            const newNitrogen = Math.min(100, p.nitrogen + 8);
            const newPhosphorus = Math.min(100, p.phosphorus + 5);
            const newPotassium = Math.min(100, p.potassium + 7);
            return {
              ...p,
              nutrition: newNutrition,
              nitrogen: newNitrogen,
              phosphorus: newPhosphorus,
              potassium: newPotassium,
            };
          })
        }));
        useGameStore.getState().updateQuestProgress('fertilize');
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
              ? { ...p, diseases: p.diseases.filter(d => d !== disease) }
              : p
          )
        }));
        console.log(`[cureDisease] Болезнь ${disease} удалена у растения ${plantId}`);
      },
    }),
    { name: 'plant-storage' }
  )
);