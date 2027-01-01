import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { SEASON_BONUS, SEASON_DAYS, SEASON_DEMAND, SEASON_NAMES, SEASONS, VARIETY_NAMES } from '../../data/seasons';
import { DAY_MINUTES, getDaysToNextSeason, getStreetTemperature, getTomorrowWeather, getWeather } from '../../utils/weather';
import { getGround, isStormOn, isThreat } from '../../utils/storm';
import { getNow } from '../../utils/clock';
import { formatMinutes } from '../../utils/growthTime';
import { StormCard } from '../Storm/StormCard';
import { Button, Icon } from '../UI';

/** Погода сегодня и завтра и что в какой сезон дороже */
export const WeatherModal = ({ onClose }: { onClose: () => void }) => {
  const season = useGameStore((s) => s.season);
  const day = useGameStore((s) => s.day);
  const weather = getWeather(season, day);
  const tomorrow = getTomorrowWeather(season, day);
  const degrees = Math.round(getStreetTemperature(season, day, new Date(getNow()).getHours()));
  const minutes = getDaysToNextSeason(day) * DAY_MINUTES;
  const storm = useGameStore((s) => s.storm);
  const boxId = useGameStore((s) => s.selectedEquipment.boxId);
  const isStorm = !!storm && isStormOn(storm, getNow()) && isThreat(storm.kind, getGround(boxId));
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
        {/* Пока идёт большая непогода, обычной погоды нет */}
        {!isStorm && <div className="mt-3 flex items-center gap-3">
          <span className="tile h-16 w-16"><Icon name={weather.icon} size="xl" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">{weather.name}, {degrees > 0 ? '+' : degrees < 0 ? '−' : ''}{Math.abs(degrees)}°</p>
            <p className="text-sm text-surface-600 dark:text-surface-300">{weather.hint}</p>
          </div>
        </div>}
        <p className="mt-2 flex items-center gap-1.5 text-sm text-surface-600 dark:text-surface-300">
          Завтра: <Icon name={tomorrow.icon} size="sm" /> {tomorrow.name.toLowerCase()}
        </p>

        <StormCard />

        {season === 'winter' && (
          <p className="mt-3 rounded-xl bg-sky-50 p-3 text-sm text-sky-900 dark:bg-sky-900/30 dark:text-sky-100">
            Горшки с открытого грунта зимуют дома. Теплице нужен обогреватель: без него растения замирают и ждут тепла.
          </p>
        )}

        <h2 className="mt-5 text-xl font-bold">Цены по сезонам</h2>
        <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Урожай в свой сезон продаётся на {percent}% дороже.</p>
        <ul className="mt-3 space-y-2">
          {SEASONS.map((_, i) => {
            const id = SEASONS[(SEASONS.indexOf(season) + i) % SEASONS.length];
            return (
              <li key={id} aria-current={i === 0 || undefined} className={`flex items-center gap-3 rounded-xl p-2.5 ${i === 0 ? 'bg-primary-50 dark:bg-primary-900/30' : ''}`}>
                <Icon name={`season.${id}`} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">{SEASON_NAMES[id]}: {SEASON_DEMAND[id].map((v) => VARIETY_NAMES[v]).join(', ')}</span>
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
