import { SEED_STRAINS } from '.';
import { RARE_STRAINS } from './rare';
import { buildOwnStrain } from './breeding';
import type { OwnStrain } from './breeding';
import type { SeedStrain } from './types';
import { isUnnamed, maskStrain, toNamed } from './unnamed';

const gameStrains = new Map([...SEED_STRAINS, ...RARE_STRAINS].map((s) => [s.id, s]));
const masked = new Map<string, SeedStrain | undefined>();
let ownStrains = new Map<string, SeedStrain>();

/** Игровое хранилище сообщает сюда о каждом изменении в сортах игрока */
export const setOwnStrains = (strains: OwnStrain[]) => {
  ownStrains = new Map();
  // По одному и от старших к младшим: потомку нужен уже собранный родитель
  for (const strain of [...strains].sort((a, b) => a.createdAt - b.createdAt)) ownStrains.set(strain.id, buildOwnStrain(strain));
};

/** Семя без подписи: тот же объект при каждом запросе */
const findMasked = (id: string): SeedStrain | undefined => {
  if (!masked.has(id)) {
    const strain = gameStrains.get(toNamed(id));
    masked.set(id, strain && maskStrain(strain));
  }
  return masked.get(id);
};

/** Сорт из магазина, лавки редкостей, выведенный игроком или семя без подписи */
export const findStrain = (id?: string | null): SeedStrain | undefined => (isUnnamed(id) ? findMasked(id!) : gameStrains.get(id ?? '') ?? ownStrains.get(id ?? ''));

/** Сорт есть у всех игроков, а не только у того, кто его вывел */
export const isGameStrain = (id: string): boolean => gameStrains.has(id);

export const getAllStrains = (): SeedStrain[] => [...gameStrains.values(), ...ownStrains.values()];
