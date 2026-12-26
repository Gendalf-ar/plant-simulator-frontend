import { SEED_STRAINS } from '.';
import { buildOwnStrain } from './breeding';
import type { OwnStrain } from './breeding';
import type { SeedStrain } from './types';

const shopStrains = new Map(SEED_STRAINS.map((s) => [s.id, s]));
let ownStrains = new Map<string, SeedStrain>();

/** Игровое хранилище сообщает сюда о каждом изменении в сортах игрока */
export const setOwnStrains = (strains: OwnStrain[]) => {
  ownStrains = new Map(strains.map((s) => [s.id, buildOwnStrain(s)]));
};

/** Сорт из магазина или выведенный игроком */
export const findStrain = (id?: string | null): SeedStrain | undefined => shopStrains.get(id ?? '') ?? ownStrains.get(id ?? '');

export const getAllStrains = (): SeedStrain[] => [...SEED_STRAINS, ...ownStrains.values()];
