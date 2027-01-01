import type { FriendGarden } from '../api/friendsApi';
import { findDecor } from '../data/decor';
import type { DecorSetup } from '../data/decor';
import { useGameStore } from '../store/gameStore';
import type { Season } from '../types/game';
import type { PlantState } from '../types/plant';

type Own = ReturnType<typeof useGameStore.getState>;

/** Чужой сад в том виде, в каком его рисует сцена */
export interface GardenView extends Pick<Own, 'selectedEquipment' | 'climate' | 'inventory'> {
  plants: PlantState[];
  /** Названия сортов, которые вывел сам хозяин: в своём списке их нет */
  names: Record<string, string>;
  decor: DecorSetup;
  season: Season;
  day: number;
}

/** Друг присылает только видимое, остальное заполняем обычными значениями */
export const buildGardenView = (garden: FriendGarden): GardenView => {
  const { selectedEquipment, climate: usual } = useGameStore.getInitialState();
  const climate = { ...usual, ...garden.climate };
  // Датчик без показаний не рисуем: выдуманное число хуже, чем никакого
  const isKnown = (key: 'temperature' | 'humidity' | 'co2') => garden.climate?.[key] !== undefined;
  const plants = garden.plants.map((plant, i): PlantState => ({
    ...plant,
    plantId: `guest-${i}`,
    isAutoflower: true,
    isPhotoperiod: false,
    plantedAt: 0,
    plantedAtDay: 0,
    totalGrowthTime: 0,
    totalDays: 0,
    potRules: 2,
    lightLevel: 100,
    nutrition: 100,
    nitrogen: 100,
    phosphorus: 100,
    potassium: 100,
    ...climate,
    quality: null,
    photoperiod: 16,
    humidifierWater: 0,
    lastAutoWaterTime: 0,
    substrateMoisture: plant.waterLevel,
    uvBonus: 1,
    irBonus: 1,
    seedDurationDays: 1,
    sproutDurationDays: 1,
    vegDurationDays: 1,
    floweringDurationDays: 1,
    fruitingDurationDays: 1,
    seedElapsedDays: 0,
    sproutElapsedDays: 0,
    daysInVeg: 0,
    floweringTriggerDay: null,
    daysInFlowering: 0,
    daysInFruiting: 0,
  }));
  return {
    plants,
    names: Object.fromEntries(garden.plants.flatMap((p, i) => (p.ownName ? [[`guest-${i}`, p.ownName]] : []))),
    selectedEquipment: { ...selectedEquipment, boxId: null, potId: null, substrateId: null, ...garden.equipment, lightManualOverride: 'on',
      exhaustCurrentPower: 50,
      ...(!isKnown('temperature') && { sensorTempId: null }), ...(!isKnown('humidity') && { sensorHumidityId: null }), ...(!isKnown('co2') && { sensorCo2Id: null }),
    },
    climate,
    inventory: [],
    // У друга может быть украшение из новой версии игры, которого здесь ещё нет
    decor: Object.fromEntries(Object.entries(garden.decor).filter(([, id]) => findDecor(id))),
    season: garden.season,
    day: garden.day,
  };
};
