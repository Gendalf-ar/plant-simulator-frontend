// src/pages/DailyRewards.tsx

import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { Card, Button, TabBar, Icon } from '../components/UI';
import { OrderList } from '../components/UI/OrderList';
import { FriendList } from '../components/UI/FriendList';
import { ContestLink } from '../components/Contest/ContestLink';
import { ChannelTasks } from '../components/UI/ChannelTasks';
import { useNewGifts } from '../store/friendsStore';
import { isOrderDone } from '../data/orders';
import { useNotification } from '../hooks/useNotification';

type Tab = 'orders' | 'friends' | 'rewards' | 'achievements';

export const DailyRewards = () => {
  const {
    getCurrentStreak,
    dailyQuests,
    checkAndClaimDailyReward,
    claimDailyReward,
    claimQuestReward,
    achievements,
    claimAchievement,
    orders,
  } = useGameStore();

  const { success, error } = useNotification();
  // Вкладка хранится в адресе, чтобы на заказы можно было перейти из сада
  const [params, setParams] = useSearchParams();
  const activeTab = (params.get('tab') as Tab | null) ?? 'rewards';
  const setActiveTab = (tab: Tab) => setParams({ tab }, { replace: true });
  const readyOrders = orders.filter(isOrderDone).length;
  const newGifts = useNewGifts().length;

  const { canClaim, reward } = checkAndClaimDailyReward();
  const dailyStreak = getCurrentStreak();

  const handleClaimDaily = () => {
    if (canClaim && reward) {
      claimDailyReward();
      success(`Получено ${reward.coins} монет и ${reward.exp} опыта!`);
    } else {
      error('Награда уже получена сегодня');
    }
  };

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

  const calendarDays = [
    { day: 1, coins: 50, exp: 10 },
    { day: 2, coins: 75, exp: 15 },
    { day: 3, coins: 100, exp: 20 },
    { day: 4, coins: 150, exp: 25 },
    { day: 5, coins: 200, exp: 30, extra: 'Редкое семя' },
    { day: 6, coins: 250, exp: 35 },
    { day: 7, coins: 500, exp: 50, extra: 'Достижение' },
  ];

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'rewards', label: 'Награды', icon: 'nav.rewards' },
    { key: 'orders', label: readyOrders > 0 ? `Заказы: ${readyOrders}` : 'Заказы', icon: 'status.quest' },
    { key: 'friends', label: newGifts > 0 ? `Друзья: ${newGifts}` : 'Друзья', icon: 'nav.profile' },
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
              }`}
            >
              <span className="flex items-center gap-1">
                <Icon name={tab.icon as any} size="sm" />
                {tab.label}
              </span>
            </motion.button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'rewards' && (
            <motion.div
              key="rewards"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 }}
              >
                <Card className="mb-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-surface-500">Дней подряд</p>
                      <p className="text-3xl font-bold text-primary-600">
                        <Icon name="status.streak" size="lg" className="mr-1" />
                        {dailyStreak}
                      </p>
                    </div>
                    <div>
                      {canClaim ? (
                        <motion.div whileTap={{ scale: 0.9 }}>
                          <Button onClick={handleClaimDaily} variant="success">
                            Забрать награду
                          </Button>
                        </motion.div>
                      ) : (
                        <p className="text-sm text-surface-400">Награда получена сегодня</p>
                      )}
                    </div>
                  </div>
                  {reward && canClaim && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2 text-sm text-surface-600"
                    >
                      <p>
                        <Icon name="common.coins" size="sm" /> +{reward.coins} монет,{' '}
                        <Icon name="status.quality" size="sm" /> +{reward.exp} опыта
                      </p>
                      {reward.extra && (
                        <p className="text-primary-600 font-medium">
                          <Icon name="plant.seed" size="sm" /> {reward.extra}
                        </p>
                      )}
                    </motion.div>
                  )}
                </Card>
              </motion.div>

              <ContestLink />
              <ChannelTasks />

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card className="mb-4">
                  <h2 className="font-semibold text-surface-800 mb-3 flex items-center gap-2">
                    <Icon name="status.calendar" size="sm" /> Календарь наград
                  </h2>
                  <div className="grid grid-cols-4 gap-2">
                    {calendarDays.map((day, index) => {
                      const isActive = day.day <= dailyStreak;
                      const isToday = day.day === dailyStreak + 1 && canClaim;
                      return (
                        <motion.div
                          key={day.day}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.3 + index * 0.05 }}
                          className={`flex flex-col items-center text-center px-1 py-2 rounded-xl text-xs font-medium transition ${day.day === 7 ? 'col-span-2' : ''} ${
                            isActive
                              ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                              : isToday
                              ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400'
                              : 'bg-surface-100 dark:bg-surface-700 text-surface-500 dark:text-surface-300'
                          }`}
                        >
                          <div className="text-[11px] font-bold">День {day.day}</div>
                          <Icon name={isActive ? 'common.success' : day.extra ? 'ui.rewards' : 'common.coins'} size="lg" className="my-1" />
                          <div className="text-xs font-bold tabular-nums">+{day.coins}</div>
                          <div className="text-[10px]">{day.exp} опыта</div>
                          {day.extra && (
                            <div className="text-[10px] leading-tight font-bold text-primary-700 dark:text-primary-300">{day.extra}</div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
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
                                    variant="success"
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
                {achievements.map((ach) => {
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
                                  variant="success"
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