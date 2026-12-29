import { request } from './http';

/** Мешок монет в главном призе вместо вещи */
export const BAG = 'coins';

export interface WheelSector {
  id: string;
  /** В процентах */
  chance: number;
  coins?: number;
  tokens?: number;
  supplies?: true;
  main?: true;
}

export interface WheelInfo {
  /** false – сада на сервере ещё нет, включён пробный сад или сервер не поверил прогрессу */
  isOpen: boolean;
  canSpin: boolean;
  nextAt: number;
  /** Сколько вращений подряд прошло без главного приза */
  misses: number;
  /** На каком вращении он выпадет точно */
  guarantee: number;
  sectors: WheelSector[];
  /** Последнее вращение */
  last: {
    isToday: boolean;
    sector: string;
    coins?: number;
    tokens?: number;
    item?: { id: string; type: string; count: number };
    options?: string[];
    /** Сколько монет в мешке */
    bag?: number;
    chosen?: string;
  } | null;
}

export type WheelResult = 'ok' | 'closed' | 'wait' | 'choose' | 'bad_request';
type WheelAnswer = WheelInfo & { result: WheelResult };

export const loadWheel = async (): Promise<WheelInfo> => (await request('GET', '/wheel')).body;
export const spinWheel = async (): Promise<WheelAnswer> => (await request('PUT', '/wheel', '{}')).body;
export const choosePrize = async (id: string): Promise<WheelAnswer> => (await request('PUT', '/wheel', JSON.stringify({ choose: id }))).body;
