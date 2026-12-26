import { useGameStore } from '../../store/gameStore';
import { SEASON_BONUS, SEASON_DEMAND, SEASON_NAMES, SEASONS, VARIETY_NAMES } from '../../data/seasons';
import { DAY_DURATION_SECONDS } from '../../utils/constants';
import { formatMinutes } from '../../utils/growthTime';
import { getDaysToNextSeason, getTomorrowWeather, getWeather } from '../../utils/weather';
import { Icon } from '../UI';

/** Погода сегодня и завтра, сезон и урожай, который сейчас дороже */
export const WeatherCard = () => {
  const season = useGameStore((s) => s.season);
  const day = useGameStore((s) => s.day);
  const weather = getWeather(season, day);
  const tomorrow = getTomorrowWeather(season, day);
  const nextSeason = SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length];
  const minutes = getDaysToNextSeason(day) * (DAY_DURATION_SECONDS / 60);

  return (
    <section aria-label="Погода и сезон" className="mt-3 rounded-xl bg-white dark:bg-surface-800 shadow-card p-3">
      <div className="flex items-center gap-3">
        <span className="tile w-16 h-16"><Icon name={weather.icon} size="xl" /></span>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-surface-800 dark:text-surface-100">{weather.name}</p>
          <p className="text-xs text-surface-600 dark:text-surface-300">{weather.hint}</p>
        </div>
        <div className="shrink-0 text-center text-xs text-surface-600 dark:text-surface-300">
          Завтра
          <span className="flex flex-col items-center"><Icon name={tomorrow.icon} size="md" />{tomorrow.name}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-surface-100 dark:border-surface-700 text-xs text-surface-600 dark:text-surface-300">
        <Icon name={`season.${season}`} size="sm" />
        <p>
          {SEASON_NAMES[season]}: {SEASON_DEMAND[season].map((v) => VARIETY_NAMES[v]).join(' и ')} дороже на {Math.round((SEASON_BONUS - 1) * 100)}%.{' '}
          {SEASON_NAMES[nextSeason]} примерно через {formatMinutes(minutes)}
        </p>
      </div>
    </section>
  );
};
