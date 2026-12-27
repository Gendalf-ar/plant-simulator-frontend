import { create } from 'zustand';
import { getInitData } from '../api/http';
import { buyRarity, loadRarity, sendCode } from '../api/rarityApi';
import type { CodeAnswer, RarityInfo } from '../api/rarityApi';

interface RarityShopState {
  info: RarityInfo | null;
  failed: boolean;
  refresh: () => Promise<void>;
  /** false – сервер не ответил или отказал */
  buy: (itemId: string) => Promise<boolean>;
  /** null – сервер не ответил */
  enterCode: (code: string) => Promise<CodeAnswer | null>;
}

/** Номера покупок, на которые ещё не было ответа */
const nonces = new Map<string, string>();
const createNonce = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Лавка редкостей на сервере. Сами вещи кладёт в сохранение useDeliveries */
export const useRarityStore = create<RarityShopState>()((set) => ({
  info: null,
  failed: false,

  refresh: async () => {
    if (!getInitData()) return;
    try {
      set({ info: await loadRarity(), failed: false });
    } catch {
      set({ failed: true });
    }
  },

  buy: async (itemId) => {
    const nonce = nonces.get(itemId) ?? createNonce();
    nonces.set(itemId, nonce);
    try {
      set({ info: await buyRarity(itemId, nonce) });
      nonces.delete(itemId);
      return true;
    } catch {
      return false;
    }
  },

  enterCode: async (code) => {
    try {
      const { code: answer, ...info } = await sendCode(code);
      set({ info });
      return answer;
    } catch {
      return null;
    }
  },
}));
