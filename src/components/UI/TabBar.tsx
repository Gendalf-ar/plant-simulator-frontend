// src/components/UI/TabBar.tsx

import { NavLink } from 'react-router-dom';
import { Icon } from './Icon';
import type { IconName } from '../../config/icons';
import { usePlantProblems } from '../../hooks/usePlantProblems';
import { useGameStore } from '../../store/gameStore';
import { useNewGifts } from '../../store/friendsStore';
import { isOrderDone } from '../../data/orders';
import { countAllRewards } from '../../store/events';
import { getReadyRewards } from '../../data/album';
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
  const canClaimDay = useGameStore((s) => s.getCalendar().canClaim);
  const albumRewards = useGameStore((s) => getReadyRewards(s.album, s.claimedAlbumRewards).length);
  const eventRewards = useGameStore(countAllRewards);
  const rewardCount = eventRewards + readyOrders + useNewGifts().length + albumRewards + (canClaimDay ? 1 : 0);

  return (
    <nav aria-label="Разделы игры" className="tabbar fixed left-3 right-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] mx-auto max-w-md flex h-[4.25rem] items-center px-1.5 z-40">
      {tabs.map((tab) => {
        const isGarden = tab.path === '/';
        return (
          <NavLink
            key={tab.path}
            to={tab.path}
            className={({ isActive }) =>
              `flex flex-1 min-w-0 flex-col items-center gap-0.5 text-[10.5px] leading-tight tracking-tight transition-colors ${
                isActive ? 'text-primary-700 dark:text-primary-300 font-bold' : 'text-surface-500 dark:text-surface-300 font-medium'
              }`
            }
          >
            {({ isActive }) => (
            <>
            <div className={`relative rounded-2xl px-2 py-1 ${isActive ? 'tab-on' : ''} ${tutorialStep === 'shop' && tab.path === '/shop' && !isActive ? 'tutorial-target' : ''}`}>
              <Icon name={tab.icon} size="lg" className={isActive ? '' : 'opacity-80'} />
              {isGarden && count > 0 && (
                <span className="absolute -top-1 -right-1 bg-danger text-white text-[10px] ring-2 ring-white dark:ring-surface-800 font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center animate-pulse">
                  {count > 9 ? '9+' : count}
                </span>
              )}
              {tab.path === '/rewards' && rewardCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-400 text-surface-900 text-[10px] ring-2 ring-white dark:ring-surface-800 font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center">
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
    </nav>
  );
};