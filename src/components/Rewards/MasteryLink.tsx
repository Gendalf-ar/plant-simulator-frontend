import { Link } from 'react-router-dom';
import { MASTERY, MASTERY_LEVEL, MAX_RANK } from '../../data/mastery';
import { useGameStore } from '../../store/gameStore';
import { Icon } from '../UI';

export const MasteryLink = () => {
  const mastery = useGameStore((s) => s.mastery);
  const level = useGameStore((s) => s.profile.level);
  const ranks = Object.values(mastery).reduce((sum, rank) => sum + rank, 0);
  return (
    <Link to="/mastery" className="mb-4 flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200">
      <span className="tile w-12 h-12"><Icon name="status.quality" size="lg" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Мастерство</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">
          {level < MASTERY_LEVEL ? `Откроется на ${MASTERY_LEVEL} уровне` : ranks ? `Ступеней: ${ranks} из ${MASTERY.length * MAX_RANK}` : 'Постоянные прибавки за монеты'}
        </span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
