// src/components/UI/TabBar.tsx

import { NavLink } from 'react-router-dom';
import { Icon } from './Icon';
import type { IconName } from '../../config/icons';

const tabs: { path: string; icon: IconName; label: string }[] = [
  { path: '/', icon: 'nav.garden', label: 'Сад' },
  { path: '/shop', icon: 'nav.shop', label: 'Магазин' },
  { path: '/inventory', icon: 'nav.inventory', label: 'Инвентарь' },
  { path: '/settings', icon: 'nav.settings', label: 'Настройки' },
  { path: '/rewards', icon: 'nav.rewards', label: 'Награды' },
  { path: '/profile', icon: 'nav.profile', label: 'Профиль' },
];

export const TabBar = () => {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around items-center h-16 z-50">
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          className={({ isActive }) =>
            `flex flex-col items-center text-xs transition-colors ${
              isActive ? 'text-green-600 font-bold' : 'text-gray-400'
            }`
          }
        >
          <Icon name={tab.icon} size="lg" />
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </div>
  );
};