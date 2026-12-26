import { Link } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { getOrderTitle, isOrderDone } from '../../data/orders';
import { getMasteryBonus } from '../../data/mastery';
import { Icon } from '../UI';

/** Ближайший заказ в саду: ведёт к полному списку */
export const OrdersLink = () => {
  const orders = useGameStore((s) => s.orders);
  const tradeBonus = useGameStore((s) => getMasteryBonus(s.mastery, 'trade'));
  const ready = orders.filter(isOrderDone).length;
  const next = orders[0];
  if (!next) return null;

  return (
    <Link
      to="/rewards?tab=orders"
      className="mt-3 flex items-center gap-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3 text-sm text-surface-700 dark:text-surface-200"
    >
      <span className="tile w-12 h-12"><Icon name="status.quest" size="lg" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">{ready > 0 ? `Готово заказов: ${ready}. Заберите плату` : `Заказы: ${orders.length}`}</span>
        {ready === 0 && (
          <span className="block text-xs text-surface-500 dark:text-surface-400">{getOrderTitle(next)}: {next.delivered} из {next.count}, +{Math.round(next.coins * tradeBonus)} монет</span>
        )}
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
