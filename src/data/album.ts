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

/** Монеты за первые три сорта и за весь набор */
const SET_COINS: Record<PlantVariety, { start: number; all: number }> = {
  [PlantVariety.TOMATO]: { start: 300, all: 2000 },
  [PlantVariety.PEPPER]: { start: 400, all: 3000 },
  [PlantVariety.CUCUMBER]: { start: 300, all: 2500 },
  [PlantVariety.CACTUS]: { start: 600, all: 4000 },
  [PlantVariety.STRAWBERRY]: { start: 500, all: 3000 },
  [PlantVariety.BASIL]: { start: 300, all: 2000 },
  [PlantVariety.MINT]: { start: 400, all: 2000 },
  [PlantVariety.SUNFLOWER]: { start: 600, all: 4000 },
  [PlantVariety.WEED]: { start: 1200, all: 15000 },
};

export const getStrainsOf = (variety: PlantVariety) =>
  SEED_STRAINS.filter((s) => s.category === variety).sort((a, b) => a.requiredLevel - b.requiredLevel || a.price - b.price);

export const ALBUM_REWARDS: AlbumReward[] = Object.values(PlantVariety).flatMap((variety) => {
  const target = getStrainsOf(variety).length;
  const { start, all } = SET_COINS[variety];
  const reward = (id: string, title: string, coins: number, count: number, minQuality = 0): AlbumReward =>
    ({ id: `${variety}:${id}`, variety, title, target: count, minQuality, coins, exp: Math.round(coins / 20) });
  return [
    reward('start', 'Вырастить три сорта', start, 3),
    // Сортов канны много, поэтому на пути к полному набору есть остановки
    ...(target > 20 ? [reward('ten', 'Вырастить десять сортов', all * 0.2, 10), reward('twenty', 'Вырастить двадцать сортов', all * 0.4, 20)] : []),
    reward('all', 'Вырастить все сорта', all, target),
    reward('gold', `Все сорта с качеством от ${GOLD_QUALITY}%`, all * 2, target, GOLD_QUALITY),
  ];
});

export const getRewardProgress = (album: Album, { variety, minQuality, target }: AlbumReward): number =>
  Math.min(target, getStrainsOf(variety).filter((s) => album[s.id] && album[s.id].bestQuality >= minQuality).length);

export const getReadyRewards = (album: Album, claimed: string[]): AlbumReward[] =>
  ALBUM_REWARDS.filter((r) => !claimed.includes(r.id) && getRewardProgress(album, r) >= r.target);

/** Канна, которую игрок вырастил до появления альбома, видна по мастерской */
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
