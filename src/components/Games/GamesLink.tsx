import { Link } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';

/** Вход в мини-игры */
export const GamesLink = ({ className = '' }: { className?: string }) => {
  const tries = useGameStore((s) => s.getGameTries());
  return (
    <Link to="/games" className={`${className} flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200`}>
      <span className="tile w-12 h-12"><img src="/images/seeds/seed-weed.webp" alt="" className="h-9 w-9" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Мини-игры</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{tries > 0 ? `Наград на сегодня: ${tries}` : 'Награды получены, можно играть просто так'}</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
