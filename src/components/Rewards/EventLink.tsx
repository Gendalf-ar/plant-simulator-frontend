import { Link } from 'react-router-dom';
import { findDecor } from '../../data/decor';
import { getDaysLeft, getWeekEvent, TASKS_FOR_PRIZE } from '../../data/events';
import { countAllRewards, countDoneTasks } from '../../store/events';
import { useGameStore } from '../../store/gameStore';
import { formatDaysLeft } from '../../utils/formatDaysLeft';
import { DecorPicture } from '../Decor/DecorPicture';

/** Вход в событие недели */
export const EventLink = ({ className = '' }: { className?: string }) => {
  const event = useGameStore((s) => s.event);
  const ready = useGameStore(countAllRewards);
  if (event.week === 0) return null;
  const { name, prize } = getWeekEvent(event.week);
  const item = findDecor(prize);
  const isPrizeTaken = event.claimed.includes('prize');
  return (
    <Link to="/event" className={`${className} ${ready > 0 ? 'reward-ready' : ''} flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200`}>
      <span className="tile w-12 h-12 overflow-hidden">{item && <DecorPicture item={item} className="w-11 h-11" />}</span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">{name}</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">
          {ready > 0 ? `Наград ждёт: ${ready}`
            : isPrizeTaken ? 'Главный приз ваш, новое событие в понедельник'
            : `Выполнено ${Math.min(countDoneTasks(event), TASKS_FOR_PRIZE)} из ${TASKS_FOR_PRIZE}, ${formatDaysLeft(getDaysLeft())}`}
        </span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
