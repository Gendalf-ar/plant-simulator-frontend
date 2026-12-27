import { findDishFor, MAX_DISH_ORDERS } from '../../data/dishOrders';
import { getMasteryBonus } from '../../data/mastery';
import { findRecipe, getDishImage } from '../../data/recipes';
import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { formatMinutes } from '../../utils/growthTime';
import { Button, Card } from '../UI';

/** Заказы на блюда: игрок сам решает, что и когда отдать */
export const DishOrdersTab = () => {
  const { dishOrders, dishes, mastery, giveDish, declineDishOrder } = useGameStore();
  const { success } = useNotification();
  const now = useNow();

  const give = (id: string, customer: string) => {
    const paid = giveDish(id);
    if (paid) success(`${customer}: +${paid.coins} монет${paid.isDone ? `, +${paid.exp} опыта. Заказ выполнен` : ''}`);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-surface-600 dark:text-surface-300">Здесь за блюда платят больше обычного. Отдавать можно по одному.</p>
      {dishOrders.map((order) => {
        const recipe = findRecipe(order.recipeId);
        const dish = findDishFor(order, dishes);
        if (!recipe) return null;
        return (
          <Card key={order.id} className="border-l-4 border-amber-400">
            <div className="flex items-center gap-3">
              <img src={getDishImage(recipe.id)} alt="" className="h-14 w-14" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-surface-500 dark:text-surface-400">{order.customer}</p>
                <p className="font-semibold text-surface-800 dark:text-surface-100">{recipe.name}</p>
                <p className="text-xs text-surface-600 dark:text-surface-300">
                  Отдано {order.delivered} из {order.count}{order.minQuality > 0 && `, качество от ${order.minQuality}%`}
                </p>
                <p className="text-xs font-medium text-primary-700 dark:text-primary-300">Цена на {Math.round(order.bonus * 100)}% выше, +{order.exp} опыта в конце</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-3 text-xs text-surface-500 dark:text-surface-400">
                Осталось {formatMinutes((order.expiresAt - now) / 60_000)}
                <button type="button" className="py-1 underline underline-offset-2" onClick={() => declineDishOrder(order.id)}>Отказаться</button>
              </span>
              {dish
                ? <Button size="sm" variant="success" onClick={() => give(order.id, order.customer)}>Отдать: +{Math.round(dish.coins * (1 + order.bonus) * getMasteryBonus(mastery, 'trade'))}</Button>
                : <span className="text-xs text-surface-500 dark:text-surface-400">Нет готового</span>}
            </div>
          </Card>
        );
      })}
      {dishOrders.length < MAX_DISH_ORDERS && <p className="py-3 text-center text-sm text-surface-500 dark:text-surface-400">Новые заказы придут в течение 10 минут. Чем больше рецептов вам доступно, тем они разнообразнее.</p>}
    </div>
  );
};
