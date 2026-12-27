import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useRarityStore } from '../../store/rarityStore';
import { Icon } from '../UI';

/** Вход в лавку редкостей. Без связи с сервером не показывается */
export const RarityLink = () => {
  const { info, refresh } = useRarityStore();
  useEffect(() => void refresh(), [refresh]);
  if (!info) return null;
  return (
    <Link to="/rarity" className="mb-4 flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200">
      <span className="tile w-12 h-12"><Icon name="common.token" size="lg" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Лавка редкостей</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">Ваши жетоны: {info.tokens}. Вещи, которых нет в магазине</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
