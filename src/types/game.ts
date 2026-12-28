// src/types/game.ts

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type AchievementCategory =
  | 'planting'
  | 'harvest'
  | 'coins'
  | 'strain'
  | 'treatment'
  | 'equipment'
  | 'level'
  | 'rosin'
  | 'breeding'
  | 'decor'
  | 'kitchen'
  | 'helpers';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  condition: number;
  current: number;
  completed: boolean;
  claimed?: boolean; // 🔥 добавлено – флаг получения награды
  reward: { coins: number; exp: number };
  icon?: string;
  secret?: boolean;
}

export interface GameEvent {
  id: string;
  name: string;
  description: string;
  type: 'bonus' | 'discount' | 'double';
  duration: number; // в часах
  active: boolean;
  multiplier?: number;
  discount?: number;
}