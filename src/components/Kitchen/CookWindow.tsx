import { useState } from 'react';
import { Link } from 'react-router-dom';
import { findRecipe, getDishImage } from '../../data/recipes';
import type { CookDial, Recipe } from '../../data/recipes';
import { VARIETY_NAMES } from '../../data/seasons';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import type { PlantVariety } from '../../types/plant';
import { countPossible, getStartSettings, getStation } from '../../utils/cooking';
import { formatMinutes } from '../../utils/growthTime';
import { Button } from '../UI';
import { Slider } from '../UI/Slider';

const Dial = ({ dial, label, text, value, onChange }: { dial: CookDial; label: string; text: string; value: number; onChange: (value: number) => void }) => (
  <Slider label={label} text={text} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={onChange} />
);

/** Окно рецепта: продукты, нагрев, время и сколько приготовить */
export const CookWindow = ({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) => {
  const { pantry, inventory, cooking, cookNotes, startCooking } = useGameStore();
  const { success, error } = useNotification();
  const note = cookNotes.find((n) => n.recipeId === recipe.id);
  const [settings, setSettings] = useState(() => (note ? { heat: note.heat, minutes: note.minutes } : getStartSettings(recipe)));
  const [wanted, setWanted] = useState(1);

  const station = getStation(recipe.station, inventory);
  const possible = countPossible(recipe, pantry);
  const most = Math.max(1, Math.min(station?.size ?? 1, possible));
  const count = Math.min(wanted, most);
  const busy = cooking.filter((c) => findRecipe(c.recipeId)?.station === recipe.station).length;
  const problem = !station
    ? recipe.station === 'stove' ? 'Нужна плита' : 'Нужна сушилка'
    : possible < 1 ? 'Не хватает продуктов' : busy >= station.places ? 'Всё занято: дождитесь другого блюда' : null;

  const start = () => {
    if (!startCooking(recipe.id, settings, count)) return error('Приготовить не получилось');
    success(`${recipe.name}: будет готово через ${formatMinutes(settings.minutes)}`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={recipe.name}>
      <div className="bg-white dark:bg-surface-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl max-h-full overflow-y-auto">
        <img src={getDishImage(recipe.id)} alt="" className="mx-auto h-36 w-36" />
        <h2 className="text-center text-xl font-bold text-surface-800 dark:text-surface-100">{recipe.name}</h2>
        <p className="mt-1 text-center text-sm text-surface-600 dark:text-surface-300">{recipe.about}</p>

        <ul className="mt-3 rounded-xl bg-surface-50 px-3 py-2 text-sm text-surface-700 dark:bg-surface-700 dark:text-surface-200">
          {(Object.entries(recipe.parts) as [PlantVariety, number][]).map(([variety, need]) => {
            const have = pantry[variety]?.portions ?? 0;
            return (
              <li key={variety} className="flex justify-between py-0.5">
                <span className="first-letter:uppercase">{VARIETY_NAMES[variety]}</span>
                <span className={`tabular-nums font-medium ${have < need * count ? 'text-amber-700 dark:text-amber-300' : ''}`}>{need * count} из {have}</span>
              </li>
            );
          })}
        </ul>

        <div className="mt-3 space-y-3">
          {recipe.heat && <Dial dial={recipe.heat} label="Нагрев" text={`${settings.heat} °C`} value={settings.heat} onChange={(heat) => setSettings({ ...settings, heat })} />}
          {typeof recipe.minutes === 'number'
            ? <p className="text-sm text-surface-700 dark:text-surface-200">Готовится {formatMinutes(recipe.minutes)}</p>
            : <Dial dial={recipe.minutes} label="Время" text={formatMinutes(settings.minutes)} value={settings.minutes} onChange={(minutes) => setSettings({ ...settings, minutes })} />}
          {(station?.size ?? 1) > 1 && (
            <div className="flex items-center justify-between gap-2 text-sm text-surface-700 dark:text-surface-200">
              <span>Сколько блюд</span>
              <span className="flex gap-1">
                {Array.from({ length: station!.size }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" aria-pressed={count === n} disabled={n > most} className={`chip disabled:opacity-40 ${count === n ? 'chip-active' : ''}`} onClick={() => setWanted(n)}>{n}</button>
                ))}
              </span>
            </div>
          )}
        </div>

        {recipe.heat && (
          <p className="mt-3 text-xs text-surface-500 dark:text-surface-400">
            {note ? `Ваши лучшие настройки: ${note.heat} °C, ${formatMinutes(note.minutes)}. Точность ${note.skill}%.` : 'Попробуйте так или поменяйте. После готовки появится совет.'}
          </p>
        )}

        <Button className="w-full mt-4" disabled={problem !== null} onClick={start}>Готовить</Button>
        {problem && (
          <p className="mt-2 text-center text-sm text-surface-600 dark:text-surface-300">
            {problem}. {!station && <Link to="/shop?category=kitchen" className="underline">В магазин</Link>}
          </p>
        )}
        <Button variant="outline" className="w-full mt-3" onClick={onClose}>Закрыть</Button>
      </div>
    </div>
  );
};
