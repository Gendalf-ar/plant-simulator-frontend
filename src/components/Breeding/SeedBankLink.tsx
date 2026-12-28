import { Link } from 'react-router-dom';
import { BREEDING_LEVEL } from '../../config/seeds/breeding';
import { useGameStore } from '../../store/gameStore';
import { Icon } from '../UI';

export const SeedBankLink = () => {
  const { ownStrains, pollen } = useGameStore();
  const level = useGameStore((s) => s.profile.level);
  const doses = Object.values(pollen).reduce((sum, n) => sum + n, 0);
  const text = level < BREEDING_LEVEL ? `Скрещивание откроется на ${BREEDING_LEVEL} уровне`
    : ownStrains.length || doses ? `Своих сортов: ${ownStrains.length}, порций пыльцы: ${doses}` : 'Скрещивайте растения и выводите свои сорта';
  return (
    <Link to="/seeds" className="mt-3 flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200">
      <span className="tile w-12 h-12"><Icon name="plant.seed" size="lg" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Банк семян</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{text}</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
