import type { FriendGarden } from './friendsApi';
import { request } from './http';

/** Игрок в списке владельца */
export interface PlayerRow {
  key: string;
  name: string;
  level: number;
  harvests: number;
  plants: number;
  /** Скольким растениям плохо */
  sick: number;
  savedAt: number;
}

export const loadPlayers = async (): Promise<{ players: PlayerRow[]; now: number }> => (await request('GET', '/admin/gardens')).body;
export const loadPlayerGarden = async (key: string): Promise<FriendGarden> => (await request('GET', `/admin/gardens/${key}`)).body;
