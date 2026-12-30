// src/store/uiStore.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Section =
  | 'kits'
  | 'light'
  | 'timer'
  | 'climate'
  | 'humidifier'
  | 'exhaust'
  | 'automation'
  | 'cooler'
  | 'heater'
  | 'co2'
  | 'sensors'
  | 'tank'; // ✅ добавлено

interface UIState {
  openSections: Section[];
  toggleSection: (section: Section) => void;
  openSection: (section: Section) => void;
  isOpen: (section: Section) => boolean;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      openSections: [],
      toggleSection: (section) => {
        const current = get().openSections;
        if (current.includes(section)) {
          set({ openSections: current.filter(s => s !== section) });
        } else {
          set({ openSections: [...current, section] });
        }
      },
      openSection: (section) => {
        if (!get().openSections.includes(section)) set({ openSections: [...get().openSections, section] });
      },
      isOpen: (section) => {
        return get().openSections.includes(section);
      },
    }),
    { name: 'ui-storage' }
  )
);