import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

// Игровые часы: меняют день и сезон и считают минуты для задания «Проведи в игре 5 минут»
export const useGameClock = () => {
  useEffect(() => {
    let activeSeconds = 0;

    const tick = () => {
      const { syncDay, updateQuestProgress, generateDailyQuests, refreshOrders, refreshEvent } = useGameStore.getState();
      syncDay();
      generateDailyQuests();
      refreshOrders();
      refreshEvent();

      // Свёрнутая игра не считается проведённым временем
      if (document.hidden) return;
      activeSeconds += 1;
      if (activeSeconds >= 60) {
        activeSeconds = 0;
        updateQuestProgress('login');
      }
    };

    useGameStore.getState().syncDay();
    useGameStore.getState().generateDailyQuests();
    useGameStore.getState().refreshOrders();
    useGameStore.getState().refreshEvent();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);
};
