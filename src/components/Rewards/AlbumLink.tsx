import { Link } from 'react-router-dom';
import { SEED_STRAINS } from '../../config/seeds';
import { getReadyRewards } from '../../data/album';
import { useGameStore } from '../../store/gameStore';
import { Icon } from '../UI';

export const AlbumLink = () => {
  const { album, claimedAlbumRewards } = useGameStore();
  const ready = getReadyRewards(album, claimedAlbumRewards).length;
  return (
    <Link to="/album" className={`${ready > 0 ? 'reward-ready' : ''} mb-4 flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200`}>
      <span className="tile w-12 h-12"><Icon name="status.album" size="lg" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Альбом сортов</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">
          {ready > 0 ? `Наград ждёт: ${ready}` : `Собрано ${SEED_STRAINS.filter((s) => album[s.id]).length} из ${SEED_STRAINS.length}`}
        </span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
