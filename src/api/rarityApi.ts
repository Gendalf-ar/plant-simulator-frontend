import { request } from './http';

export type RarityKind = 'seeds' | 'equipment' | 'decor' | 'frame';
/** Код с таким подарком открывает бета-режим */
export const BETA_CODE = 'beta';
export type TokenSource = 'event' | 'contest' | 'help' | 'orders' | 'recognized';

export interface RarityOffer {
  id: string;
  kind: RarityKind;
  price: number;
  count: number;
  /** Такая вещь бывает у игрока только одна, и она уже есть */
  isOwned: boolean;
}

/** Вещь, которую сервер отдал игроку: покупка или подарок по коду */
export interface Delivery {
  id: number;
  itemId: string;
  kind: RarityKind | null;
  count: number;
}

export interface RarityInfo {
  tokens: number;
  /** Когда вещи в лавке сменятся */
  endsAt: number;
  stock: RarityOffer[];
  /** Сколько жетонов получено за эту неделю */
  week: { source: TokenSource; earned: number; max: number }[];
  deliveries: Delivery[];
}

export interface CodeAnswer {
  /** owned – такая вещь уже есть, wait – слишком много ошибок подряд */
  result: 'ok' | 'unknown' | 'used' | 'owned' | 'wait';
  tokens?: number;
  itemId?: string;
}

export interface GiftCode {
  id: number;
  code: string;
  /** null – дарят жетоны */
  itemId: string | null;
  tokens: number;
  uses: number;
  used: number;
  note: string;
  createdAt: number;
}
export interface GiftCodes {
  items: { id: string; kind: RarityKind | typeof BETA_CODE }[];
  codes: GiftCode[];
}
export type GiftCodeInput = Pick<GiftCode, 'itemId' | 'tokens' | 'uses' | 'note'>;

export const loadRarity = async (): Promise<RarityInfo> => (await request('GET', '/rarity')).body;
/** nonce – номер покупки: повтор с тем же номером второй раз не спишет жетоны */
export const buyRarity = async (itemId: string, nonce: string): Promise<RarityInfo> =>
  (await request('PUT', '/rarity', JSON.stringify({ itemId, nonce }))).body;
export const sendCode = async (code: string): Promise<RarityInfo & { code: CodeAnswer }> =>
  (await request('PUT', '/rarity', JSON.stringify({ code }))).body;

export const loadCodes = async (): Promise<GiftCodes> => (await request('GET', '/admin/codes')).body;
export const createCode = async (input: GiftCodeInput): Promise<GiftCodes> => (await request('PUT', '/admin/codes', JSON.stringify(input))).body;
export const removeCode = async (id: number): Promise<GiftCodes> => (await request('DELETE', `/admin/codes/${id}`)).body;
