// src/types/game.ts

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface GameConfig {
  season: Season;
  day: number;      // текущий день (счётчик)
}