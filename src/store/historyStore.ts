// src/store/historyStore.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface HistoryRecord {
  timestamp: number;
  /** В каком саду измерено. Старые записи – из первого */
  garden?: number;
  temperature: number;
  humidity: number;
  co2: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  externalTemperature: number;
  photoperiod: number;
  substrateMoisture: number;
  exhaustSpeed: number;
}

interface HistoryStore {
  records: HistoryRecord[];
  addRecord: (record: HistoryRecord) => void;
  clear: () => void;
}

const MAX_RECORDS = 200;

export const useHistoryStore = create<HistoryStore>()(
  persist(
    (set) => ({
      records: [],
      addRecord: (record) => {
        set((state) => {
          const newRecords = [...state.records, record];
          if (newRecords.length > MAX_RECORDS) {
            return { records: newRecords.slice(-MAX_RECORDS) };
          }
          return { records: newRecords };
        });
      },
      clear: () => set({ records: [] }),
    }),
    {
      name: 'history-storage',
    }
  )
);