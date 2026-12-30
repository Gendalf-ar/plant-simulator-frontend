import { useEffect, useRef, useState } from 'react';
import { m as motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { countAd, getAdImage } from '../../api/adsApi';
import type { Ad } from '../../api/adsApi';
import { openLink } from '../../api/http';
import { useTutorialStep } from '../../hooks/useTutorial';
import { useAdsStore } from '../../store/adsStore';
import { FIRST_AD_MS, finishAd, pickAd, readHistory, rememberShow } from '../../utils/adSchedule';
import { isWindowOpen } from '../../utils/windows';
import { AdCard } from './AdCard';

const CHECK_EVERY_MS = 15_000;
const VISIBLE_MS = 20_000;

/** Всплывающая реклама сверху или снизу экрана. Новичкам во время обучения не показывается */
export const AdBanner = () => {
  const [ad, setAd] = useState<Ad | null>(null);
  const isLearning = useTutorialStep() !== null;
  const isManaging = useLocation().pathname === '/ads';
  const isBlocked = isLearning || isManaging;
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    startedAt.current ??= Date.now();
    void useAdsStore.getState().refresh();
  }, []);

  useEffect(() => {
    if (ad || isBlocked) return;
    let stopped = false;
    const tryShow = async () => {
      const now = Date.now();
      // Открытое окно закрыло бы собой рекламу, а она – помешала бы игроку
      const isReady = () => !stopped && !document.hidden && !isWindowOpen();
      if (now - (startedAt.current ?? now) < FIRST_AD_MS || !isReady()) return;
      const pick = () => {
        const { ads, schedule } = useAdsStore.getState();
        return pickAd(ads, schedule, readHistory(now), now);
      };
      if (!pick()) return;
      // Владелец мог за это время остановить показ, поменять текст или частоту
      await useAdsStore.getState().refresh();
      const next = pick();
      if (!next || !isReady()) return;
      rememberShow(next.id, now);
      setAd(next);
      countAd(next.id, 'show').catch(() => {});
    };
    const timer = setInterval(() => void tryShow(), CHECK_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [ad, isBlocked]);

  useEffect(() => {
    if (!ad) return;
    const timer = setTimeout(() => setAd(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [ad]);

  const handleOpen = () => {
    if (!ad) return;
    openLink(ad.url);
    finishAd(ad.id, Date.now());
    countAd(ad.id, 'click').catch(() => {});
    setAd(null);
  };

  const isTop = ad?.position === 'top';
  return (
    <AnimatePresence>
      {ad && !isBlocked && (
        <motion.div
          key={ad.id}
          initial={{ opacity: 0, y: isTop ? -40 : 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: isTop ? -40 : 40 }}
          transition={{ duration: 0.25 }}
          className={`fixed left-3 right-3 mx-auto max-w-md z-[45] ${isTop ? 'top-[calc(0.75rem+env(safe-area-inset-top))]' : 'bottom-[calc(5.75rem+env(safe-area-inset-bottom))]'}`}
        >
          <AdCard ad={ad} image={getAdImage(ad)} onOpen={handleOpen} onClose={() => setAd(null)} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
