// src/App.tsx

import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useGameStore } from './store/gameStore';
import MainLayout from './components/Layout/MainLayout';
import { TabBar } from './components/UI/TabBar';
import { Garden } from './pages/Garden';
import { Shop } from './pages/Shop';
import { Inventory } from './pages/Inventory';
import { Profile } from './pages/Profile';
import { Settings } from './pages/Settings';
import { DailyRewards } from './pages/DailyRewards';

function App() {
  const { syncDay, checkAndClaimDailyReward, generateDailyQuests } = useGameStore();

  // Синхронизация дня
  useEffect(() => {
    syncDay();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncDay();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [syncDay]);

  useEffect(() => {
    const interval = setInterval(syncDay, 600000);
    return () => clearInterval(interval);
  }, [syncDay]);

  // Проверка ежедневных наград при загрузке
  useEffect(() => {
    // Если сегодня ещё не получали награду, можно показать уведомление
    const { canClaim } = checkAndClaimDailyReward();
    if (canClaim) {
      console.log('🎁 Сегодня можно получить ежедневную награду!');
      // Здесь можно показать всплывающее окно (позже добавим попап)
    }
    // Генерируем задания, если их нет
    const { dailyQuests } = useGameStore.getState();
    if (dailyQuests.length === 0) {
      generateDailyQuests();
    }
  }, []);

  return (
    <BrowserRouter>
      <MainLayout>
        <Routes>
          <Route path="/" element={<Garden />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/rewards" element={<DailyRewards />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
        <TabBar />
      </MainLayout>
    </BrowserRouter>
  );
}

export default App;