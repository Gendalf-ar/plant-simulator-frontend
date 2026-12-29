import type { OwnStrain } from '../config/seeds/breeding';
import { request } from './http';

/** Почему игрок пока не может торговать */
export type MarketProblem = 'level' | 'days' | 'harvests' | 'blocked' | 'dev' | 'no_save';
export type MarketResult = 'ok' | 'closed' | 'bad_request' | 'limit' | 'no_item' | 'in_use' | 'won' | 'recent' | 'gone' | 'level' | 'no_money'
  | 'few_seeds' | 'not_yours' | 'hidden' | 'seeds_closed' | 'bad_strain' | 'bad_name' | 'bank_full';

export interface MarketLot {
  id: number;
  itemId: string;
  price: number;
  level: number;
  /** Есть у пакета семян: сорт, который вывел другой игрок */
  strain?: OwnStrain;
}

export interface OwnLot {
  id: number;
  itemId: string;
  price: number;
  fee: number;
  /** Название сорта, если это семена */
  name?: string;
  /** Лот уже видят остальные */
  isShown: boolean;
  expiresAt: number;
}

export interface MarketDeal {
  id: number;
  itemId: string;
  name?: string;
  at: number;
  kind: 'sold' | 'bought' | 'returned';
  coins: number;
}

export interface OpenMarket {
  isOpen: true;
  /** Барахолку пока видят только проверяющие */
  isTest: boolean;
  problem: MarketProblem | null;
  rules: {
    minPercent: number; maxPercent: number; feePercent: number; maxLots: number; buysPerDay: number;
    lotDays: number; resaleDays: number; level: number; days: number; harvests: number;
    /** Семян в пакете */
    pack: number; seedMinPercent: number; seedMaxPercent: number;
  };
  /** Можно ли торговать семенами своих сортов */
  canTradeSeeds: boolean;
  buysLeft: number;
  lots: MarketLot[];
  mine: OwnLot[];
  history: MarketDeal[];
  /** Что можно продать и сколько это стоит в магазине */
  goods: Record<string, number>;
}

export type MarketInfo = { isOpen: false } | OpenMarket;
type MarketAnswer = MarketInfo & { result?: MarketResult };

export interface MarketReport {
  isOpen: boolean;
  isSeedsOpen: boolean;
  /** Сорта, на названия которых пожаловались */
  complaints: { itemId: string; name: string; parents: string[]; count: number }[];
  hidden: { itemId: string; name: string }[];
  lots: number;
  deals: number;
  coins: number;
  burned: number;
  blocked: number;
  pairs: { names: string[]; deals: number }[];
  friends: { id: number; name: string; isTester: boolean }[];
}

export const loadMarket = async (): Promise<MarketInfo> => (await request('GET', '/market')).body;
/** nonce – номер запроса: повтор с тем же номером второй раз вещь не выставит */
export const listItem = async (itemId: string, percent: number, nonce: string): Promise<MarketAnswer> =>
  (await request('PUT', '/market', JSON.stringify({ itemId, percent, nonce }))).body;
export const listSeeds = async (strainId: string, percent: number, nonce: string): Promise<MarketAnswer> =>
  (await request('PUT', '/market', JSON.stringify({ strainId, percent, nonce }))).body;
export const complainLot = async (id: number): Promise<MarketAnswer> => (await request('PUT', '/market', JSON.stringify({ complain: id }))).body;
export const buyLot = async (id: number): Promise<MarketAnswer> => (await request('PUT', `/market/${id}`, '{}')).body;
export const cancelLot = async (id: number): Promise<MarketAnswer> => (await request('DELETE', `/market/${id}`)).body;

export const loadMarketReport = async (): Promise<MarketReport> => (await request('GET', '/admin/market')).body;
export const setMarketOpen = async (open: boolean): Promise<MarketReport> => (await request('PUT', '/admin/market', JSON.stringify({ open }))).body;
export const setSeedsOpen = async (seeds: boolean): Promise<MarketReport> => (await request('PUT', '/admin/market', JSON.stringify({ seeds }))).body;
export const judgeStrain = async (strainId: string, hidden: boolean): Promise<MarketReport> =>
  (await request('PUT', '/admin/market', JSON.stringify({ strainId, hidden }))).body;
export const setMarketTester = async (friendId: number, tester: boolean): Promise<MarketReport> =>
  (await request('PUT', '/admin/market', JSON.stringify({ friendId, tester }))).body;
