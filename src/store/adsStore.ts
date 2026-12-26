import { create } from 'zustand';
import { loadAds } from '../api/adsApi';
import type { Ad } from '../api/adsApi';
import { getInitData } from '../api/http';

interface AdsState {
  ads: Ad[];
  /** Показывать ли вход в управление рекламой. Права всё равно проверяет сервер */
  isOwner: boolean;
  refresh: () => Promise<void>;
}

export const useAdsStore = create<AdsState>()((set) => ({
  ads: [],
  isOwner: false,
  refresh: async () => {
    if (!getInitData()) return;
    try {
      set(await loadAds());
    } catch {
      // Без связи игра обходится без рекламы
    }
  },
}));
