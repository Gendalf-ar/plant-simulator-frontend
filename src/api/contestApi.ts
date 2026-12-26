import type { Micron, RawKind } from '../utils/rosin';
import { request } from './http';

export interface ContestSettings {
  temperature: number;
  seconds: number;
  tons: number;
  micron: Micron;
}
export type ContestTip = 'cold' | 'hot' | 'short' | 'long' | 'weak' | 'strong' | 'fine' | 'coarse';
export interface ContestAttempt extends ContestSettings {
  quality: number;
  tip: ContestTip | null;
}
export interface ContestRow {
  place: number;
  /** null – игрок скрыл имя */
  name: string | null;
  quality: number;
  attempts: number;
  isMe: boolean;
}
export interface ContestPrize {
  giftId: number;
  place: number;
  coins: number;
}
export interface ContestInfo {
  endsAt: number;
  strainId: string;
  kind: RawKind;
  grams: number;
  attemptsLeft: number;
  attempts: ContestAttempt[];
  players: number;
  top: ContestRow[];
  me: ContestRow | null;
  isHidden: boolean;
  placeCoins: number[];
  joinCoins: number;
  prizes: ContestPrize[];
}

export const loadContest = async (): Promise<ContestInfo> => (await request('GET', '/contest')).body;
const update = async (body: unknown): Promise<ContestInfo> => (await request('PUT', '/contest', JSON.stringify(body))).body;
export const sendContestPress = (settings: ContestSettings) => update({ settings });
export const sendNameHidden = (hidden: boolean) => update({ hidden });
