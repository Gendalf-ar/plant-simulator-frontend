import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { getDoserAim, getDoserStock, getFreshMix } from '../../utils/doser';
import { ELEMENTS, getPpm } from '../../utils/nutrition';
import { Button } from '../UI';

const NAMES = { n: 'N', p: 'P', k: 'K' };

/** Какие удобрения берёт дозатор: кнопка в настройках и окно выбора */
export const DoserFertilizers = () => {
  const [isOpen, setIsOpen] = useState(false);
  const eq = useGameStore((s) => s.selectedEquipment);
  const inventory = useGameStore((s) => s.inventory);
  const plants = usePlantStore((s) => s.plants);
  const { setAutoFertilizerPicks } = useGameStore.getState();
  const picks = eq.autoFertilizerPicks;

  const getLeft = (id: string) => inventory.find((i) => i.id === id && i.type === 'fertilizer')?.quantity ?? 0;
  const list = [...EQUIPMENT_SHOP.fertilizers].sort((a, b) => Number(getLeft(b.id) > 0) - Number(getLeft(a.id) > 0));
  const owned = list.filter((f) => getLeft(f.id) > 0).map((f) => f.id);
  const toggle = (id: string) => {
    const now = picks ?? owned;
    setAutoFertilizerPicks(now.includes(id) ? now.filter((i) => i !== id) : [...now, id]);
  };

  const goal = getDoserAim(eq, plants);
  const mix = goal && eq.tankWater > 0 ? getFreshMix(goal.aim, eq.tankWater, getDoserStock(eq, inventory)) : null;
  const isPoor = !!goal && !!mix && ELEMENTS.some((el) => mix[el] < goal.aim[el] * 0.7);
  const names = picks?.map((id) => EQUIPMENT_SHOP.fertilizers.find((f) => f.id === id)?.name).filter(Boolean) ?? [];

  return (
    <div className="my-3 flex items-center justify-between gap-3">
      <div className="min-w-0 text-sm">
        <p className="text-surface-700 dark:text-surface-200">Какие удобрения брать</p>
        <p className="text-xs text-surface-500 dark:text-surface-400">{!picks ? 'Любые подходящие' : names.length > 0 ? names.join(', ') : 'Ничего не выбрано'}</p>
      </div>
      <Button size="sm" variant="outline" className="shrink-0" onClick={() => setIsOpen(true)}>Выбрать</Button>

      {/* Карточка настроек обрезает вложенные окна, поэтому показываем поверх страницы */}
      {isOpen && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/60 p-4 backdrop-blur-sm" onClick={() => setIsOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Удобрения для дозатора" onClick={(e) => e.stopPropagation()} className="flex max-h-full w-full max-w-sm flex-col rounded-2xl bg-white p-4 text-surface-800 dark:bg-surface-800 dark:text-surface-100">
            <h3 className="mb-3 text-lg font-bold">Удобрения для дозатора</h3>
            <div className="mb-3 flex flex-wrap gap-2">
              <button type="button" aria-pressed={!picks} className={`chip ${picks ? '' : 'chip-active'}`} onClick={() => setAutoFertilizerPicks(undefined)}>Любые</button>
              <button type="button" aria-pressed={!!picks} className={`chip ${picks ? 'chip-active' : ''}`} onClick={() => !picks && setAutoFertilizerPicks(owned)}>Только выбранные</button>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
              {list.map((f) => {
                const left = getLeft(f.id);
                const isPicked = picks ? picks.includes(f.id) : left > 0;
                return (
                  <button key={f.id} type="button" role="checkbox" aria-checked={isPicked} onClick={() => toggle(f.id)} className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border p-2 text-left ${isPicked ? 'border-green-600 bg-green-50 dark:bg-green-900/30' : 'border-surface-200 dark:border-surface-600'}`}>
                    <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold text-white ${isPicked ? 'border-green-600 bg-green-600' : 'border-surface-300 dark:border-surface-500'}`}>{isPicked && '✓'}</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{f.name}</span>
                      <span className="block text-xs text-surface-500 dark:text-surface-300">N-P-K {ELEMENTS.map((el) => f.npkPercent[el].toLocaleString('ru-RU')).join(' – ')} · {left > 0 ? `есть ${Math.round(left)} мл` : 'нет в запасе'}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 text-xs">
              {goal && mix && getPpm(mix) > 0 && <p className="text-surface-600 dark:text-surface-300">Из них выйдет: {ELEMENTS.map((el) => `${NAMES[el]} ${Math.round(mix[el])} из ${Math.round(goal.aim[el])}`).join(', ')} ppm.</p>}
              {isPoor && <p className="mt-1 font-medium text-amber-700 dark:text-amber-300">До нормы не хватит. Добавьте другое удобрение или <Link to="/shop?category=fertilizers" className="underline underline-offset-2">купите ещё</Link>.</p>}
            </div>
            <Button className="mt-3 w-full" onClick={() => setIsOpen(false)}>Готово</Button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
