// src/types/game.ts

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type AchievementCategory = 
  | 'planting' 
  | 'harvest' 
  | 'coins' 
  | 'strain' 
  | 'treatment' 
  | 'equipment' 
  | 'level';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  condition: number;
  current: number;
  completed: boolean;
  reward: { coins: number; exp: number };
  secret?: boolean;
  icon?: string;
}

export interface GameEvent {
  id: string;
  name: string;
  description: string;
  type: 'double_harvest' | 'discount_seeds' | 'faster_growth' | 'double_quests';
  startTime: number;
  endTime: number;
  active: boolean;
  bonus?: number;
}