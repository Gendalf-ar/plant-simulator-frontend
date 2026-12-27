import { useState } from 'react';
import { findRecipe, getDishImage, RECIPES } from '../../data/recipes';
import type { Recipe } from '../../data/recipes';
import { VARIETY_NAMES } from '../../data/seasons';
import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import type { KitchenStation } from '../../types/equipment';
import type { PlantVariety } from '../../types/plant';
import { countPossible, getCookTips, getStation, MAX_DISHES } from '../../utils/cooking';
import type { CookingPot } from '../../utils/cooking';
import { formatMinutes } from '../../utils/growthTime';
import { Button, Card } from '../UI';
import { CookWindow } from './CookWindow';

const STATIONS: { id: KitchenStation; name: string }[] = [
  { id: 'table', name: 'Стол' },
  { id: 'stove', name: 'Плита' },
  { id: 'dryer', name: 'Сушилка' },
];

interface Done {
  pot: CookingPot;
  ids: string[];
  isBest: boolean;
}

/** Что получилось: качество, совет и кнопка продажи */
const DoneWindow = ({ done, onClose }: { done: Done; onClose: () => void }) => {
  const sellDishes = useGameStore((s) => s.sellDishes);
  const { success } = useNotification();
  const { pot, ids, isBest } = done;
  const recipe = findRecipe(pot.recipeId)!;
  const tips = getCookTips(recipe, pot);
  const sell = () => {
    success(`${recipe.name}: +${sellDishes(ids)} монет`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Блюдо готово">
      <div className="bg-white dark:bg-surface-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl max-h-full overflow-y-auto text-center">
        <img src={getDishImage(recipe.id)} alt="" className="mx-auto h-44 w-44" />
        <h2 className="text-xl font-bold text-surface-800 dark:text-surface-100">{recipe.name}{pot.count > 1 && ` × ${pot.count}`}</h2>
        <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Качество {pot.quality}%, +{pot.exp * pot.count} опыта</p>
        <div className="mt-3 rounded-xl bg-surface-50 px-3 py-2 text-left text-sm text-surface-700 dark:bg-surface-700 dark:text-surface-200">
          {tips.length > 0 ? <ul className="space-y-1">{tips.map((tip) => <li key={tip}>{tip}</li>)}</ul> : <p>{recipe.heat ? 'Настройки точные, лучше не приготовить.' : 'Свежо и просто: здесь всё решает урожай.'}</p>}
          {isBest && recipe.heat && <p className="mt-1 text-xs text-surface-500 dark:text-surface-300">Это ваши лучшие настройки, игра их запомнила.</p>}
        </div>
        <Button variant="success" className="mt-4 w-full" onClick={sell}>Продать: +{pot.coins * pot.count} монет</Button>
        <Button variant="outline" className="mt-3 w-full" onClick={onClose}>Оставить для заказов</Button>
      </div>
    </div>
  );
};

const RecipeCard = ({ recipe, onOpen }: { recipe: Recipe; onOpen: () => void }) => {
  const { pantry, profile, inventory, cookNotes } = useGameStore();
  const isOpen = profile.level >= recipe.requiredLevel;
  const possible = countPossible(recipe, pantry);
  const note = cookNotes.find((n) => n.recipeId === recipe.id);
  const parts = (Object.entries(recipe.parts) as [PlantVariety, number][]).map(([variety, need]) => `${VARIETY_NAMES[variety]} ${pantry[variety]?.portions ?? 0}/${need}`).join(', ');

  return (
    <button type="button" disabled={!isOpen} onClick={onOpen} className={`flex w-full items-center gap-3 rounded-xl bg-white p-3 text-left shadow-card dark:bg-surface-800 ${isOpen ? '' : 'opacity-60'}`}>
      <span className="tile h-16 w-16 shrink-0"><img src={getDishImage(recipe.id)} alt="" className={`h-14 w-14 ${isOpen ? '' : 'grayscale'}`} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-surface-800 dark:text-surface-100">{recipe.name}</span>
        <span className="block text-xs text-surface-600 dark:text-surface-300 first-letter:uppercase">{isOpen ? parts : `Откроется на ${recipe.requiredLevel} уровне`}</span>
        {isOpen && (
          <span className="block text-xs text-surface-500 dark:text-surface-400">
            {!getStation(recipe.station, inventory) ? (recipe.station === 'stove' ? 'Нужна плита' : 'Нужна сушилка') : possible > 0 ? <b className="text-primary-700 dark:text-primary-300">Хватит на {possible}</b> : 'Не хватает продуктов'}
            {note && recipe.heat && `, точность ${note.skill}%`}
          </span>
        )}
      </span>
      {isOpen && <span aria-hidden="true" className="text-surface-400">›</span>}
    </button>
  );
};

export const CookTab = () => {
  const { cooking, inventory, dishes, takeCooked } = useGameStore();
  const { error } = useNotification();
  const now = useNow(1000);
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const recipe = recipeId ? findRecipe(recipeId) : undefined;

  const take = (pot: CookingPot) => {
    const taken = takeCooked(pot.id);
    if (taken) setDone(taken);
    else if (dishes.length + pot.count > MAX_DISHES) error('Полка с блюдами заполнена: продайте часть');
  };

  return (
    <>
    <div className="space-y-3">
      <Card className="space-y-2">
        {STATIONS.map(({ id, name }) => {
          const station = getStation(id, inventory);
          const used = cooking.filter((c) => findRecipe(c.recipeId)?.station === id).length;
          return (
            <p key={id} className="flex justify-between text-sm text-surface-700 dark:text-surface-200">
              <span>{station?.name ?? name}</span>
              <span className="tabular-nums text-surface-500 dark:text-surface-300">{station ? `занято ${used} из ${station.places}` : 'нет, продаётся в магазине'}</span>
            </p>
          );
        })}
      </Card>

      {cooking.map((pot) => {
        const isReady = pot.readyAt <= now;
        const share = Math.min(1, Math.max(0, (now - pot.startedAt) / (pot.readyAt - pot.startedAt)));
        return (
          <Card key={pot.id} className="flex items-center gap-3">
            <img src={getDishImage(pot.recipeId)} alt="" className={`h-14 w-14 ${isReady ? '' : 'opacity-60'}`} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-surface-800 dark:text-surface-100">{findRecipe(pot.recipeId)?.name}{pot.count > 1 && ` × ${pot.count}`}</p>
              <p className="text-xs text-surface-600 dark:text-surface-300">{isReady ? 'Готово' : `Осталось ${formatMinutes(Math.max(1, (pot.readyAt - now) / 60_000))}`}</p>
              {!isReady && <div className="meter mt-1 h-2 w-full" role="progressbar" aria-label="Готовность" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}><div className="bg-amber-400" style={{ width: `${share * 100}%` }} /></div>}
            </div>
            {isReady && <Button size="sm" variant="reward" onClick={() => take(pot)}>Забрать</Button>}
          </Card>
        );
      })}

      <h2 className="pt-1 text-base font-bold text-surface-800 dark:text-surface-100">Рецепты</h2>
      {RECIPES.map((r) => <RecipeCard key={r.id} recipe={r} onOpen={() => setRecipeId(r.id)} />)}
    </div>

      {recipe && <CookWindow recipe={recipe} onClose={() => setRecipeId(null)} />}
      {done && <DoneWindow done={done} onClose={() => setDone(null)} />}
    </>
  );
};
