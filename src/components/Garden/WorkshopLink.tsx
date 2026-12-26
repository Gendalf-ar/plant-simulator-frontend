import { Link } from 'react-router-dom';
import { useNow } from '../../hooks/useNow';
import { useGameStore } from '../../store/gameStore';
import { getEquipmentImage } from '../../data/imagePaths';
import { isDry } from '../../utils/rosin';

/** Вход в мастерскую. always – показывать, даже если перерабатывать пока нечего */
export const WorkshopLink = ({ always = false }: { always?: boolean }) => {
  const { batches, rosin, inventory } = useGameStore();
  const now = useNow();
  const hasPress = inventory.some((i) => i.id === 'press-neo' || i.id === 'press-basilisk');
  if (!always && !batches.length && !rosin.length && !hasPress) return null;

  const dry = batches.filter((b) => isDry(b, now)).length;
  const parts = [
    dry > 0 && `высохло: ${dry}`,
    batches.length > dry && `сохнет: ${batches.length - dry}`,
    rosin.length > 0 && `банок розина: ${rosin.length}`,
  ].filter(Boolean).join(', ');

  return (
    <Link to="/workshop" className="mt-3 flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200">
      <span className="tile w-12 h-12"><img src={getEquipmentImage('press-neo')} alt="" className="w-10 h-10" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Мастерская</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{parts ? parts[0].toUpperCase() + parts.slice(1) : 'Сушка конопли и пресс для розина'}</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
