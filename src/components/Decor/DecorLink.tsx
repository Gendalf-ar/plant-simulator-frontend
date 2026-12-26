import { Link } from 'react-router-dom';
import { DECOR, DECOR_KINDS, findDecor, getDecorBonus } from '../../data/decor';
import { useGameStore } from '../../store/gameStore';
import { DecorPicture } from './DecorPicture';

export const DecorLink = () => {
  const owned = useGameStore((s) => s.decorOwned);
  return (
    <Link to="/decor" className="mb-4 flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200">
      <span className="tile w-12 h-12"><DecorPicture item={findDecor('figure-gnome') ?? DECOR[0]} className="w-10 h-10" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Украсить сад</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{owned.length ? `Собрано: ${owned.length} из ${DECOR.length}, качество урожая +${getDecorBonus(owned)}%` : DECOR_KINDS.map((k) => k.label.toLowerCase()).slice(0, 4).join(', ')}</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
