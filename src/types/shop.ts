// src/types/shop.ts

import type { SeedStrain } from '../config/seeds/types';
import type { Equipment } from './equipment';

export type ShopItemType = 'seed' | 'equipment' | 'treatment' | 'consumable' | 'decoration';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  price: number;
  type: ShopItemType;
  category: string;       // основная категория (например, 'Томаты', 'Горшки')
  subcategory?: string;   // опционально, для уточнения (например, 'LED', 'Автоцвет')
  image?: string;         // путь к картинке (можно потом добавить)
  // Поля для конкретных типов
  strainData?: SeedStrain;      // если это семя
  equipmentData?: Equipment;    // если это оборудование
  // Дополнительные метаданные для отображения
  meta?: Record<string, any>;
}