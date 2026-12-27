import { create } from 'zustand';
import { getInitData } from '../api/http';
import { buyLot, cancelLot, listItem, loadMarket } from '../api/marketApi';
import type { MarketInfo, MarketResult } from '../api/marketApi';
import { syncNow } from '../services/cloudSave';
import { createNonce } from '../utils/nonce';

/** offline – сад не удалось сверить с сервером, поэтому сделка даже не началась или её итог пока неизвестен */
export type TradeResult = MarketResult | 'offline';

interface MarketState {
  info: MarketInfo | null;
  failed: boolean;
  busy: boolean;
  refresh: () => Promise<void>;
  list: (itemId: string, percent: number) => Promise<TradeResult>;
  buy: (lotId: number) => Promise<TradeResult>;
  cancel: (lotId: number) => Promise<TradeResult>;
}

/** Номера запросов, на которые ещё не было ответа */
const nonces = new Map<string, string>();

export const useMarketStore = create<MarketState>()((set, get) => {
  /**
   * Сделку считает сервер, поэтому до неё он должен узнать последние монеты и вещи,
   * а после неё сад сразу забирает её из журнала
   */
  const trade = async (send: () => Promise<MarketInfo & { result?: MarketResult }>): Promise<TradeResult> => {
    if (get().busy) return 'offline';
    set({ busy: true });
    try {
      if (!(await syncNow())) return 'offline';
      const { result = 'closed', ...info } = await send();
      set({ info: info as MarketInfo, failed: false });
      if (result === 'ok') await syncNow();
      return result;
    } catch {
      return 'offline';
    } finally {
      set({ busy: false });
    }
  };

  return {
    info: null,
    failed: false,
    busy: false,

    refresh: async () => {
      if (!getInitData()) return;
      try {
        set({ info: await loadMarket(), failed: false });
      } catch {
        set({ failed: true });
      }
    },

    list: async (itemId, percent) => {
      const key = `${itemId}:${percent}`;
      const nonce = nonces.get(key) ?? createNonce();
      nonces.set(key, nonce);
      const result = await trade(() => listItem(itemId, percent, nonce));
      if (result !== 'offline') nonces.delete(key);
      return result;
    },
    buy: (lotId) => trade(() => buyLot(lotId)),
    cancel: (lotId) => trade(() => cancelLot(lotId)),
  };
});
