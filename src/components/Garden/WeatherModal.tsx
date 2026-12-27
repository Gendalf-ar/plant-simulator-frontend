import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { SEASON_BONUS, SEASON_DAYS, SEASON_DEMAND, SEASON_NAMES, SEASONS, VARIETY_NAMES } from '../../data/seasons';
import { DAY_MINUTES, getDaysToNextSeason, getTomorrowWeather, getWeather } from '../../utils/weather';
import { formatMinutes } from '../../utils/growthTime';
import { Button, Icon } from '../UI';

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

/** Погода сегодня и завтра и что в какой сезон дороже */
export const WeatherModal = ({ onClose }: { onClose: () => void }) => {
  const season = useGameStore((s) => s.season);
  const day = useGameStore((s) => s.day);
  const weather = getWeather(season, day);
  const tomorrow = getTomorrowWeather(season, day);
  const minutes = getDaysToNextSeason(day) * DAY_MINUTES;
  const percent = Math.round((SEASON_BONUS - 1) * 100);

  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Погода и цены" onClick={onClose}>
      <div className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 text-surface-800 shadow-2xl dark:bg-surface-800 dark:text-surface-100" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold">Погода</h2>
        <div className="mt-3 flex items-center gap-3">
          <span className="tile h-16 w-16"><Icon name={weather.icon} size="xl" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">{weather.name}</p>
            <p className="text-sm text-surface-600 dark:text-surface-300">{weather.hint}</p>
          </div>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-surface-600 dark:text-surface-300">
          Завтра: <Icon name={tomorrow.icon} size="sm" /> {tomorrow.name.toLowerCase()}
        </p>

        <h2 className="mt-5 text-xl font-bold">Цены по сезонам</h2>
        <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Урожай в свой сезон продаётся на {percent}% дороже.</p>
        <ul className="mt-3 space-y-2">
          {SEASONS.map((_, i) => {
            const id = SEASONS[(SEASONS.indexOf(season) + i) % SEASONS.length];
            return (
              <li key={id} aria-current={i === 0 || undefined} className={`flex items-center gap-3 rounded-xl p-2.5 ${i === 0 ? 'bg-primary-50 dark:bg-primary-900/30' : ''}`}>
                <Icon name={`season.${id}`} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">{SEASON_NAMES[id]}: {SEASON_DEMAND[id].map((v) => VARIETY_NAMES[v]).join(' и ')}</span>
                  <span className="block text-xs text-surface-600 dark:text-surface-300">
                    {i === 0 ? `Сейчас, ещё примерно ${formatMinutes(minutes)}` : `Примерно через ${formatMinutes(minutes + (i - 1) * SEASON_DAYS * DAY_MINUTES)}`}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        <Button className="mt-4 w-full" onClick={onClose}>Понятно</Button>
      </div>
    </div>
  );
};
