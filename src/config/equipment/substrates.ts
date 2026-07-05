// src/config/equipment/substrates.ts

import type { Substrate } from '../../types/equipment';

export const substrates: Substrate[] = [
  { id: 'substrate-soil', name: 'Земля', nutritionBonus: 10, waterRetention: 0.6, initialNPK: { n: 60, p: 40, k: 50 }, price: 150, requiredLevel: 1 },
  { id: 'substrate-coconut', name: 'Кокос', nutritionBonus: 5, waterRetention: 0.8, initialNPK: { n: 10, p: 5, k: 10 }, price: 250, requiredLevel: 3 },
  { id: 'substrate-hydro', name: 'Гидропоника', nutritionBonus: 20, waterRetention: 0.3, initialNPK: { n: 0, p: 0, k: 0 }, price: 500, requiredLevel: 7 },
];