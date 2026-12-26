import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HarvestFruit } from '../components/Art/PlantFigure';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { SEED_STRAINS } from '../config/seeds';
import { expressColor } from '../config/seeds/genetics';
import type { FruitColor } from '../config/seeds/genetics';
import type { SeedStrain } from '../config/seeds/types';
import { ALBUM_REWARDS, getReadyRewards, getRewardProgress, getStrainsOf, GOLD_QUALITY } from '../data/album';
import type { AlbumEntry } from '../data/album';
import { useNotification } from '../hooks/useNotification';
import { shopService } from '../services/shopService';
import { useGameStore } from '../store/gameStore';
import { PlantVariety } from '../types/plant';

const COLORS: Record<FruitColor, string> = {
  red: '#e0352b', purple: '#7a3b8f', green: '#4f9a3c', orange: '#f08a24', yellow: '#f0c52e', pink: '#ee6f9c', white: '#f3efe4',
};

const StrainCard = ({ strain, entry, rosinQuality, level }: { strain: SeedStrain; entry?: AlbumEntry; rosinQuality?: number; level: number }) => {
  const isGold = (entry?.bestQuality ?? 0) >= GOLD_QUALITY;
  return (
    <li className={`rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-center text-xs text-surface-600 dark:text-surface-300 ${isGold ? 'ring-2 ring-amber-400' : ''}`}>
      <svg viewBox="-26 -28 52 56" className={`mx-auto h-24 ${entry ? '' : 'brightness-0 dark:invert opacity-20'}`} aria-hidden="true">
        <HarvestFruit variety={strain.category} color={COLORS[expressColor(strain.genes.color)]} />
      </svg>
      <p className="mt-1 text-sm font-bold leading-tight text-surface-800 dark:text-surface-100">{strain.name}</p>
      {entry ? (
        <>
          <p className="mt-1">{entry.bestQuality > 0 ? <>Качество: <b>{entry.bestQuality}%</b>{isGold && <Icon name="status.quality" size="sm" className="ml-1" />}</> : 'Качество не записано'}</p>
          <p>Урожаев: {entry.harvests}</p>
          {rosinQuality !== undefined && <p>Розин: {rosinQuality.toLocaleString('ru-RU')}%</p>}
        </>
      ) : (
        <p className="mt-1">{strain.requiredLevel > level ? `Семена с ${strain.requiredLevel} уровня` : 'Ещё не выращен'}</p>
      )}
    </li>
  );
};

/** Альбом: карточка каждого выращенного сорта и награды за наборы */
export const Album = () => {
  const { album, claimedAlbumRewards, claimAlbumReward, pressNotes } = useGameStore();
  const level = useGameStore((s) => s.profile.level);
  const { success } = useNotification();
  const ready = getReadyRewards(album, claimedAlbumRewards);
  const [variety, setVariety] = useState<PlantVariety>(() => ready[0]?.variety ?? PlantVariety.TOMATO);
  const strains = getStrainsOf(variety);

  const handleClaim = (id: string) => {
    const coins = claimAlbumReward(id);
    if (coins) success(`Получено ${coins} монет`);
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6 space-y-3">
        <div className="flex items-center gap-3">
          <Link to="/rewards" aria-label="Назад к наградам" className="tile w-10 h-10"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title">Альбом сортов</h1>
        </div>
        <p className="text-sm text-surface-700 dark:text-surface-200">
          Собрано {SEED_STRAINS.filter((s) => album[s.id]).length} из {SEED_STRAINS.length}. Сорт попадает в альбом после первого урожая.
        </p>
        <div className="flex flex-wrap gap-2">
          {shopService.getSeedVarieties().map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={variety === key} className={`chip ${variety === key ? 'chip-active' : ''}`} onClick={() => setVariety(key)}>
              {label}{ready.some((r) => r.variety === key) && <span className="ml-1.5 h-2 w-2 rounded-full bg-amber-400" role="img" aria-label="есть награда" />}
            </button>
          ))}
        </div>

        <Card className="text-surface-800 dark:text-surface-100">
          <h2 className="font-semibold">Награды за набор</h2>
          <ul className="mt-2 space-y-3">
            {ALBUM_REWARDS.filter((r) => r.variety === variety).map((reward) => {
              const progress = getRewardProgress(album, reward);
              const isClaimed = claimedAlbumRewards.includes(reward.id);
              return (
                <li key={reward.id} className="flex items-center gap-3 text-sm">
                  <span className="flex-1 min-w-0">
                    <span className="block">{reward.title}</span>
                    <span className="block text-xs text-surface-500 dark:text-surface-400 tabular-nums">{progress} из {reward.target}, награда {reward.coins} монет</span>
                  </span>
                  {isClaimed ? <Icon name="common.success" size="md" />
                    : progress >= reward.target && <Button size="sm" variant="success" onClick={() => handleClaim(reward.id)}>Забрать</Button>}
                </li>
              );
            })}
          </ul>
        </Card>

        <ul className="grid grid-cols-2 gap-3">
          {strains.map((strain) => {
            const rosin = pressNotes.filter((n) => n.strainId === strain.id).map((n) => n.quality);
            return <StrainCard key={strain.id} strain={strain} entry={album[strain.id]} level={level} rosinQuality={rosin.length ? Math.max(...rosin) : undefined} />;
          })}
        </ul>
      </div>
      <TabBar />
    </div>
  );
};
