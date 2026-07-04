// src/pages/Profile.tsx

import { useGameStore } from '../store/gameStore';
import { Card, TabBar } from '../components/UI';

export const Profile = () => {
  const { profile, season, day } = useGameStore();

  // Получаем данные пользователя из Telegram
  const tgUser = (window as any).Telegram?.WebApp?.initDataUnsafe?.user;
  const userName = tgUser?.first_name || tgUser?.username || 'Игрок';
  const userInitial = userName[0]?.toUpperCase() || '?';

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-green-700 mb-6">👤 Профиль</h1>

        <div className="flex flex-col items-center mb-6">
          <div className="w-24 h-24 rounded-full bg-green-200 flex items-center justify-center text-4xl text-green-800 font-bold border-4 border-green-400">
            {userInitial}
          </div>
          <p className="text-xl font-semibold text-gray-800 mt-2">{userName}</p>
          <p className="text-sm text-gray-500">садовод</p>
        </div>

        <Card className="space-y-3">
          <div className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="text-gray-600">🏅 Уровень</span>
            <span className="font-bold text-lg">{profile.level}</span>
          </div>
          <div className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="text-gray-600">⭐ Опыт</span>
            <span className="font-bold">{profile.experience}</span>
          </div>
          <div className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="text-gray-600">💰 Монет</span>
            <span className="font-bold text-green-600">{profile.coins}</span>
          </div>
          <div className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="text-gray-600">🌾 Урожаев</span>
            <span className="font-bold">{profile.totalHarvests}</span>
          </div>
          {/* НОВОЕ: сезон и день */}
          <div className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="text-gray-600">🌤️ Сезон</span>
            <span className="font-bold capitalize">{season}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-600">📅 День</span>
            <span className="font-bold">{day}</span>
          </div>
        </Card>
      </div>
      <TabBar />
    </div>
  );
};

export default Profile;