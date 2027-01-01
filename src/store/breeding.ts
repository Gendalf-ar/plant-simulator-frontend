import type { StoreApi } from 'zustand';
import { breedSeeds, getDescent, getOwnDna, getStability, isFullDna, isSameDna, mixIdeal } from '../config/seeds/breeding';
import type { OwnStrain } from '../config/seeds/breeding';
import { findStrain } from '../config/seeds/registry';
import type { Achievement } from '../types/game';
import type { PlantNature } from '../types/plant';
import { isBetterNature, isWorthCard } from '../utils/nature';
import { updateRosinAchievements } from '../utils/rosinAchievements';
import type { ClonesState } from './clones';
import type { TrayState } from './tray';
import type { DailyState } from './daily';
import { usePlantStore } from './plantStore';
import type { ProcessingState } from './processing';

/** Больше карточек в банке не помещается: сохранение должно оставаться небольшим */
export const MAX_OWN_STRAINS = 60;
export const MAX_POLLEN = 5;
export const MAX_NAME = 30;
export const MAX_NOTE = 300;

/** bred – отбор, который семена получили от родителей */
export interface SeedLot { id: string; name: string; count: number; bred?: PlantNature }

/** Банк семян: пыльца и сорта, которые вывел игрок. Часть игрового хранилища */
export interface BreedingState {
  ownStrains: OwnStrain[];
  /** Порции пыльцы по сортам */
  pollen: Record<string, number>;
  /** Характер растений, с которых собрана пыльца: лучшая порция первой. У подаренной пыльцы его нет */
  pollenNature: Record<string, PlantNature[]>;
  addPollen: (strainId: string, nature?: PlantNature) => boolean;
  /** Берёт лучшую порцию */
  usePollen: (strainId: string) => boolean;
  /** Кладёт в банк семена от опылённого растения */
  createSeeds: (motherId: string, fatherId: string, name: string, quality: number, bred?: PlantNature) => SeedLot[];
  renameStrain: (id: string, name: string) => boolean;
  setStrainNote: (id: string, note: string) => void;
  /** Дописывает форму плодов и запах старым сортам: по чужой родословной покупатель их не узнает */
  settleForm: (id: string) => void;
  /** Почему карточку нельзя удалить. null – можно */
  getDeleteProblem: (id: string) => string | null;
  deleteStrain: (id: string) => boolean;
}

interface Owner extends BreedingState, Pick<ProcessingState, 'batches' | 'rosin' | 'rosinStats' | 'pressNotes' | 'prepNotes'>, Pick<DailyState, 'album'>, Pick<ClonesState, 'clones'>, Pick<TrayState, 'tray'> {
  inventory: { id: string; name: string; quantity: number }[];
  achievements: Achievement[];
  addSeed: (strainId: string) => boolean;
}

const without = <V>(record: Record<string, V>, id: string): Record<string, V> => Object.fromEntries(Object.entries(record).filter(([key]) => key !== id));

export const cleanName = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim();

export const createBreeding = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): BreedingState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  const change = (id: string, changes: Partial<OwnStrain>) =>
    set({ ownStrains: get().ownStrains.map((s) => (s.id === id ? { ...s, ...changes } : s)) });

  return {
    ownStrains: [],
    pollen: {},
    pollenNature: {},

    addPollen: (strainId, nature) => {
      const count = get().pollen[strainId] ?? 0;
      if (count >= MAX_POLLEN) return false;
      const known = (get().pollenNature[strainId] ?? []).slice(0, count);
      set({
        pollen: { ...get().pollen, [strainId]: count + 1 },
        ...(nature && { pollenNature: { ...get().pollenNature, [strainId]: [...known, nature].sort((a, b) => (isBetterNature(a, b) ? -1 : 1)) } }),
      });
      return true;
    },

    usePollen: (strainId) => {
      const { [strainId]: count = 0, ...rest } = get().pollen;
      if (count < 1) return false;
      const natures = (get().pollenNature[strainId] ?? []).slice(1);
      set({
        pollen: count > 1 ? { ...rest, [strainId]: count - 1 } : rest,
        pollenNature: natures.length && count > 1 ? { ...get().pollenNature, [strainId]: natures } : without(get().pollenNature, strainId),
      });
      return true;
    },

    createSeeds: (motherId, fatherId, name, quality, bred) => {
      const mother = findStrain(motherId);
      const father = findStrain(fatherId);
      if (!mother || !father) return [];
      const lots = breedSeeds(mother, father, quality);
      const taken = new Set(get().ownStrains.map((s) => s.name));
      const title = cleanName(name) || (motherId === fatherId ? `${mother.name.slice(0, MAX_NAME - 7)}, отбор` : cleanName(`${mother.name} × ${father.name}`));
      /** Братьев и сестёр различает номер */
      const createName = () => {
        if (lots.length === 1 && !taken.has(title)) return title;
        let n = 1;
        while (taken.has(`${title} №${n}`)) n++;
        return `${title} №${n}`;
      };

      return lots.map(({ dna, count }) => {
        // Чистый сорт от самоопыления повторяет сам себя, а повторное скрещивание чистых сортов даёт те же семена
        const same = motherId === fatherId && mother.own && isSameDna(mother.own.dna, dna) ? mother.own
          : get().ownStrains.find((s) => isSameDna(s.dna, dna) && [s.motherId, s.fatherId].sort().join() === [motherId, fatherId].sort().join());
        const isShopCopy = motherId === fatherId && !mother.own && getStability(mother) === 100 && !isWorthCard(bred);
        let id = isShopCopy ? motherId : same?.id;
        // Линия только улучшается: худшие семена к лучшим не подмешиваются
        if (same && bred && !isShopCopy && isBetterNature(bred, same.bred)) change(same.id, { bred });
        if (!id) {
          const newName = createName();
          taken.add(newName);
          // По началу номера игра узнаёт вид растения
          id = `${mother.category}-own-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
          set({
            ownStrains: [...get().ownStrains, {
              id, name: newName, category: mother.category, dna, ideal: mixIdeal(mother.idealConditions, father.idealConditions),
              motherId, fatherId, motherName: mother.name, fatherName: father.name, ...getDescent(mother, father), note: '', createdAt: Date.now(), ...(bred && { bred }),
            }],
          });
        }
        for (let i = 0; i < count; i++) get().addSeed(id);
        set({ achievements: updateRosinAchievements(get().achievements, get()) });
        return { id, name: findStrain(id)?.name ?? title, count, bred: findStrain(id)?.own?.bred };
      });
    },

    renameStrain: (id, value) => {
      const name = cleanName(value);
      if (!name || !get().ownStrains.some((s) => s.id === id)) return false;
      change(id, { name });
      set({ inventory: get().inventory.map((i) => (i.id === id ? { ...i, name } : i)) });
      return true;
    },

    setStrainNote: (id, note) => change(id, { note: note.slice(0, MAX_NOTE) }),

    settleForm: (id) => {
      const own = get().ownStrains.find((s) => s.id === id);
      if (own && !isFullDna(own)) change(id, { dna: getOwnDna(own) });
    },

    getDeleteProblem: (id) => {
      const { batches, rosin, clones, tray } = get();
      if (usePlantStore.getState().getAllPlants().some((p) => p.strainId === id || p.pollinated?.fatherId === id)) return 'Этот сорт сейчас растёт в саду';
      if (tray.seeds.some((s) => s.strainId === id)) return 'Семя этого сорта прорастает на блюдце';
      if (clones.some((c) => c.strainId === id)) return 'Растение этого сорта есть в питомнике';
      if ([...batches, ...rosin].some((b) => b.strainId === id)) return 'Урожай этого сорта лежит в мастерской';
      return null;
    },

    deleteStrain: (id) => {
      if (!get().ownStrains.some((s) => s.id === id) || get().getDeleteProblem(id)) return false;
      set({
        pollen: without(get().pollen, id),
        pollenNature: without(get().pollenNature, id),
        album: without(get().album, id),
        inventory: get().inventory.filter((i) => i.id !== id),
        pressNotes: get().pressNotes.filter((n) => n.strainId !== id),
        prepNotes: get().prepNotes.filter((n) => n.strainId !== id),
        ownStrains: get().ownStrains.filter((s) => s.id !== id),
      });
      return true;
    },
  };
};
