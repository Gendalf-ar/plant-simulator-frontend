import { useTelegram } from '../../hooks/useTelegram';

export const Header = () => {
  const { user } = useTelegram();

  return (
    <div className="flex items-center justify-between mb-6">
      <h1 className="text-2xl font-bold text-green-800">🌱 Сад</h1>
      {user && (
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600">
            {user.first_name || 'Игрок'}
          </span>
          <div className="w-8 h-8 rounded-full bg-green-200 flex items-center justify-center text-green-800 font-bold">
            {user.first_name?.[0] || '?'}
          </div>
        </div>
      )}
    </div>
  );
};