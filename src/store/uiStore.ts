// src/store/uiStore.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Section = 'light' | 'timer' | 'climate' | 'humidifier' | 'exhaust' | 'automation' | 'cooler' | 'co2' | 'sensors';

interface UIState {
  openSettingsSections: Set<Section>;
  toggleSection: (section: Section) => void;
  setOpenSections: (sections: Set<Section>) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      openSettingsSections: new Set<Section>(),
      toggleSection: (section) => {
        const current = get().openSettingsSections;
        const next = new Set(current);
        if (next.has(section)) {
          next.delete(section);
        } else {
          next.add(section);
        }
        set({ openSettingsSections: next });
      },
      setOpenSections: (sections) => set({ openSettingsSections: sections }),
    }),
    {
      name: 'ui-storage',
      // Сериализация/десериализация Set для localStorage
      partialize: (state) => ({
        openSettingsSections: Array.from(state.openSettingsSections),
      }),
      merge: (persistedState: any, currentState) => {
        const sections = persistedState?.openSettingsSections;
        if (Array.isArray(sections)) {
          return {
            ...currentState,
            openSettingsSections: new Set(sections),
          };
        }
        return currentState;
      },
    }
  )
);