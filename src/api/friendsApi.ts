import type { TroubleId } from '../data/knowledge';
import type { DecorSetup } from '../data/decor';
import type { Season } from '../types/game';
import type { PlantStage, PlantVariety } from '../types/plant';
import { request } from './http';

export interface Friend {
  id: number;
  name: string;
  /** null – друг ещё не заходил в игру */
  level: number | null;
  harvests: number;
  plants: number;
  /** Скольким растениям плохо */
  sick?: number;
  /** Когда сад друга можно полить снова. null – уже можно */
  nextHelpAt: number | null;
}

/** Полив в гостях: свой или чужой */
export interface Help {
  /** Время помощи. Растёт с каждой записью */
  id: number;
  /** guest – игрок полил друга, host – друг полил игрока */
  role: 'guest' | 'host';
  coins: number;
  friendName: string;
}

export interface GuestPlant {
  strainId: string;
  /** Название сорта, который вывел сам друг */
  ownName: string | null;
  variety: PlantVariety;
  stage: PlantStage;
  progress: number;
  health: number;
  waterLevel: number;
  diseases: string[];
  /** Что беспокоит растение и о чём хозяину уже подсказали. Нет, если сервер ещё старый */
  troubles?: TroubleId[];
  advised?: TroubleId[];
  potId?: string;
  substrateId?: string;
}

export interface FriendGarden {
  name: string;
  level: number;
  plants: GuestPlant[];
  /** Видимое оборудование: место в саду и предмет */
  equipment: Record<string, string>;
  /** Что показывают датчики. Нет, если сервер ещё старый */
  climate?: { temperature?: number; humidity?: number; co2?: number };
  /** Второй сад друга, если есть */
  second?: Pick<FriendGarden, 'plants' | 'equipment' | 'climate'>;
  decor: DecorSetup;
  /** Рамка портрета */
  frame?: string | null;
  season: Season;
  day: number;
}

export type HelpResult =
  | 'helped'
  | 'wait' // этот сад игрок сегодня уже поливал
  | 'limit' // игрок полил сегодня всех, кого мог
  | 'full' // сад сегодня уже полили другие
  | 'empty'; // в саду ничего не растёт


/** Друг осмотрел растение игрока и назвал причину */
export interface Tip {
  /** Время подсказки. Растёт с каждой записью */
  id: number;
  plantId: string;
  trouble: TroubleId;
  friendName: string;
}

export type TipResult =
  | 'sent'
  | 'already' // об этом хозяину уже сказали
  | 'limit' // на сегодня подсказки кончились
  | 'gone'; // растению уже помогли или его убрали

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
  helps: Help[];
  /** Скольких друзей ещё можно полить сегодня */
  helpsLeft: number;
  /** Подсказки друзей этому игроку */
  tips?: Tip[];
  /** Сколько подсказок ещё можно оставить друзьям сегодня */
  tipsLeft?: number;
}

export const loadFriends = async (): Promise<FriendsInfo> => (await request('GET', '/friends')).body;
export const loadGarden = async (id: number): Promise<FriendGarden> => (await request('GET', `/friends/${id}/garden`)).body;
export const helpFriend = async (id: number): Promise<FriendsInfo & { result: HelpResult }> => (await request('PUT', `/friends/${id}/help`)).body;
/** plant – номер растения на показе, начиная с нуля */
export const sendTip = async (id: number, plant: number, trouble: TroubleId): Promise<FriendsInfo & { result: TipResult }> =>
  (await request('PUT', `/friends/${id}/tip`, JSON.stringify({ plant, trouble }))).body;
export const removeFriend = async (id: number): Promise<FriendsInfo> => (await request('DELETE', `/friends/${id}`)).body;
