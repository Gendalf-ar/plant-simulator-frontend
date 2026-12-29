import { SEED_STRAINS } from '.';
import { RARE_STRAINS } from './rare';
import { buildOwnStrain } from './breeding';
import type { OwnStrain } from './breeding';
import type { SeedStrain } from './types';

const gameStrains = new Map([...SEED_STRAINS, ...RARE_STRAINS].map((s) => [s.id, s]));
let ownStrains = new Map<string, SeedStrain>();

/** Игровое хранилище сообщает сюда о каждом изменении в сортах игрока */
export const setOwnStrains = (strains: OwnStrain[]) => {
  ownStrains = new Map();
  // По одному и от старших к младшим: потомку нужен уже собранный родитель
  for (const strain of [...strains].sort((a, b) => a.createdAt - b.createdAt)) ownStrains.set(strain.id, buildOwnStrain(strain));
};

/** Сорт из магазина, лавки редкостей или выведенный игроком */
export const findStrain = (id?: string | null): SeedStrain | undefined => gameStrains.get(id ?? '') ?? ownStrains.get(id ?? '');

/** Сорт есть у всех игроков, а не только у того, кто его вывел */
export const isGameStrain = (id: string): boolean => gameStrains.has(id);

export const getAllStrains = (): SeedStrain[] => [...gameStrains.values(), ...ownStrains.values()];
