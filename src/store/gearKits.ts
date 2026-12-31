import type { StoreApi } from 'zustand';
import { getNow } from '../utils/clock';
import { getFreeInventory } from '../utils/gardens';
import type { GardensState } from './gardens';
import { applyKit, compareKit, hasKitGear, isKitOn, MAX_KIT_NAME, MAX_KITS, readKit } from '../utils/gearKit';
import type { GearKit } from '../utils/gearKit';

/** Наборы оборудования. Часть игрового хранилища */
export interface GearKitsState {
  gearKits: GearKit[];
  /** Сохраняет то, что стоит сейчас. Набор с таким же названием обновится. false – нет места или нечего сохранять */
  saveGearKit: (name: string) => boolean;
  removeGearKit: (id: string) => void;
  /** Ставит приборы набора и их настройки. false – всё уже так и стоит */
  turnOnGearKit: (id: string) => boolean;
}

interface Needs extends Pick<GardensState, 'parkedGarden'> {
  inventory: { id: string; name: string; quantity: number }[];
  selectedEquipment: object;
  /** Отмечает новое снаряжение в заданиях и достижениях */
  countEquipped: () => void;
}

export const createGearKits = <T extends GearKitsState & Needs>(setState: StoreApi<T>['setState'], get: () => T): GearKitsState => ({
  gearKits: [],
  saveGearKit: (rawName) => {
    const { gearKits, selectedEquipment } = get();
    const name = rawName.trim().slice(0, MAX_KIT_NAME);
    if (!name || !hasKitGear(selectedEquipment)) return false;
    const old = gearKits.find((k) => k.name.toLowerCase() === name.toLowerCase());
    if (!old && gearKits.length >= MAX_KITS) return false;
    const at = getNow();
    const kit: GearKit = { id: old?.id ?? `kit-${at}`, name, at, ...readKit(selectedEquipment) };
    setState({ gearKits: old ? gearKits.map((k) => (k === old ? kit : k)) : [...gearKits, kit] } as Partial<T>);
    return true;
  },
  removeGearKit: (id) => setState({ gearKits: get().gearKits.filter((k) => k.id !== id) } as Partial<T>),
  turnOnGearKit: (id) => {
    const { gearKits, selectedEquipment, countEquipped } = get();
    const inventory = getFreeInventory(get().inventory, get().parkedGarden);
    const kit = gearKits.find((k) => k.id === id);
    if (!kit) return false;
    const change = compareKit(kit, selectedEquipment, inventory);
    if (isKitOn(change)) return false;
    setState({ selectedEquipment: applyKit(kit, selectedEquipment, inventory) } as Partial<T>);
    if (change.add.length) countEquipped();
    return true;
  },
});
