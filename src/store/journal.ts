import type { StoreApi } from 'zustand';
import type { JournalEntry } from '../api/saveApi';
import { countParked } from '../utils/gardens';
import type { BreedingState } from './breeding';
import type { GardensState, ParkedGarden } from './gardens';
import type { RarityState } from './rarity';

/** Сделки с сервера. Часть игрового хранилища */
export interface JournalState {
  /** Номер последней сделки, которая учтена в этом саду */
  journal: number;
  /**
   * Применяет сделку к саду. false – отдать нечего: вещи нет или она занята, монет не хватает.
   * force – забрать сколько есть, даже если вещь стоит в саду
   */
  applyEntry: (entry: JournalEntry, force: boolean) => boolean;
}

interface Owner extends JournalState, Pick<GardensState, 'parkedGarden'>, Pick<RarityState, 'takenDeliveries'>, Pick<BreedingState, 'ownStrains'> {
  profile: { coins: number };
  inventory: { id: string; quantity: number }[];
  selectedEquipment: object;
  getSpareQuantity: (id: string) => number;
  addSeed: (strainId: string) => boolean;
  buyEquipment: (type: string, id: string, price?: number) => boolean;
}

/** Убирает из сада то, чего у игрока больше нет */
const unequip = (equipment: object, gone: string[]) =>
  Object.fromEntries(
    Object.entries(equipment).map(([key, value]) => [key, key.endsWith('Id') && gone.includes(value as string) ? null : value])
  );

export const createJournal = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): JournalState => ({
  journal: 0,

  applyEntry: (entry, force) => {
    const before = get();
    const { journal, profile, inventory, selectedEquipment, getSpareQuantity } = before;
    if (entry.id <= journal) return true;
    // Сами вещи из лавки кладёт useDeliveries, он же помнит, какие уже получены
    if (entry.kind === 'delivery') {
      setState({ journal: entry.id } as Partial<T>);
      return true;
    }
    const leaving = entry.items.filter((item) => item.count < 0);
    const coins = profile.coins + entry.coins;
    // Монеты могут и добавляться, поэтому отказ только там, где сделка их забирает
    const isPossible = leaving.every((item) => getSpareQuantity(item.id) >= -item.count) && (entry.coins >= 0 || coins >= 0);
    if (!isPossible && !force) return false;

    const left = inventory.map((owned) => {
      const taken = leaving.filter((item) => item.id === owned.id).reduce((sum, item) => sum - item.count, 0);
      return taken > 0 ? { ...owned, quantity: Math.max(0, owned.quantity - taken) } : owned;
    });
    const gone = leaving.map((item) => item.id).filter((id) => !left.some((owned) => owned.id === id && owned.quantity > 0));
    const { parkedGarden } = before;
    // Осталась одна вещь на два сада: она остаётся там, где игрок сейчас
    const short = leaving.map((item) => item.id).filter((id) => countParked(parkedGarden, id) > 0
      && left.find((owned) => owned.id === id)!.quantity < countParked(parkedGarden, id) + (Object.values(selectedEquipment).includes(id) ? 1 : 0));
    const parked: ParkedGarden | null = parkedGarden && {
      ...parkedGarden, selectedEquipment: unequip(parkedGarden.selectedEquipment, [...gone, ...short]) as ParkedGarden['selectedEquipment'],
    };
    setState({
      journal: entry.id,
      profile: { ...profile, coins: Math.max(0, coins) },
      inventory: left.filter((owned) => !gone.includes(owned.id)),
      ...(gone.length > 0 && { selectedEquipment: unequip(selectedEquipment, gone) }),
      ...(gone.length + short.length > 0 && { parkedGarden: parked }),
    } as unknown as Partial<T>);
    for (const { id, type, count, strain } of entry.items) {
      if (count <= 0) continue;
      // Вместе с семенами приходит карточка сорта. Если лот вернулся, а карточка на месте, она остаётся прежней
      if (strain && !get().ownStrains.some((own) => own.id === id)) {
        const card = { ...strain, createdAt: Date.now(), ...(entry.coins < 0 && { isBought: true }) };
        setState({ ownStrains: [...get().ownStrains, card] } as unknown as Partial<T>);
      }
      const quantity = (get().inventory.find((owned) => owned.id === id)?.quantity ?? 0) + count;
      if (!(type === 'seed' ? get().addSeed(id) : get().buyEquipment(type, id, 0))) {
        // Старая версия игры не знает этой вещи. Сделка остаётся неучтённой, чтобы вещь не пропала
        setState(before);
        throw new Error(`Неизвестная вещь: ${id}`);
      }
      // Магазин кладёт целую упаковку, а в сделке ровно столько, сколько отдал продавец
      setState({ inventory: get().inventory.map((owned) => (owned.id === id ? { ...owned, quantity } : owned)) } as unknown as Partial<T>);
    }
    return true;
  },
});
