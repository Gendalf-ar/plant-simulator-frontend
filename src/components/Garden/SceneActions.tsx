import { useNow } from '../../hooks/useNow';
import { useReadyRewards } from '../../hooks/useReadyRewards';
import { useGameStore } from '../../store/gameStore';
import type { PlantState } from '../../types/plant';
import { getTodo } from '../../utils/todo';
import { Icon } from '../UI';

const PILL = 'pointer-events-auto flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-bold shadow-card';

interface SceneActionsProps {
  plants: PlantState[];
  /** Есть всё для посадки и свободное место */
  canPlant: boolean;
  onPlant: () => void;
  onDown: () => void;
}

/** Кнопки поверх сада: посадить и спуститься к делам */
export const SceneActions = ({ plants, canPlant, onPlant, onDown }: SceneActionsProps) => {
  const game = useGameStore();
  const rewards = useReadyRewards();
  const now = useNow();
  const hasKit = game.profile.totalHarvests > 0 && !game.kitsTaken.includes('harvest');
  const count = getTodo(game, plants, rewards, now).length;
  return (
    <div className="flex items-center justify-center gap-2">
      {canPlant && (
        <button type="button" className={`${PILL} bg-primary-600 text-white`} onClick={onPlant}>
          <Icon name="plant.seed" size="sm" /> Посадить
        </button>
      )}
      <button type="button" className={`${PILL} bg-white/95 text-surface-800 dark:bg-surface-800/95 dark:text-surface-100`} onClick={onDown}>
        {hasKit ? 'Подарок' : count > 0 ? `Дела: ${count}` : 'Подробнее'}
        <span aria-hidden="true">↓</span>
      </button>
    </div>
  );
};
