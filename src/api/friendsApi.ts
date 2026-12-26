import { request } from './http';

export interface Friend {
  id: number;
  name: string;
  /** null – друг ещё не заходил в игру */
  level: number | null;
  harvests: number;
}

export interface Gift {
  id: number;
  /** welcome – новичку за приход, invite – пригласившему за первый урожай друга */
  kind: 'welcome' | 'invite';
  coins: number;
  friendName: string;
}

export interface FriendsInfo {
  /** null, пока бот не на связи */
  inviteUrl: string | null;
  friends: Friend[];
  gifts: Gift[];
}

export const loadFriends = async (): Promise<FriendsInfo> => (await request('GET', '/friends')).body;
export const removeFriend = async (id: number): Promise<FriendsInfo> => (await request('DELETE', `/friends/${id}`)).body;
