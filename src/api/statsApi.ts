import { request } from './http';

export interface StatsReport {
  total: number;
  week: number;
  month: number;
  cheaters: number;
  days: { day: string; players: number; newcomers: number; harvests: number; earned: number; spent: number }[];
  /** Сколько новичков вернулось и сколько их было */
  nextDay: { back: number; of: number };
  inWeek: { back: number; of: number };
  /** gone – не заходили неделю */
  levels: { from: number; to: number | null; players: number; gone: number }[];
  medianCoins: number;
  strains: { id: string; count: number }[];
  items: { id: string; players: number }[];
}

export const loadStats = async (): Promise<StatsReport> => (await request('GET', '/admin/stats')).body;
