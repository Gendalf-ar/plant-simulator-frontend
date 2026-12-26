import type { SeedStrain } from './types';
import { tomatoSeeds } from './tomato';
import { pepperSeeds } from './pepper';
import { cucumberSeeds } from './cucumber';
import { cactusSeeds } from './cactus';
import { weedSeeds } from './weed';
import { buildStrain } from './build';

export const SEED_STRAINS: SeedStrain[] = [
  ...tomatoSeeds,
  ...pepperSeeds,
  ...cucumberSeeds,
  ...cactusSeeds,
  ...weedSeeds,
].map(buildStrain);

export type { SeedStrain } from './types';