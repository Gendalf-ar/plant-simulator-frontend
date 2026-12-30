// src/pages/DailyRewards.tsx

import { useSearchParams } from 'react-router-dom';
import { m as motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { Card, Button, TabBar, Icon } from '../components/UI';
import { OrderList } from '../components/UI/OrderList';
import { FriendList } from '../components/UI/FriendList';
import { AlbumLink } from '../components/Rewards/AlbumLink';
import { MasteryLink } from '../components/Rewards/MasteryLink';
import { GamesLink } from '../components/Games/GamesLink';
import { EventLink } from '../components/Rewards/EventLink';
import { HolidayCard } from '../components/Rewards/HolidayCard';
import { CalendarCard } from '../components/Rewards/CalendarCard';
import { WheelLink } from '../components/Wheel/WheelLink';
import { RarityLink } from '../components/Rarity/RarityLink';
import { ContestLink } from '../components/Contest/ContestLink';
import { ChannelTasks } from '../components/UI/ChannelTasks';
import { ReadyRewards } from '../components/Rewards/ReadyRewards';
import { getRewardAnchor, useReadyRewards } from '../hooks/useReadyRewards';
import type { RewardTab } from '../hooks/useReadyRewards';
import type { Achievement } from '../types/game';
import { useNotification } from '../hooks/useNotification';

const canClaim = (ach: Achievement) => ach.completed && !ach.claimed;

export const DailyRewards = () => {
  const {
    dailyQuests,
    claimQuestReward,
    achievements,
    claimAchievement,
  } = useGameStore();

  const { success, error } = useNotification();
  // Вкладка хранится в адресе, чтобы на заказы можно было перейти из сада
  const [params, setParams] = useSearchParams();
  const activeTab = (params.get('tab') as RewardTab | null) ?? 'rewards';
  const setActiveTab = (tab: RewardTab) => setParams({ tab }, { replace: true });
  const ready = useReadyRewards();
  const countReady = (tab: RewardTab) => ready.filter((reward) => reward.tab === tab).reduce((sum, { count }) => sum + count, 0);

  const handleClaimQuest = (questId: string) => {
    const successClaim = claimQuestReward(questId);
    if (successClaim) {
      success('Награда за задание получена!');
    } else {
      error('Не удалось получить награду');
    }
  };

  const handleClaimAchievement = (id: string) => {
    const successClaim = claimAchievement(id);
    if (successClaim) {
      success('Награда за достижение получена!');
    } else {
      error('Не удалось получить награду');
    }
  };

  const tabs: { key: RewardTab; label: string; icon: string }[] = [
    { key: 'rewards', label: 'Награды', icon: 'nav.rewards' },
    { key: 'orders', label: 'Заказы', icon: 'status.quest' },
    { key: 'friends', label: 'Друзья', icon: 'nav.profile' },
    { key: 'achievements', label: 'Достижения', icon: 'status.quality' },
  ];

  const completed = achievements.filter(a => a.completed);
  const total = achievements.length;
  const progress = total > 0 ? Math.round((completed.length / total) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 mb-4"
        >
          <Icon name="nav.rewards" size="lg" />
          <h1 className="page-title">Награды</h1>
        </motion.div>

        <div className="chip-row mb-4">
          {tabs.map((tab) => (
            <motion.button
              key={tab.key}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab(tab.key)}
              className={`chip ${
                activeTab === tab.key
                  ? 'chip-active'
                  : ''
              } ${countReady(tab.key) > 0 ? 'reward-ready' : ''}`}
            >
              <span className="flex items-center gap-1">
                <Icon name={tab.icon as any} size="sm" />
                {tab.label}{countReady(tab.key) > 0 && `: ${countReady(tab.key)}`}
              </span>
            </motion.button>
          ))}
        </div>

        <ReadyRewards rewards={ready} onTab={setActiveTab} />

        <AnimatePresence mode="wait">
          {activeTab === 'rewards' && (
            <motion.div
              key="rewards"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div id={getRewardAnchor('channel')}><ChannelTasks /></div>
              <div id={getRewardAnchor('holiday')}><HolidayCard /></div>
              <EventLink className="mb-4" />
              <GamesLink className="mb-4" />
              <RarityLink />
              <MasteryLink />
              <WheelLink />
              <div id={getRewardAnchor('calendar')}><CalendarCard /></div>
              <AlbumLink />
              <ContestLink />

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                id={getRewardAnchor('quests')}
              >
                <Card>
                  <h2 className="font-semibold text-surface-800 mb-3 flex items-center gap-2">
                    <Icon name="status.quest" size="sm" /> Задания на сегодня
                  </h2>
                  {dailyQuests.length === 0 ? (
                    <p className="text-sm text-surface-400 text-center py-4">
                      Все задания на сегодня выполнены. Новые появятся завтра.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <AnimatePresence>
                        {dailyQuests.map((quest, index) => (
                          <motion.div
                            key={quest.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="border-b border-surface-100 dark:border-surface-700 pb-2 last:border-0"
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-sm font-medium text-surface-700 dark:text-surface-200">
                                {quest.description}
                              </span>
                              <span className="text-xs text-surface-400">
                                {quest.current}/{quest.target}
                              </span>
                            </div>
                            <div className="meter w-full h-2 mt-1">
                              <motion.div
                                className="bg-primary-500 transition-all"
                                style={{ width: `${Math.min(100, (quest.current / quest.target) * 100)}%` }}
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, (quest.current / quest.target) * 100)}%` }}
                                transition={{ duration: 0.5 }}
                              />
                            </div>
                            <div className="flex justify-between items-center mt-1">
                              <span className="text-xs text-surface-500">
                                <Icon name="common.coins" size="sm" /> +{quest.reward.coins}{' '}
                                <Icon name="status.quality" size="sm" /> +{quest.reward.exp}
                              </span>
                              {quest.completed ? (
                                <motion.div whileTap={{ scale: 0.9 }}>
                                  <Button
                                    size="sm"
                                    variant="reward"
                                    onClick={() => handleClaimQuest(quest.id)}
                                  >
                                    Забрать
                                  </Button>
                                </motion.div>
                              ) : (
                                <span className="text-xs text-surface-400">В процессе</span>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </Card>
              </motion.div>
            </motion.div>
          )}

          {activeTab === 'orders' && (
            <motion.div
              key="orders"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <OrderList />
            </motion.div>
          )}

          {activeTab === 'friends' && (
            <motion.div
              key="friends"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <FriendList />
            </motion.div>
          )}

          {activeTab === 'achievements' && (
            <motion.div
              key="achievements"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Card className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-surface-600">Прогресс</span>
                  <span className="text-sm font-medium text-surface-700">
                    {completed.length}/{total}
                  </span>
                </div>
                <div className="meter w-full h-2">
                  <div className="bg-primary-500" style={{ width: `${progress}%` }} />
                </div>
              </Card>

              <div className="space-y-3">
                {/* Готовые к получению – первыми */}
                {[...achievements].sort((a, b) => Number(canClaim(b)) - Number(canClaim(a))).map((ach) => {
                  const isCompleted = ach.completed;
                  const isClaimed = ach.claimed || false;
                  return (
                    <motion.div
                      key={ach.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <Card className={`p-3 border-l-4 ${isCompleted ? 'border-green-500' : 'border-gray-300'}`}>
                        <div className="flex items-center gap-3">
                          <div className="text-2xl">
                            <Icon name={ach.icon as any || 'common.info'} size="lg" />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-surface-800 dark:text-surface-100">
                              {ach.name}
                              {ach.secret && !isCompleted && <Icon name="status.lock" size="sm" className="ml-1" />}
                            </p>
                            <p className="text-xs text-surface-500 dark:text-surface-400">{ach.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="meter w-full h-2 max-w-24">
                                <div
                                  className={`${isCompleted ? 'bg-green-500' : 'bg-primary-500'}`}
                                  style={{ width: `${Math.min(100, (ach.current / ach.condition) * 100)}%` }}
                                />
                              </div>
                              <span className="text-xs text-surface-500">
                                {ach.current.toLocaleString('ru-RU')}/{ach.condition}
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-xs text-surface-400">
                                Награда: {ach.reward.coins} <Icon name="common.coins" size="sm" /> {ach.reward.exp} <Icon name="status.quality" size="sm" />
                              </span>
                              {isCompleted && !isClaimed && (
                                <Button
                                  size="sm"
                                  variant="reward"
                                  onClick={() => handleClaimAchievement(ach.id)}
                                >
                                  Получить
                                </Button>
                              )}
                              {isClaimed && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={true}
                                  className="opacity-50 cursor-not-allowed"
                                >
                                  Получено
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <TabBar />
    </div>
  );
};