import { Link } from 'react-router-dom';
import { useNow } from '../../hooks/useNow';
import { useReadyRewards } from '../../hooks/useReadyRewards';
import { usePlantStore } from '../../store/plantStore';
import { useGameStore } from '../../store/gameStore';
import type { PlantState } from '../../types/plant';
import { getTodo } from '../../utils/todo';
import { Icon } from '../UI';

const PILL = 'pointer-events-auto flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-2 min-[360px]:gap-1.5 min-[360px]:px-3.5 text-sm font-bold shadow-card';

interface SceneActionsProps {
  plants: PlantState[];
  /** Есть всё для посадки и свободное место */
  canPlant: boolean;
  onPlant: () => void;
  onDown: () => void;
}

/** Кнопки поверх сада: посадить, поставить опыт и спуститься к делам */
export const SceneActions = ({ plants, canPlant, onPlant, onDown }: SceneActionsProps) => {
  const game = useGameStore();
  const rewards = useReadyRewards();
  const now = useNow();
  const hasKit = game.profile.totalHarvests > 0 && !game.kitsTaken.includes('harvest');
  const parked = usePlantStore((s) => s.parked);
  const count = getTodo(game, plants, rewards, now, parked).length;
  return (
    <div className="flex items-center justify-center gap-1.5 min-[360px]:gap-2">
      {canPlant && (
        <button type="button" className={`${PILL} bg-primary-600 text-white`} onClick={onPlant}>
          <Icon name="plant.seed" size="sm" /> Посадить
        </button>
      )}
      <Link to="/lab" className={`${PILL} bg-white/95 text-surface-800 dark:bg-surface-800/95 dark:text-surface-100`}>
        <Icon name="nav.lab" size="sm" /> Опыт
      </Link>
      <button type="button" className={`${PILL} bg-white/95 text-surface-800 dark:bg-surface-800/95 dark:text-surface-100`} onClick={onDown}>
        {hasKit ? 'Подарок' : count > 0 ? `Дела: ${count}` : 'Подробнее'}
        <span aria-hidden="true">↓</span>
      </button>
    </div>
  );
};
