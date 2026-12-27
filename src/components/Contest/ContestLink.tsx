import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useContestStore, useNewPrizes } from '../../store/contestStore';
import { Icon } from '../UI';

/** Вход в турнир недели. Без связи с сервером не показывается */
export const ContestLink = () => {
  const { info, refresh } = useContestStore();
  const prizes = useNewPrizes();
  useEffect(() => void refresh(), [refresh]);
  if (!info) return null;

  const text = prizes.length > 0 ? 'Вас ждёт приз за прошлую неделю'
    : info.me ? `Вы на ${info.me.place} месте, попыток осталось: ${info.attemptsLeft}`
      : 'Лучший отжим недели приносит монеты';
  return (
    <Link to="/contest" className={`${prizes.length > 0 ? 'reward-ready' : ''} mb-4 flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200`}>
      <span className="tile w-12 h-12"><Icon name="status.cup" size="lg" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Турнир недели</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{text}</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
