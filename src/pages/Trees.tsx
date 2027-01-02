import { useMemo, useState } from 'react';
import { TreeCard } from '../components/Citrus/TreeCard';
import { TreeShop } from '../components/Citrus/TreeShop';
import { Card, TabBar } from '../components/UI';
import { findCitrus } from '../data/citrus';
import { CITRUS_LEVEL, TREE_SLOTS } from '../data/citrusLevel';
import { useNow } from '../hooks/useNow';
import { countSlots } from '../store/citrus';
import { useGameStore } from '../store/gameStore';
import { advance, getCall } from '../utils/citrus';

/** Зимний сад: домашние цитрусовые */
export const Trees = () => {
  const level = useGameStore((s) => s.profile.level);
  const saved = useGameStore((s) => s.trees);
  const now = useNow(30_000);
  const trees = useMemo(() => saved.map((t) => advance(t, Math.max(now, t.at))), [saved, now]);
  // Сначала открываем дерево, которое ждёт игрока
  const [picked, setPicked] = useState<string | null>(() => (trees.find(getCall) ?? trees[0])?.id ?? null);
  const slots = countSlots(level);
  const isShop = trees.length === 0 || (picked === 'new' && trees.length < slots);
  const tree = isShop ? undefined : trees.find((t) => t.id === picked) ?? trees[0];
  const nextSlot = TREE_SLOTS[slots];

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        <h1 className="page-title mb-4">Зимний сад</h1>
        {level < CITRUS_LEVEL && trees.length === 0 ? (
          <Card><p className="text-sm text-surface-600 dark:text-surface-300">Зимний сад откроется на {CITRUS_LEVEL} уровне.</p></Card>
        ) : (
          <>
            {trees.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {trees.map((t) => (
                  <button key={t.id} type="button" aria-pressed={t === tree} className={`chip ${t === tree ? 'chip-active' : ''}`} onClick={() => setPicked(t.id)}>
                    {findCitrus(t.kind).name}{getCall(t) && <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-amber-400" role="img" aria-label="ждёт вас" />}
                  </button>
                ))}
                {trees.length < slots && <button type="button" aria-pressed={isShop} className={`chip ${isShop ? 'chip-active' : ''}`} onClick={() => setPicked('new')}>Ещё дерево</button>}
              </div>
            )}
            {tree ? <TreeCard key={tree.id} tree={tree} /> : <TreeShop onBought={() => setPicked(useGameStore.getState().trees.at(-1)?.id ?? null)} />}
            {nextSlot && trees.length > 0 && <p className="mt-4 text-center text-xs text-surface-600 dark:text-surface-300">Место для ещё одного дерева откроется на {nextSlot} уровне</p>}
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};
