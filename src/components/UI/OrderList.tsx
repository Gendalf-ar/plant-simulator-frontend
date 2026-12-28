import { getNow } from '../../utils/clock';
import { useEffect, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { getOrderTitle, isOrderDone, MAX_ORDERS } from '../../data/orders';
import type { CustomerOrder } from '../../data/orders';
import { getMasteryBonus } from '../../data/mastery';
import { SEED_STRAINS } from '../../data/seedData';
import { useNotification } from '../../hooks/useNotification';
import { formatMinutes } from '../../utils/growthTime';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';

const OrderCard = ({ order, now }: { order: CustomerOrder; now: number }) => {
  const claimOrder = useGameStore((s) => s.claimOrder);
  const declineOrder = useGameStore((s) => s.declineOrder);
  const { success } = useNotification();
  const tradeBonus = useGameStore((s) => getMasteryBonus(s.mastery, 'trade'));
  const done = isOrderDone(order);

  const handleClaim = () => {
    const claimed = claimOrder(order.id);
    if (claimed) success(`${claimed.customer}: +${claimed.coins} монет, +${claimed.exp} опыта`);
  };

  return (
    <Card className={`border-l-4 ${done ? 'border-green-500' : 'border-amber-400'}`}>
      <div className="flex items-start gap-3">
        <Icon name={`seed.${order.variety}`} size="xl" />
        <div className="flex-1 min-w-0">
          <p className="text-xs text-surface-500 dark:text-surface-400">{order.customer}</p>
          <p className="font-semibold text-surface-800 dark:text-surface-100">{getOrderTitle(order)}</p>
          <p className="text-xs text-surface-600 dark:text-surface-300">
            Собрано {order.delivered} из {order.count}
            {order.minQuality > 0 && `, качество от ${order.minQuality}%`}
          </p>
          {order.isFestive && <p className="mt-0.5 text-xs font-bold text-red-700 dark:text-red-300">Новогодний заказ: платят на 25% больше</p>}
        </div>
      </div>
      <div
        className="meter w-full h-2 mt-2"
        role="progressbar"
        aria-label="Выполнение заказа"
        aria-valuemin={0}
        aria-valuemax={order.count}
        aria-valuenow={order.delivered}
      >
        <div className={`${done ? 'bg-green-500' : 'bg-amber-400'}`} style={{ width: `${(order.delivered / order.count) * 100}%` }} />
      </div>
      <div className="flex justify-between items-center gap-2 mt-2">
        <span className="text-sm font-medium text-surface-700 dark:text-surface-200">
          <Icon name="common.coins" size="sm" /> +{Math.round(order.coins * tradeBonus)} <Icon name="status.quality" size="sm" /> +{order.exp}
        </span>
        {done ? (
          <Button size="sm" variant="reward" onClick={handleClaim}>Забрать</Button>
        ) : (
          <span className="flex items-center gap-3 text-xs text-surface-500 dark:text-surface-400">
            Осталось {formatMinutes((order.expiresAt - now) / 60000)}
            <button type="button" className="underline underline-offset-2 py-1" onClick={() => declineOrder(order.id)}>Отказаться</button>
          </span>
        )}
      </div>
    </Card>
  );
};

/** Заказы покупателей: урожай засчитывается сам, плата идёт сверх обычной цены */
export const OrderList = () => {
  const orders = useGameStore((s) => s.orders);
  const [now, setNow] = useState(() => getNow());
  useEffect(() => {
    const timer = setInterval(() => setNow(getNow()), 30000);
    return () => clearInterval(timer);
  }, []);
  const quick = SEED_STRAINS.find((s) => s.growth === 20);

  return (
    <div className="space-y-3">
      <p className="text-sm text-surface-600 dark:text-surface-300">
        Собирайте нужный урожай, и он засчитается сам. Плата за заказ идёт сверх обычной цены.
        {quick && ` Быстрее всего растёт «${quick.name}».`}
      </p>
      {orders.map((order) => <OrderCard key={order.id} order={order} now={now} />)}
      {orders.length < MAX_ORDERS && (
        <p className="text-sm text-surface-500 dark:text-surface-400 text-center py-3">Новые заказы придут в течение 10 минут</p>
      )}
    </div>
  );
};
