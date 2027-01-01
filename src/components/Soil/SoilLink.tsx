import { Link } from 'react-router-dom';
import { SOIL_LEVEL, SOIL_TASTES } from '../../data/soil';
import { useGameStore } from '../../store/gameStore';
import { useNow } from '../../hooks/useNow';
import { settleCompost } from '../../utils/soilLife';
import { MixPicture } from './SoilPicture';

/** Вход на экран замеса */
export const SoilLink = ({ className = '' }: { className?: string }) => {
  const mixes = useGameStore((s) => s.mixes);
  const level = useGameStore((s) => s.profile.level);
  const isOpen = level >= SOIL_LEVEL;
  const liters = mixes.reduce((sum, m) => sum + m.liters, 0);
  const compost = Math.floor(settleCompost(useGameStore((s) => s.compost), useNow(60_000)).ready);
  const text = !isOpen ? `Откроются на ${SOIL_LEVEL} уровне` : compost > 0 ? `Готов компост: ${compost} л` : liters > 0 ? `Готовой смеси: ${liters} л` : 'Подберите землю под каждую культуру';
  return (
    <Link to="/soil" className={`flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200 ${className}`}>
      <span className="tile w-12 h-12"><MixPicture id={mixes[0]?.id ?? SOIL_TASTES.weed.recipe} className="w-9 h-9" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Замесы земли</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{text}</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
