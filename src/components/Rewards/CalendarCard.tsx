import { useState } from 'react';
import { CALENDAR, getCalendarReward, getGiftName } from '../../data/calendar';
import { useNotification } from '../../hooks/useNotification';
import { useNow } from '../../hooks/useNow';
import { useGameStore } from '../../store/gameStore';
import { formatCoins } from '../../utils/formatCoins';
import { Button, Card, Icon } from '../UI';

/** Календарь на 28 подарков. Открывается по одному в день, пропуски ничего не сбрасывают */
export const CalendarCard = () => {
  const { getCalendar, claimDailyReward, calendarClaims } = useGameStore();
  const level = useGameStore((s) => s.profile.level);
  const { success } = useNotification();
  // Чтобы в полночь подарок появился сам
  useNow(30_000);
  const { day, done, canClaim } = getCalendar();
  const [selected, setSelected] = useState<number | null>(null);
  const shown = selected ?? day;
  const { coins, exp, gift } = getCalendarReward(shown, level);

  const handleClaim = () => {
    const giftName = CALENDAR[day - 1].gift && getGiftName(CALENDAR[day - 1].gift!, level);
    const reward = claimDailyReward();
    if (!reward) return;
    setSelected(null);
    success(`Получено: ${reward.coins} монет${giftName ? ` и ${giftName[0].toLowerCase()}${giftName.slice(1)}` : ''}`);
  };

  return (
    <Card className="mb-4 text-surface-800 dark:text-surface-100">
      <h2 className="font-semibold flex items-center gap-2"><Icon name="status.calendar" size="sm" /> Календарь подарков</h2>
      <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">Один подарок в день. Если пропустите день, продолжите с того же места.</p>

      <div className="mt-3 grid grid-cols-7 gap-1">
        {CALENDAR.map((item, index) => {
          const number = index + 1;
          const isDone = number <= done;
          const isToday = canClaim && number === day;
          const look = isToday
            ? 'bg-amber-100 dark:bg-amber-900/40 ring-2 ring-amber-400'
            : isDone ? 'bg-primary-100 dark:bg-primary-900/30' : number % 7 === 0 ? 'bg-amber-50 dark:bg-surface-600' : 'bg-surface-100 dark:bg-surface-700';
          return (
            <button
              key={number}
              type="button"
              aria-pressed={shown === number}
              aria-label={`День ${number}${isDone ? ', получено' : ''}`}
              onClick={() => setSelected(number)}
              className={`flex h-12 flex-col items-center justify-center rounded-lg ${look} ${shown === number && !isToday ? 'outline outline-2 outline-primary-500' : ''}`}
            >
              <span className="text-[11px] font-bold leading-none tabular-nums">{number}</span>
              <Icon name={isDone ? 'common.success' : number % 7 === 0 ? 'ui.rewards' : item.gift ? (item.gift.kind === 'item' ? 'action.fertilize' : 'plant.seed') : 'common.coins'} size="sm" className="mt-1" />
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="flex-1 min-w-0 text-sm">
          <p className="font-bold">День {shown}{canClaim && shown === day ? ', сегодня' : shown <= done ? ', получено' : ''}</p>
          <p className="tabular-nums">{formatCoins(coins)} монет, {exp} опыта</p>
          {gift && <p className="text-primary-700 dark:text-primary-300">{getGiftName(gift, level)}</p>}
        </div>
        {canClaim
          ? <Button variant="success" onClick={handleClaim}>Забрать</Button>
          : <p className="w-28 text-right text-xs text-surface-500 dark:text-surface-400">{calendarClaims % CALENDAR.length === 0 ? 'Завтра начнётся новый календарь' : 'Следующий подарок завтра'}</p>}
      </div>
    </Card>
  );
};
