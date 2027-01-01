// src/pages/Profile.tsx

import { useMemo } from 'react';
import { m as motion } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { Card, TabBar, Icon } from '../components/UI';
import { Avatar } from '../components/UI/Avatar';
import { FRAMES } from '../data/rarity';
import { CloudStatusCard } from '../components/UI/CloudStatusCard';
import { getBookStatus, readBook } from '../utils/labStudy';
import { getLevelStart } from '../utils/levels';
import { Link } from 'react-router-dom';
import { useAdsStore } from '../store/adsStore';
import { FeedbackCard } from '../components/UI/FeedbackCard';
import { BetaCard, DevCard } from '../components/UI/TrialCard';
import { CodeCard } from '../components/Rarity/CodeCard';
import { getInitData } from '../api/http';
import { PrivacyCard } from '../components/UI/PrivacyCard';

export const Profile = () => {
  const { profile, season, day, frame, frames, setFrame } = useGameStore();
  const { labBook, labLessons, labNotes } = useGameStore();
  const labRank = useMemo(() => getBookStatus(readBook({ labBook, labLessons, labNotes })).rank, [labBook, labLessons, labNotes]);
  const isOwner = useAdsStore((s) => s.isOwner);

  const tgUser = (window as any).Telegram?.WebApp?.initDataUnsafe?.user;
  const userName = tgUser?.first_name || tgUser?.username || 'Игрок';

  const currentLevel = profile.level;
  const currentExp = profile.experience;
  const levelStart = getLevelStart(currentLevel);
  const levelSize = getLevelStart(currentLevel + 1) - levelStart;
  const progressToNext = Math.min(100, ((currentExp - levelStart) / levelSize) * 100);

  const stats = useMemo(() => [
    { label: 'Уровень', value: profile.level, icon: 'status.quality' },
    { label: 'Опыт', value: profile.experience, icon: 'status.quality' },
    { label: 'Монет', value: profile.coins, icon: 'common.coins' },
    { label: 'Урожаев', value: profile.totalHarvests, icon: 'action.harvest' },
    { label: 'Сезон', value: { spring: 'Весна', summer: 'Лето', autumn: 'Осень', winter: 'Зима' }[season], icon: `season.${season}` },
    { label: 'День', value: day, icon: 'status.calendar' },
  ], [profile, season, day]);

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 mb-6"
        >
          <Icon name="nav.profile" size="lg" />
          <h1 className="page-title">Профиль</h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col items-center mb-6"
        >
          <Avatar name={userName} frame={frame} />
          <p className="text-xl font-semibold text-surface-800 dark:text-surface-100 mt-4">{userName}</p>
          <p className="text-sm text-surface-500 dark:text-surface-400">{labRank?.name ?? 'Садовод'}</p>
          {frames.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {[{ id: null, name: 'Без рамки' }, ...FRAMES.filter((f) => frames.includes(f.id))].map(({ id, name }) => (
                <button key={name} type="button" aria-pressed={frame === id} className={`chip ${frame === id ? 'chip-active' : ''}`} onClick={() => setFrame(id)}>{name}</button>
              ))}
            </div>
          )}
        </motion.div>

        <div className="mb-4 space-y-4">
          <BetaCard />
          <FeedbackCard />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="space-y-1">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + index * 0.05 }}
                className="flex justify-between items-center border-b border-surface-100 dark:border-surface-700 py-2 last:border-0"
              >
                <span className="text-surface-600 dark:text-surface-300 flex items-center gap-2">
                  <Icon name={stat.icon as any} size="sm" />
                  {stat.label}
                </span>
                <span className="font-bold text-surface-800 dark:text-surface-100">
                  {stat.value}
                </span>
              </motion.div>
            ))}
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-4"
        >
          <Card>
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm text-surface-600 dark:text-surface-300">Прогресс до уровня {currentLevel + 1}</span>
              <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
                {Math.round(progressToNext)}%
              </span>
            </div>
            <div className="meter w-full h-2">
              <motion.div
                className="bg-primary-500"
                initial={{ width: 0 }}
                animate={{ width: `${progressToNext}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
            <p className="text-xs text-surface-400 dark:text-surface-500 mt-1">
              {currentExp - levelStart} / {levelSize} опыта до следующего уровня
            </p>
          </Card>
        </motion.div>

        <div className="mt-4 space-y-4">
          <Link to="/help" className="btn btn-secondary text-sm px-4 py-2.5 rounded-2xl w-full">Как играть</Link>
          {isOwner && <Link to="/stats" className="btn text-sm px-4 py-2.5 rounded-2xl w-full">Цифры игры</Link>}
          {isOwner && <Link to="/players" className="btn text-sm px-4 py-2.5 rounded-2xl w-full">Сады игроков</Link>}
          {isOwner && <Link to="/ads" className="btn text-sm px-4 py-2.5 rounded-2xl w-full">Управление рекламой</Link>}
          {isOwner && <Link to="/codes" className="btn text-sm px-4 py-2.5 rounded-2xl w-full">Подарочные коды</Link>}
          {isOwner && <Link to="/market/manage" className="btn text-sm px-4 py-2.5 rounded-2xl w-full">Управление барахолкой</Link>}
          {isOwner && <DevCard />}
          {getInitData() && <CodeCard />}
          <CloudStatusCard />
          <PrivacyCard />
        </div>
      </div>
      <TabBar />
    </div>
  );
};

export default Profile;