import type { StoreApi } from 'zustand';
import type { PlantNature, PlantState } from '../types/plant';
import { getNow } from '../utils/clock';
import { usePlantStore } from './plantStore';

/** Сколько растений помнит питомник и сколько черенков каждого хранит */
export const MAX_LINES = 6;
export const MAX_CUTTINGS = 3;
const MAX_LINE_NAME = 30;

/** Растение, которое игрок размножает черенками. Все клоны с тем же характером */
export interface CloneLine {
  id: string;
  strainId: string;
  name: string;
  nature: PlantNature;
  cuttings: number;
  /** Когда взяли первый черенок */
  at: number;
  /** Собранные урожаи: сколько, сумма качества и лучший из них */
  log?: { harvests: number; quality: number; best: { quality: number; potId?: string; boxId?: string; at: number } };
}

/** Питомник черенков. Часть игрового хранилища */
export interface ClonesState {
  clones: CloneLine[];
  /** Почему черенок некуда поставить. null – место есть */
  getNurseryProblem: (lineId?: string) => string | null;
  /** Ставит черенок в питомник и возвращает, к какому растению он относится. null – места нет */
  addCutting: (plant: PlantState, strainName: string) => CloneLine | null;
  spendCutting: (lineId: string) => boolean;
  /** Записывает урожай куста в историю */
  logHarvest: (plant: PlantState, quality: number) => void;
  renameLine: (lineId: string, name: string) => void;
  deleteLine: (lineId: string) => void;
}

const isGrowing = (lineId: string) => usePlantStore.getState().getAllPlants().some((p) => p.lineId === lineId);

export const createClones = <T extends ClonesState>(setState: StoreApi<T>['setState'], get: () => T): ClonesState => {
  const set = (clones: CloneLine[]) => setState({ clones } as Partial<T>);
  const change = (id: string, changes: Partial<CloneLine>) => set(get().clones.map((c) => (c.id === id ? { ...c, ...changes } : c)));
  /** Карточка, от которой не осталось ни черенков, ни кустов */
  const findEmpty = () => get().clones.find((c) => c.cuttings < 1 && !isGrowing(c.id));

  return {
    clones: [],

    getNurseryProblem: (lineId) => {
      const line = get().clones.find((c) => c.id === lineId);
      if (line) return line.cuttings < MAX_CUTTINGS ? null : `В питомнике уже ${MAX_CUTTINGS} черенка этого растения.`;
      return get().clones.length < MAX_LINES || findEmpty() ? null : `В питомнике ${MAX_LINES} растений, места больше нет. Удалите ненужное в банке семян.`;
    },

    addCutting: (plant, strainName) => {
      if (get().getNurseryProblem(plant.lineId)) return null;
      const known = get().clones.find((c) => c.id === plant.lineId);
      if (known) {
        change(known.id, { cuttings: known.cuttings + 1 });
        return known;
      }
      const empty = get().clones.length < MAX_LINES ? undefined : findEmpty();
      const rest = get().clones.filter((c) => c !== empty);
      let n = 1;
      const base = strainName.slice(0, MAX_LINE_NAME - 8);
      while (rest.some((c) => c.name === `${base}, куст ${n}`)) n++;
      const line: CloneLine = {
        id: `clone-${getNow().toString(36)}${Math.random().toString(36).slice(2, 6)}`, strainId: plant.strainId, name: `${base}, куст ${n}`,
        nature: plant.nature ?? { crop: 0, speed: 0, hardy: 0, thrift: 0 }, cuttings: 1, at: getNow(),
      };
      set([...rest, line]);
      return line;
    },

    spendCutting: (lineId) => {
      const line = get().clones.find((c) => c.id === lineId);
      if (!line || line.cuttings < 1) return false;
      change(lineId, { cuttings: line.cuttings - 1 });
      return true;
    },

    logHarvest: (plant, quality) => {
      const line = get().clones.find((c) => c.id === plant.lineId);
      if (!line) return;
      const old = line.log;
      const best = old && old.best.quality >= quality ? old.best : { quality, potId: plant.potId, boxId: plant.boxId, at: getNow() };
      change(line.id, { log: { harvests: (old?.harvests ?? 0) + 1, quality: (old?.quality ?? 0) + quality, best } });
    },

    renameLine: (lineId, value) => {
      const name = value.replace(/\s+/g, ' ').trim().slice(0, MAX_LINE_NAME).trim();
      if (name) change(lineId, { name });
    },

    deleteLine: (lineId) => set(get().clones.filter((c) => c.id !== lineId)),
  };
};
