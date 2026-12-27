import type { SeedStrain } from './types';
import { tomatoSeeds } from './tomato';
import { pepperSeeds } from './pepper';
import { cucumberSeeds } from './cucumber';
import { cactusSeeds } from './cactus';
import { strawberrySeeds } from './strawberry';
import { basilSeeds } from './basil';
import { mintSeeds } from './mint';
import { sunflowerSeeds } from './sunflower';
import { weedSeeds } from './weed';
import { buildStrain } from './build';

export const SEED_STRAINS: SeedStrain[] = [
  ...tomatoSeeds,
  ...pepperSeeds,
  ...cucumberSeeds,
  ...cactusSeeds,
  ...strawberrySeeds,
  ...basilSeeds,
  ...mintSeeds,
  ...sunflowerSeeds,
  ...weedSeeds,
].map(buildStrain);

export type { SeedStrain } from './types';