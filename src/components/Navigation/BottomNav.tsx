import { NavLink } from 'react-router-dom';

export const BottomNav = () => {
  const navItems = [
    { path: '/', label: '🌱 Сад' },
    { path: '/shop', label: '🛒 Магазин' },
    { path: '/inventory', label: '🎒 Инвентарь' },
    { path: '/profile', label: '👤 Профиль' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around py-2 z-50">
      {navItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            `flex flex-col items-center text-xs ${
              isActive ? 'text-green-600 font-bold' : 'text-gray-500'
            }`
          }
        >
          <span className="text-2xl">{item.label.split(' ')[0]}</span>
          <span>{item.label.split(' ')[1] || ''}</span>
        </NavLink>
      ))}
    </nav>
  );
};

export default BottomNav;