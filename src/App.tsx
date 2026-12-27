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
import { Album } from './pages/Album';
import { Contest } from './pages/Contest';
import { Workshop } from './pages/Workshop';
import { ScrollToTop } from './components/ScrollToTop';
import { Kitchen } from './pages/Kitchen';
import { SeedBank } from './pages/SeedBank';
import { Decor } from './pages/Decor';
import { Games } from './pages/Games';
import { MasteryPage } from './pages/MasteryPage';
import { WeekEvent } from './pages/WeekEvent';
import { FriendVisit } from './pages/FriendVisit';
import { ManageAds } from './pages/ManageAds';
import { ManageMarket } from './pages/ManageMarket';
import { ManageStats } from './pages/ManageStats';
import { Market } from './pages/Market';
import { ManageCodes } from './pages/ManageCodes';
import { RarityShop } from './pages/RarityShop';
import { SoilMixing } from './pages/SoilMixing';
import { Profile } from './pages/Profile';
import { Help } from './pages/Help';
import { AdBanner } from './components/Ads/AdBanner';
import { useDeliveries } from './hooks/useDeliveries';
import { useFriendHelp } from './hooks/useFriendHelp';
import { AgeGate } from './components/Layout/AgeGate';
import { CloudGate } from './components/Layout/CloudGate';
import { NewsWindow } from './components/Layout/NewsWindow';
import { MainLayout } from './components/Layout/MainLayout';

/** Часы идут, только когда сад уже загружен */
const GameClock = () => {
  useGameClock();
  useFriendHelp();
  useDeliveries();
  return null;
};

function App() {
  const { isDark } = useTelegram();

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <CloudGate>
      <AgeGate>
        <GameClock />
        <BrowserRouter>
          <ScrollToTop />
          <MainLayout>
            <Routes>
              <Route path="/" element={<Garden />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/rewards" element={<DailyRewards />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/workshop" element={<Workshop />} />
              <Route path="/kitchen" element={<Kitchen />} />
              <Route path="/album" element={<Album />} />
              <Route path="/decor" element={<Decor />} />
              <Route path="/mastery" element={<MasteryPage />} />
              <Route path="/games" element={<Games />} />
              <Route path="/event" element={<WeekEvent />} />
              <Route path="/friends/:id" element={<FriendVisit />} />
              <Route path="/seeds" element={<SeedBank />} />
              <Route path="/contest" element={<Contest />} />
              <Route path="/help" element={<Help />} />
              <Route path="/ads" element={<ManageAds />} />
              <Route path="/stats" element={<ManageStats />} />
              <Route path="/codes" element={<ManageCodes />} />
              <Route path="/market" element={<Market />} />
              <Route path="/market/manage" element={<ManageMarket />} />
              <Route path="/rarity" element={<RarityShop />} />
              <Route path="/soil" element={<SoilMixing />} />
            </Routes>
          </MainLayout>
          <NewsWindow />
          <AdBanner />
        </BrowserRouter>
        <Toast />
      </AgeGate>
    </CloudGate>
  );
}

export default App;