import { useEffect, useState } from 'react';

export const useTelegram = () => {
  const [isDark, setIsDark] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const tg = (window as any).Telegram?.WebApp;
    if (tg) {
      // Цветовая тема
      const colorScheme = tg.colorScheme || 'light';
      setIsDark(colorScheme === 'dark');
      // Пользователь
      setUser(tg.initDataUnsafe?.user || null);
      // Расширяем на весь экран
      tg.expand();
      // Подписываемся на изменение темы
      const handleThemeChange = () => {
        setIsDark(tg.colorScheme === 'dark');
      };
      tg.onEvent('themeChanged', handleThemeChange);
      return () => {
        tg.offEvent('themeChanged', handleThemeChange);
      };
    }
  }, []);

  return { isDark, user };
};