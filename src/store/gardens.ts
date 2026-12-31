import type { StoreApi } from 'zustand';
import { getNextStep, MAX_GARDEN_NAME } from '../data/gardens';
import type { Helpers } from '../utils/ailments';
import type { Climate, GearSettings } from './gameStore';

interface GardenGear {
  selectedEquipment: GearSettings;
  climate: Climate;
  helpers: Helpers;
}

/** Сад, где игрока сейчас нет. Его растения лежат в хранилище растений, в parked */
export interface ParkedGarden extends GardenGear {
  /** Когда созреют растения, если известно */
  ripeAt: Record<string, number>;
}

/** Второй сад. Часть игрового хранилища */
export interface GardensState {
  /** Мест во втором саду. 0 – сад ещё не куплен */
  gardenPlaces: number;
  /** В каком саду игрок: 1 или 2 */
  gardenNow: 1 | 2;
  /** Названия садов. Пустое – «Сад 1» и «Сад 2» */
  gardenNames: [string, string];
  parkedGarden: ParkedGarden | null;
  /** Покупает второй сад или расширяет его */
  buyGardenPlaces: () => boolean;
  renameGarden: (garden: 1 | 2, name: string) => void;
}

interface Owner extends GardensState, GardenGear {
  profile: { coins: number; level: number };
}

/** Новый сад пуст: приборы и бокс ставятся отдельно. Горшок и земля выбраны те же, что в первом */
const createGarden = (fresh: Owner, { potId, substrateId }: GearSettings): ParkedGarden => ({
  selectedEquipment: {
    ...Object.fromEntries(Object.entries(fresh.selectedEquipment).map(([key, value]) => [key, key.endsWith('Id') ? null : value])) as unknown as GearSettings,
    potId,
    substrateId,
  },
  climate: fresh.climate,
  helpers: {},
  ripeAt: {},
});

export const createGardens = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T, getInitial: () => T): GardensState => ({
  gardenPlaces: 0,
  gardenNow: 1,
  gardenNames: ['', ''],
  parkedGarden: null,

  buyGardenPlaces: () => {
    const { gardenPlaces, parkedGarden, profile, selectedEquipment } = get();
    const step = getNextStep(gardenPlaces);
    if (!step || profile.level < step.level || profile.coins < step.price) return false;
    setState({
      gardenPlaces: step.places,
      profile: { ...profile, coins: profile.coins - step.price },
      parkedGarden: parkedGarden ?? createGarden(getInitial(), selectedEquipment),
    } as Partial<T>);
    return true;
  },

  renameGarden: (garden, name) => {
    const names = [...get().gardenNames] as GardensState['gardenNames'];
    names[garden - 1] = name.trim().slice(0, MAX_GARDEN_NAME);
    setState({ gardenNames: names } as Partial<T>);
  },
});
