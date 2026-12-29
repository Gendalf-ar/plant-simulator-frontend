import { create } from 'zustand';
import { loadAds } from '../api/adsApi';
import type { Ad, AdSchedule } from '../api/adsApi';
import { getInitData } from '../api/http';
import { DEFAULT_SCHEDULE } from '../utils/adSchedule';

interface AdsState {
  ads: Ad[];
  /** Частота показа, которую выбрал владелец */
  schedule: AdSchedule;
  /** Показывать ли вход в управление рекламой. Права всё равно проверяет сервер */
  isOwner: boolean;
  refresh: () => Promise<void>;
}

export const useAdsStore = create<AdsState>()((set) => ({
  ads: [],
  schedule: DEFAULT_SCHEDULE,
  isOwner: false,
  refresh: async () => {
    if (!getInitData()) return;
    try {
      const { ads, isOwner, schedule = DEFAULT_SCHEDULE } = await loadAds();
      set({ ads, isOwner, schedule });
    } catch {
      // Без связи игра обходится без рекламы
    }
  },
}));
