// src/App.tsx

import { Suspense, useEffect } from 'react';
import { domAnimation, LazyMotion } from 'framer-motion';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useTelegram } from './hooks/useTelegram';
import { useGameClock } from './hooks/useGameClock';
import { usePlantGrowth } from './hooks/usePlantGrowth';
import { Toast } from './components/UI/Toast';
import { PageLoading } from './components/Layout/PageLoading';
import { ScrollToTop } from './components/ScrollToTop';
import { Garden } from './pages/Garden';
import { lazyPart, preloadParts } from './utils/lazyPage';
import { AdBanner } from './components/Ads/AdBanner';
import { useDeliveries } from './hooks/useDeliveries';
import { useWheelRefresh } from './hooks/useWheelRefresh';
import { useFriendTips } from './hooks/useFriendTips';
import { useFriendHelp } from './hooks/useFriendHelp';
import { AgeGate } from './components/Layout/AgeGate';
import { CloudGate } from './components/Layout/CloudGate';
import { NewsWindow } from './components/Layout/NewsWindow';
import { MainLayout } from './components/Layout/MainLayout';

// Сад загружается сразу, остальные разделы – следом, когда игра уже открыта
const Lab = lazyPart(() => import('./pages/Lab').then((m) => m.Lab));
const Shop = lazyPart(() => import('./pages/Shop').then((m) => m.Shop));
const Inventory = lazyPart(() => import('./pages/Inventory').then((m) => m.Inventory));
const Settings = lazyPart(() => import('./pages/Settings').then((m) => m.Settings));
const DailyRewards = lazyPart(() => import('./pages/DailyRewards').then((m) => m.DailyRewards));
const Album = lazyPart(() => import('./pages/Album').then((m) => m.Album));
const Contest = lazyPart(() => import('./pages/Contest').then((m) => m.Contest));
const Workshop = lazyPart(() => import('./pages/Workshop').then((m) => m.Workshop));
const Kitchen = lazyPart(() => import('./pages/Kitchen').then((m) => m.Kitchen));
const Trees = lazyPart(() => import('./pages/Trees').then((m) => m.Trees));
const SeedBank = lazyPart(() => import('./pages/SeedBank').then((m) => m.SeedBank));
const Decor = lazyPart(() => import('./pages/Decor').then((m) => m.Decor));
const Games = lazyPart(() => import('./pages/Games').then((m) => m.Games));
const MasteryPage = lazyPart(() => import('./pages/MasteryPage').then((m) => m.MasteryPage));
const WeekEvent = lazyPart(() => import('./pages/WeekEvent').then((m) => m.WeekEvent));
const FriendVisit = lazyPart(() => import('./pages/FriendVisit').then((m) => m.FriendVisit));
const PlayerGardens = lazyPart(() => import('./pages/PlayerGardens').then((m) => m.PlayerGardens));
const ManageAds = lazyPart(() => import('./pages/ManageAds').then((m) => m.ManageAds));
const ManageMarket = lazyPart(() => import('./pages/ManageMarket').then((m) => m.ManageMarket));
const ManageStats = lazyPart(() => import('./pages/ManageStats').then((m) => m.ManageStats));
const Market = lazyPart(() => import('./pages/Market').then((m) => m.Market));
const ManageCodes = lazyPart(() => import('./pages/ManageCodes').then((m) => m.ManageCodes));
const RarityShop = lazyPart(() => import('./pages/RarityShop').then((m) => m.RarityShop));
const Wheel = lazyPart(() => import('./pages/Wheel').then((m) => m.Wheel));
const SoilMixing = lazyPart(() => import('./pages/SoilMixing').then((m) => m.SoilMixing));
const Profile = lazyPart(() => import('./pages/Profile').then((m) => m.Profile));
const Report = lazyPart(() => import('./pages/Report').then((m) => m.Report));
const Help = lazyPart(() => import('./pages/Help').then((m) => m.Help));

const PRELOAD_DELAY_MS = 3000;

/** Часы идут, только когда сад уже загружен */
const GameClock = () => {
  useGameClock();
  useFriendHelp();
  useFriendTips();
  useDeliveries();
  useWheelRefresh();
  usePlantGrowth();
  // Сначала спокойно открывается сад, потом догружается остальное
  useEffect(() => {
    const timer = setTimeout(() => void preloadParts(), PRELOAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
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

  // Перетаскивания и перестановки в игре нет, поэтому берём облегчённые анимации. В компонентах нужен m, а не motion
  return (
    <LazyMotion features={domAnimation} strict>
    <CloudGate>
      <AgeGate>
        <GameClock />
        <BrowserRouter>
          <ScrollToTop />
          <MainLayout>
            <Suspense fallback={<PageLoading />}>
            <Routes>
              <Route path="/" element={<Garden />} />
              <Route path="/lab" element={<Lab />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/rewards" element={<DailyRewards />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/workshop" element={<Workshop />} />
              <Route path="/kitchen" element={<Kitchen />} />
              <Route path="/trees" element={<Trees />} />
              <Route path="/album" element={<Album />} />
              <Route path="/decor" element={<Decor />} />
              <Route path="/mastery" element={<MasteryPage />} />
              <Route path="/games" element={<Games />} />
              <Route path="/event" element={<WeekEvent />} />
              <Route path="/friends/:id" element={<FriendVisit />} />
              <Route path="/players" element={<PlayerGardens />} />
              <Route path="/players/:key" element={<FriendVisit isViewOnly />} />
              <Route path="/seeds" element={<SeedBank />} />
              <Route path="/contest" element={<Contest />} />
              <Route path="/help" element={<Help />} />
              <Route path="/report" element={<Report />} />
              <Route path="/ads" element={<ManageAds />} />
              <Route path="/stats" element={<ManageStats />} />
              <Route path="/codes" element={<ManageCodes />} />
              <Route path="/market" element={<Market />} />
              <Route path="/market/manage" element={<ManageMarket />} />
              <Route path="/rarity" element={<RarityShop />} />
              <Route path="/wheel" element={<Wheel />} />
              <Route path="/soil" element={<SoilMixing />} />
            </Routes>
            </Suspense>
          </MainLayout>
          <NewsWindow />
          <AdBanner />
        </BrowserRouter>
        <Toast />
      </AgeGate>
    </CloudGate>
    </LazyMotion>
  );
}

export default App;