import { useSearchParams } from 'react-router-dom';
import { CookTab } from '../components/Kitchen/CookTab';
import { DishOrdersTab } from '../components/Kitchen/DishOrdersTab';
import { PantryTab } from '../components/Kitchen/PantryTab';
import { Card, TabBar } from '../components/UI';
import { KITCHEN_LEVEL } from '../data/recipes';
import { useGameStore } from '../store/gameStore';

const TABS = [
  { key: 'cook', label: 'Готовить' },
  { key: 'orders', label: 'Заказы' },
  { key: 'pantry', label: 'Кладовая' },
] as const;

/** Кухня: блюда из урожая и заказы на них */
export const Kitchen = () => {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.key === params.get('tab'))?.key ?? 'cook';
  const level = useGameStore((s) => s.profile.level);

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        <h1 className="page-title mb-4">Кухня</h1>
        {level < KITCHEN_LEVEL ? (
          <Card><p className="text-sm text-surface-600 dark:text-surface-300">Кухня откроется на {KITCHEN_LEVEL} уровне.</p></Card>
        ) : (
          <>
            <div className="chip-row mb-4">
              {TABS.map(({ key, label }) => (
                <button key={key} type="button" aria-pressed={tab === key} className={`chip ${tab === key ? 'chip-active' : ''}`} onClick={() => setParams({ tab: key }, { replace: true })}>{label}</button>
              ))}
            </div>
            {tab === 'cook' && <CookTab />}
            {tab === 'orders' && <DishOrdersTab />}
            {tab === 'pantry' && <PantryTab />}
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};
