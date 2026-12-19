// src/App.tsx

import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useTelegram } from './hooks/useTelegram';
import { useGameClock } from './hooks/useGameClock';
import { Toast } from './components/UI/Toast';
import { Garden } from './pages/Garden';
import { Shop } from './pages/Shop';
import { Inventory } from './pages/Inventory';
import { Settings } from './pages/Settings';
import { DailyRewards } from './pages/DailyRewards';
import { Profile } from './pages/Profile';
import { MainLayout } from './components/Layout/MainLayout';

function App() {
  const { isDark } = useTelegram();
  useGameClock();

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <>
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
        </MainLayout>
      </BrowserRouter>
      <Toast />
    </>
  );
}

export default App;