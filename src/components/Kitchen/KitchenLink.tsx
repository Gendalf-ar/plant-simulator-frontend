import { Link } from 'react-router-dom';
import { getEquipmentImage } from '../../data/imagePaths';
import { findDishFor } from '../../data/dishOrders';
import { KITCHEN_LEVEL } from '../../data/recipes';
import { useNow } from '../../hooks/useNow';
import { useGameStore } from '../../store/gameStore';

/** Вход на кухню из сада. Сразу видно, что пора забрать */
export const KitchenLink = () => {
  const { profile, cooking, pantry, dishes, dishOrders } = useGameStore();
  const now = useNow();
  if (profile.level < KITCHEN_LEVEL) return null;

  const ready = cooking.filter((c) => c.readyAt <= now).length;
  const portions = Object.values(pantry).reduce((sum, stock) => sum + stock.portions, 0);
  const parts = [
    ready > 0 && `готово: ${ready}`,
    cooking.length > ready && `готовится: ${cooking.length - ready}`,
    dishOrders.some((o) => findDishFor(o, dishes)) && 'можно отдать заказ',
    dishes.length > 0 && `блюд: ${dishes.length}`,
    portions > 0 && `порций в кладовой: ${portions}`,
  ].filter(Boolean).slice(0, 2).join(', ');

  return (
    <Link to="/kitchen" className="mt-3 flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200">
      <span className="tile w-12 h-12"><img src={getEquipmentImage('kitchen-stove')} alt="" className="w-10 h-10" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">Кухня</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{parts ? parts[0].toUpperCase() + parts.slice(1) : 'Блюда из урожая и заказы на них'}</span>
      </span>
      {ready > 0 && <span className="h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" />}
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
