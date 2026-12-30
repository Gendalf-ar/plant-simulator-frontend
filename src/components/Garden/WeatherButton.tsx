import { useGameStore } from '../../store/gameStore';
import { getWeather } from '../../utils/weather';
import { Icon } from '../UI';

/** Значок погоды в верхней строке. Открывает окно с погодой и ценами */
export const WeatherButton = ({ onClick }: { onClick: () => void }) => {
  const weather = getWeather(useGameStore((s) => s.season), useGameStore((s) => s.day));
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${weather.name}. Погода и цены по сезонам`}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-card dark:bg-surface-800"
    >
      <Icon name={weather.icon} size="lg" />
    </button>
  );
};
