// src/pages/DailyRewards.tsx

import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { Card, Button, TabBar, Icon } from '../components/UI';

export const DailyRewards = () => {
  const {
    dailyStreak,
    dailyQuests,
    checkAndClaimDailyReward,
    claimDailyReward,
    claimQuestReward,
    generateDailyQuests,
  } = useGameStore();

  const { canClaim, reward } = checkAndClaimDailyReward();

  useEffect(() => {
    if (dailyQuests.length === 0) {
      generateDailyQuests();
    }
  }, [dailyQuests.length, generateDailyQuests]);

  const handleClaimDaily = () => {
    claimDailyReward();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-green-700 mb-4">
          <Icon name="nav.rewards" size="lg" className="mr-2" /> Ежедневные награды
        </h1>

        <Card className="mb-4">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-gray-600">Дней подряд</p>
              <p className="text-3xl font-bold text-green-700">
                <Icon name="status.streak" size="lg" /> {dailyStreak}
              </p>
            </div>
            {canClaim ? (
              <Button onClick={handleClaimDaily} variant="primary">
                Забрать награду
              </Button>
            ) : (
              <p className="text-sm text-gray-500">Награда уже получена сегодня</p>
            )}
          </div>
          {reward && canClaim && (
            <div className="mt-2 text-sm text-gray-600">
              <p>
                <Icon name="common.coins" size="sm" /> +{reward.coins} монет, <Icon name="status.quality" size="sm" /> +{reward.exp} опыта
              </p>
              {reward.extra && <p className="text-green-600 font-medium"><Icon name="plant.seed" size="sm" /> {reward.extra}</p>}
            </div>
          )}
        </Card>

        <Card className="mb-4">
          <h2 className="font-semibold text-gray-800 mb-2">
            <Icon name="status.calendar" size="sm" /> Календарь наград
          </h2>
          <div className="grid grid-cols-7 gap-1">
            {[1,2,3,4,5,6,7].map((day) => {
              const isActive = day <= dailyStreak;
              let label = '';
              if (day === 1) label = '50💰';
              else if (day === 2) label = '75💰';
              else if (day === 3) label = '100💰';
              else if (day === 4) label = '150💰';
              else if (day === 5) label = '200💰+🌱';
              else if (day === 6) label = '250💰';
              else if (day >= 7) label = '500💰🏆';
              return (
                <div
                  key={day}
                  className={`text-center p-1 rounded text-xs font-medium ${
                    isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  <div>День {day}</div>
                  <div className="text-[10px]">{label}</div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-gray-800 mb-2">
            <Icon name="status.quest" size="sm" /> Задания на сегодня
          </h2>
          {dailyQuests.length === 0 ? (
            <p className="text-sm text-gray-500">Задания скоро появятся. Зайдите позже.</p>
          ) : (
            <div className="space-y-3">
              {dailyQuests.map((quest) => (
                <div key={quest.id} className="border-b border-gray-100 pb-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">{quest.description}</span>
                    <span className="text-xs text-gray-500">
                      {quest.current}/{quest.target}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                    <div
                      className="bg-green-500 h-2 rounded-full transition-all"
                      style={{ width: `${Math.min(100, (quest.current / quest.target) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-xs text-gray-500">
                      <Icon name="common.coins" size="sm" /> +{quest.reward.coins} <Icon name="status.quality" size="sm" /> +{quest.reward.exp}
                    </span>
                    {quest.completed ? (
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => claimQuestReward(quest.id)}
                      >
                        Забрать
                      </Button>
                    ) : (
                      <span className="text-xs text-gray-400">В процессе</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      <TabBar />
    </div>
  );
};