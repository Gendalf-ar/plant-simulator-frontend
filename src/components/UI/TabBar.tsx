// src/components/UI/TabBar.tsx

import { NavLink } from 'react-router-dom';
import { Icon } from './Icon';
import type { IconName } from '../../config/icons';
import { usePlantProblems } from '../../hooks/usePlantProblems';
import { useGameStore } from '../../store/gameStore';
import { useNewGifts } from '../../store/friendsStore';
import { isOrderDone } from '../../data/orders';
import { useTutorialStep } from '../../hooks/useTutorial';

const tabs: { path: string; icon: IconName; label: string }[] = [
  { path: '/', icon: 'nav.garden', label: 'Сад' },
  { path: '/shop', icon: 'nav.shop', label: 'Магазин' },
  { path: '/inventory', icon: 'nav.inventory', label: 'Инвентарь' },
  { path: '/settings', icon: 'nav.settings', label: 'Настройки' },
  { path: '/rewards', icon: 'nav.rewards', label: 'Награды' },
  { path: '/profile', icon: 'nav.profile', label: 'Профиль' },
];

export const TabBar = () => {
  const { visibleProblemsCount } = usePlantProblems();
  const count = visibleProblemsCount;
  const tutorialStep = useTutorialStep();
  const readyOrders = useGameStore((s) => s.orders.filter(isOrderDone).length);
  const rewardCount = readyOrders + useNewGifts().length;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-surface-900 border-t border-gray-200 dark:border-surface-700 flex justify-around items-center h-16 z-50">
      {tabs.map((tab) => {
        const isGarden = tab.path === '/';
        return (
          <NavLink
            key={tab.path}
            to={tab.path}
            className={({ isActive }) =>
              `flex flex-col items-center text-xs transition-colors relative ${
                isActive ? 'text-green-600 dark:text-green-400 font-bold' : 'text-gray-500 dark:text-gray-400'
              }`
            }
          >
            {({ isActive }) => (
            <>
            <div className={`relative rounded-full ${tutorialStep === 'shop' && tab.path === '/shop' && !isActive ? 'tutorial-target' : ''}`}>
              <Icon name={tab.icon} size="lg" className={isActive ? '' : 'grayscale opacity-60'} />
              {isGarden && count > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center animate-pulse">
                  {count > 9 ? '9+' : count}
                </span>
              )}
              {tab.path === '/rewards' && rewardCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-500 text-surface-900 text-[10px] font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center">
                  {rewardCount}
                </span>
              )}
            </div>
            <span>{tab.label}</span>
            </>
            )}
          </NavLink>
        );
      })}
    </div>
  );
};