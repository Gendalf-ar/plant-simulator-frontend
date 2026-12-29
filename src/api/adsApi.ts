import { API_URL, request } from './http';

export interface Ad {
  id: number;
  title: string;
  text: string;
  button: string;
  url: string;
  position: 'top' | 'bottom';
  /** Кто рекламирует и номер регистрации, если он нужен */
  legal: string;
  /** 0 – картинки нет */
  imageVersion: number;
}

/** Как часто игроки видят рекламу. Одинаково для всех объявлений */
export interface AdSchedule {
  /** Пауза между любыми двумя показами */
  pauseMinutes: number;
  /** Сколько раз в день игрок видит одно объявление */
  dailyLimit: number;
}

/** Объявление на странице владельца */
export interface ManagedAd extends Ad {
  active: boolean;
  /** Последний день показа ГГГГ-ММ-ДД или null */
  until: string | null;
  shows: number;
  clicks: number;
  weekShows: number;
  weekClicks: number;
}

export interface AdInput extends Pick<ManagedAd, 'title' | 'text' | 'button' | 'url' | 'position' | 'legal' | 'active' | 'until'> {
  /** data-адрес новой картинки, null – убрать, без поля – оставить прежнюю */
  image?: string | null;
}

export const getAdImage = (ad: Pick<Ad, 'id' | 'imageVersion'>) => (ad.imageVersion ? `${API_URL}/ads/${ad.id}/image?v=${ad.imageVersion}` : null);

export const loadAds = async (): Promise<{ ads: Ad[]; schedule?: AdSchedule; isOwner: boolean }> => (await request('GET', '/ads')).body;
export const countAd = (id: number, event: 'show' | 'click') => request('PUT', `/ads/${id}`, JSON.stringify({ event }));

/** schedule не пришлёт только сервер старой версии */
export const loadManagedAds = async (): Promise<{ ads: ManagedAd[]; schedule?: AdSchedule }> => (await request('GET', '/admin/ads')).body;
export const saveSchedule = async (schedule: AdSchedule): Promise<AdSchedule> =>
  (await request('PUT', '/admin/ads/schedule', JSON.stringify(schedule))).body.schedule;
/** Без номера создаёт новое объявление */
export const saveAd = async (id: number | null, input: AdInput): Promise<ManagedAd[]> =>
  (await request('PUT', id === null ? '/admin/ads' : `/admin/ads/${id}`, JSON.stringify(input))).body.ads;
export const removeAd = async (id: number): Promise<ManagedAd[]> => (await request('DELETE', `/admin/ads/${id}`)).body.ads;
