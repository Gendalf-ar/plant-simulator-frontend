import { PlantVariety } from '../../types/plant';
import type { SeedStrain } from './types';

/** Семя без подписи – настоящий сорт под маской. Растёт как он, но имени и примет игра не называет */
const PREFIX = 'unnamed-';

const NAMES: Partial<Record<PlantVariety, string>> = {
  [PlantVariety.WEED]: 'Канна без названия',
  [PlantVariety.TOMATO]: 'Томат без названия',
  [PlantVariety.PEPPER]: 'Перец без названия',
  [PlantVariety.CUCUMBER]: 'Огурец без названия',
  [PlantVariety.CACTUS]: 'Кактус без названия',
  [PlantVariety.STRAWBERRY]: 'Клубника без названия',
};

/** У трав сорта на вид почти одинаковые, а подсолнух растёт не везде */
export const canBeUnnamed = (strain: SeedStrain): boolean => strain.category in NAMES;

export const isUnnamed = (id?: string | null): boolean => !!id?.startsWith(PREFIX);
export const toUnnamed = (id: string): string => PREFIX + id;
export const toNamed = (id: string): string => (isUnnamed(id) ? id.slice(PREFIX.length) : id);

export const maskStrain = (strain: SeedStrain): SeedStrain | undefined =>
  (canBeUnnamed(strain) ? { ...strain, id: toUnnamed(strain.id), name: NAMES[strain.category]!, description: 'Подпись стёрлась. Какой это сорт, покажет само растение.' } : undefined);
