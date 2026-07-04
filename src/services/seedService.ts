import { PlantVariety } from '../types/plant';
import { SEED_STRAINS, type SeedStrain } from '../config/seeds';

export const seedService = {
  getAll: (): SeedStrain[] => SEED_STRAINS,

  findById: (id: string): SeedStrain | undefined =>
    SEED_STRAINS.find(s => s.id === id),

  getByCategory: (category: PlantVariety): SeedStrain[] =>
    SEED_STRAINS.filter(s => s.category === category),

  getPrice: (id: string): number => {
    const seed = seedService.findById(id);
    return seed?.price || 0;
  },

  exists: (id: string): boolean =>
    SEED_STRAINS.some(s => s.id === id),

  getCategories: (): PlantVariety[] => {
    const categories = new Set(SEED_STRAINS.map(s => s.category));
    return Array.from(categories);
  },
};