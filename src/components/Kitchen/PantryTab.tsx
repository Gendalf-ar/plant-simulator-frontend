import { getDishImage, isEdible, RECIPES } from '../../data/recipes';
import { VARIETY_NAMES } from '../../data/seasons';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { PlantVariety } from '../../types/plant';
import { MAX_DISHES, MAX_PORTIONS } from '../../utils/cooking';
import { Button, Card, Icon, Select } from '../UI';
import type { SelectOption } from '../UI/Select';

const CHOICES: SelectOption<'ask' | 'keep' | 'sell'>[] = [{ value: 'ask', label: 'Спрашивать' }, { value: 'keep', label: 'В кладовую' }, { value: 'sell', label: 'Продавать' }];

const EDIBLE = Object.values(PlantVariety).filter(isEdible);

/** Кладовая: готовые блюда, продукты и что делать со следующим урожаем */
export const PantryTab = () => {
  const { pantry, dishes, pantryChoice, setPantryChoice, sellPantry, sellDishes } = useGameStore();
  const { success } = useNotification();
  const groups = RECIPES.map((recipe) => ({ recipe, list: dishes.filter((d) => d.recipeId === recipe.id) })).filter(({ list }) => list.length > 0);
  const total = dishes.reduce((sum, d) => sum + d.coins, 0);
  const sell = (name: string, ids: string[]) => success(`${name}: +${sellDishes(ids)} монет`);
  const stocked = EDIBLE.filter((v) => pantry[v]);

  return (
    <div className="space-y-3">
      <h2 className="text-base font-bold text-surface-800 dark:text-surface-100">Готовые блюда <span className="text-sm font-normal text-surface-500 dark:text-surface-400">{dishes.length} из {MAX_DISHES}</span></h2>
      {groups.length === 0 && <Card><p className="text-sm text-surface-600 dark:text-surface-300">Пока пусто. Приготовьте что-нибудь из урожая.</p></Card>}
      {groups.length > 1 && <Button variant="success" className="w-full" onClick={() => sell('Все блюда проданы', dishes.map((d) => d.id))}>Продать всё: +{total} монет</Button>}
      {groups.map(({ recipe, list }) => {
        const worst = Math.min(...list.map((d) => d.quality));
        const best = Math.max(...list.map((d) => d.quality));
        return (
          <Card key={recipe.id} className="flex items-center gap-3">
            <img src={getDishImage(recipe.id)} alt="" className="h-14 w-14" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-surface-800 dark:text-surface-100">{recipe.name}{list.length > 1 && ` × ${list.length}`}</p>
              <p className="text-xs text-surface-600 dark:text-surface-300 tabular-nums">Качество {worst === best ? best : `${worst}–${best}`}%</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => sell(recipe.name, list.map((d) => d.id))}>+{list.reduce((sum, d) => sum + d.coins, 0)}</Button>
          </Card>
        );
      })}

      <h2 className="pt-1 text-base font-bold text-surface-800 dark:text-surface-100">Продукты</h2>
      {stocked.length === 0 && <Card><p className="text-sm text-surface-600 dark:text-surface-300">Когда будете собирать урожай, выберите «В кладовую». Здесь он не портится.</p></Card>}
      {stocked.map((variety) => {
        const stock = pantry[variety]!;
        return (
          <Card key={variety} className="flex items-center gap-3">
            <Icon name={`seed.${variety}`} size="xl" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-surface-800 dark:text-surface-100 first-letter:uppercase">{VARIETY_NAMES[variety]}</p>
              <p className="text-xs text-surface-600 dark:text-surface-300 tabular-nums">Порций {stock.portions} из {MAX_PORTIONS}, качество {Math.round(stock.quality)}%</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => success(`Продукты проданы: +${sellPantry(variety)} монет`)}>+{Math.round(stock.value)}</Button>
          </Card>
        );
      })}

      <h2 className="pt-1 text-base font-bold text-surface-800 dark:text-surface-100">Что делать с урожаем</h2>
      <Card className="divide-y divide-surface-100 dark:divide-surface-700 py-1">
        {EDIBLE.map((variety) => (
          <label key={variety} className="flex min-h-12 items-center justify-between gap-3 text-sm text-surface-700 dark:text-surface-200">
            <span className="first-letter:uppercase">{VARIETY_NAMES[variety]}</span>
            <Select className="!mt-0 !w-40 shrink-0" label={`Урожай: ${VARIETY_NAMES[variety]}`} value={pantryChoice[variety] ?? 'ask'} options={CHOICES} onChange={(choice) => setPantryChoice(variety, choice === 'ask' ? null : choice)} />
          </label>
        ))}
      </Card>
    </div>
  );
};
