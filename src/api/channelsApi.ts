import { request } from './http';

/** Задание «Подпишитесь на канал» */
export interface ChannelTask {
  /** Имя канала без @ */
  name: string;
  title: string;
  coins: number;
  /** Вместо монет – вторая часть набора новичка */
  hasKit?: boolean;
  /** null, пока сервер не подтвердил подписку */
  giftId: number | null;
}

export const loadChannels = async (): Promise<ChannelTask[]> => (await request('GET', '/channels')).body.channels;
/** Просит сервер проверить подписку */
export const checkChannel = async (name: string): Promise<ChannelTask[]> => (await request('PUT', `/channels/${name}`)).body.channels;
