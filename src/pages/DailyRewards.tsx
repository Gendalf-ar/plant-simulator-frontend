// src/pages/DailyRewards.tsx

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { Card, Button, TabBar, Icon } from '../components/UI';
import { useNotification } from '../hooks/useNotification';

export const DailyRewards = () => {
  const {
    dailyStreak,
    dailyQuests,
    checkAndClaimDailyReward,
    claimDailyReward,
    claimQuestReward,
    generateDailyQuests,
  } = useGameStore();

  const { success, error } = useNotification();

  const { canClaim, reward } = checkAndClaimDailyReward();

  useEffect(() => {
    if (dailyQuests.length === 0) {
      generateDailyQuests();
    }
  }, [dailyQuests.length, generateDailyQuests]);

  const handleClaimDaily = () => {
    if (canClaim && reward) {
      claimDailyReward();
      success(`🎁 Получено ${reward.coins} монет и ${reward.exp} опыта!`);
    } else {
      error('❌ Награда уже получена сегодня');
    }
  };

  const handleClaimQuest = (questId: string) => {
    const successClaim = claimQuestReward(questId);
    if (successClaim) {
      success('✅ Награда за задание получена!');
    } else {
      error('❌ Не удалось получить награду');
    }
  };

  // Данные для календаря
  const calendarDays = [
    { day: 1, coins: 50, exp: 10 },
    { day: 2, coins: 75, exp: 15 },
    { day: 3, coins: 100, exp: 20 },
    { day: 4, coins: 150, exp: 25 },
    { day: 5, coins: 200, exp: 30, extra: '🌱 Редкое семя' },
    { day: 6, coins: 250, exp: 35 },
    { day: 7, coins: 500, exp: 50, extra: '🏆 Достижение' },
  ];

  return (
    <div className="min-h-screen bg-gradient-green pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        {/* Шапка */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 mb-4"
        >
          <Icon name="nav.rewards" size="lg" />
          <h1 className="text-2xl font-bold text-primary-700">Ежедневные награды</h1>
        </motion.div>

        {/* Карточка стрейка */}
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
                    <Button onClick={handleClaimDaily} variant="primary">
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

        {/* Календарь наград */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="mb-4">
            <h2 className="font-semibold text-surface-800 mb-3 flex items-center gap-2">
              <Icon name="status.calendar" size="sm" /> Календарь наград
            </h2>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, index) => {
                const isActive = day.day <= dailyStreak;
                const isToday = day.day === dailyStreak + 1 && canClaim;
                return (
                  <motion.div
                    key={day.day}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 + index * 0.05 }}
                    className={`text-center p-1 rounded-lg text-xs font-medium transition ${
                      isActive
                        ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                        : isToday
                        ? 'bg-primary-200 dark:bg-primary-800/50 text-primary-800 dark:text-primary-200 ring-2 ring-primary-400'
                        : 'bg-surface-100 dark:bg-surface-700 text-surface-400'
                    }`}
                  >
                    <div className="text-[10px] font-bold">День {day.day}</div>
                    <div className="text-[8px]">
                      {day.coins}💰 {day.exp}⭐
                    </div>
                    {day.extra && (
                      <div className="text-[7px] text-primary-500">{day.extra}</div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </Card>
        </motion.div>

        {/* Задания */}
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
                Задания скоро появятся. Зайдите позже.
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
                      <div className="w-full bg-surface-200 dark:bg-surface-700 rounded-full h-1.5 mt-1">
                        <motion.div
                          className="bg-primary-500 h-1.5 rounded-full transition-all"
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
      </div>
      <TabBar />
    </div>
  );
};