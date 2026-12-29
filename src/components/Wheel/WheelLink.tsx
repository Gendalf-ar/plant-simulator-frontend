import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { isChoosing, useWheelReady, useWheelStore } from '../../store/wheelStore';
import { Icon } from '../UI';

/** Вход к колесу удачи. Без связи с сервером не показывается */
export const WheelLink = () => {
  const { info, refresh } = useWheelStore();
  const isReady = useWheelReady();
  useEffect(() => void refresh(), [refresh]);
  if (!info) return null;

  const text = isChoosing(info) ? 'Выпал главный приз, выберите вещь'
    : info.canSpin ? 'Сегодня ещё не крутили, это бесплатно'
      : info.isOpen ? 'Следующее вращение завтра' : 'Вращение в день: монеты, жетоны или дорогая вещь';
  return (
    <Link to="/wheel" className={`${isReady ? 'reward-ready' : ''} mb-4 flex items-center gap-3 rounded-xl bg-white p-3 text-sm text-surface-700 shadow-card dark:bg-surface-800 dark:text-surface-200`}>
      <span className="tile h-12 w-12"><Icon name="status.wheel" size="lg" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">Колесо удачи</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{text}</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
