import { SEED_STRAINS } from '../config/seeds';
import { PlantVariety } from '../types/plant';

export interface AlbumEntry {
  harvests: number;
  /** 0 – урожай был раньше, чем появился альбом, и его качество неизвестно */
  bestQuality: number;
}
export type Album = Record<string, AlbumEntry>;

export const GOLD_QUALITY = 90;

interface AlbumReward {
  id: string;
  variety: PlantVariety;
  title: string;
  target: number;
  /** Засчитываются только урожаи такого качества и выше */
  minQuality: number;
  coins: number;
  exp: number;
}

const SET_COINS: Record<PlantVariety, number> = {
  [PlantVariety.TOMATO]: 1500,
  [PlantVariety.PEPPER]: 2000,
  [PlantVariety.CUCUMBER]: 1500,
  [PlantVariety.CACTUS]: 3000,
  [PlantVariety.WEED]: 6000,
};

export const getStrainsOf = (variety: PlantVariety) =>
  SEED_STRAINS.filter((s) => s.category === variety).sort((a, b) => a.requiredLevel - b.requiredLevel || a.price - b.price);

export const ALBUM_REWARDS: AlbumReward[] = Object.values(PlantVariety).flatMap((variety) => {
  const target = getStrainsOf(variety).length;
  const reward = (id: string, title: string, share: number, count: number, minQuality = 0): AlbumReward => {
    const coins = SET_COINS[variety] * share;
    return { id: `${variety}:${id}`, variety, title, target: count, minQuality, coins, exp: Math.round(coins / 20) };
  };
  return [
    reward('start', 'Вырастить три сорта', 0.2, 3),
    reward('all', 'Вырастить все сорта', 1, target),
    reward('gold', `Все сорта с качеством от ${GOLD_QUALITY}%`, 2, target, GOLD_QUALITY),
  ];
});

export const getRewardProgress = (album: Album, { variety, minQuality, target }: AlbumReward): number =>
  Math.min(target, getStrainsOf(variety).filter((s) => album[s.id] && album[s.id].bestQuality >= minQuality).length);

export const getReadyRewards = (album: Album, claimed: string[]): AlbumReward[] =>
  ALBUM_REWARDS.filter((r) => !claimed.includes(r.id) && getRewardProgress(album, r) >= r.target);

/** Конопля, которую игрок вырастил до появления альбома, видна по мастерской */
export const createAlbumFromWorkshop = (batches: { strainId: string; kind?: string; quality: number }[], others: { strainId: string }[]): Album => {
  const album: Album = {};
  for (const { strainId } of others) album[strainId] = { harvests: 1, bestQuality: 0 };
  for (const { strainId, kind, quality } of batches) {
    // У сифта и хэша своё качество, оно не говорит, каким был урожай
    const grown = !kind || kind === 'flower' || kind === 'frozen' ? quality : 0;
    album[strainId] = { harvests: 1, bestQuality: Math.max(album[strainId]?.bestQuality ?? 0, grown) };
  }
  return album;
};
