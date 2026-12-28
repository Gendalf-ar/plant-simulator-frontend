import { useState } from 'react';
import { findDecor } from '../../data/decor';
import { countClaimed, countHolidayGifts, getHoliday, getHolidayReward, HOLIDAY_GIFTS } from '../../data/holiday';
import type { HolidayGift } from '../../data/holiday';
import { useNotification } from '../../hooks/useNotification';
import { useNow } from '../../hooks/useNow';
import { useGameStore } from '../../store/gameStore';
import { formatCoins } from '../../utils/formatCoins';
import { formatDaysLeft } from '../../utils/formatDaysLeft';
import { StrainPicture } from '../Art/StrainPicture';
import { DecorPicture } from '../Decor/DecorPicture';
import { Button, Card, Icon } from '../UI';
import { Avatar } from '../UI/Avatar';

const GiftPicture = ({ gives }: HolidayGift) => {
  const item = gives?.kind === 'decor' && findDecor(gives.id);
  if (item) return <DecorPicture item={item} className="h-10 w-10" />;
  if (gives?.kind === 'frame') return <Avatar name="★" frame={gives.id} className="h-7 w-7 text-xs" />;
  if (gives?.kind === 'seeds' && gives.id) return <StrainPicture strainId={gives.id} className="h-10 w-10" />;
  return <Icon name={gives?.kind === 'seeds' ? 'plant.seed' : gives ? 'action.fertilize' : 'common.coins'} size="lg" />;
};

const formatDate = (index: number) => (index === 0 ? '31 декабря' : `${index} января`);

/** Новогодние подарки. Видны только в праздник */
export const HolidayCard = () => {
  const progress = useGameStore((s) => s.holiday);
  const claim = useGameStore((s) => s.claimHolidayGift);
  const level = useGameStore((s) => s.profile.level);
  const [selected, setSelected] = useState<number | null>(null);
  const { success } = useNotification();
  // Чтобы в полночь подарок появился сам
  useNow(30_000);
  const holiday = getHoliday();
  if (!holiday) return null;

  const claimed = countClaimed(progress);
  const waiting = countHolidayGifts(progress);
  const shown = selected ?? Math.min(claimed, HOLIDAY_GIFTS.length - 1);
  const gift = HOLIDAY_GIFTS[shown];
  const reward = getHolidayReward(gift, level);

  // Подарки открываются по порядку, поэтому кнопка есть только у ближайшего
  const status = shown < claimed ? 'Получено'
    : shown < holiday.opened ? `Сначала заберите за ${formatDate(claimed)}`
    : `Откроется ${formatDate(shown)}`;

  const handleClaim = () => {
    const result = claim();
    if (!result) return;
    setSelected(null);
    success(result.isRepeat || !result.gift.gives
      ? `С Новым годом! Монет: +${formatCoins(result.coins)}`
      : `С Новым годом! ${result.gift.name}. Монет: +${formatCoins(result.coins)}`);
  };

  return (
    <Card className="mb-4 border-2 border-red-300 text-surface-800 dark:border-red-700 dark:text-surface-100">
      <h2 className="font-semibold">Новогодние подарки</h2>
      <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">
        {holiday.opened === 0
          ? 'Первый подарок откроется 31 декабря, потом по одному каждый день до 8 января.'
          : `Новый подарок каждый день до 8 января. Пропущенные ждут вас до 14 января: ${formatDaysLeft(holiday.daysLeft)}.`}
        {' '}За заказы в праздник платят на 25% больше.
      </p>
      <div className="mt-3 grid grid-cols-5 gap-1.5">
        {HOLIDAY_GIFTS.map((item, index) => {
          const isDone = index < claimed;
          const isReady = !isDone && index < holiday.opened;
          return (
            <button
              key={index}
              type="button"
              aria-pressed={shown === index}
              aria-label={`${formatDate(index)}: ${item.name}${isDone ? ', получено' : isReady ? ', можно забрать' : ''}`}
              onClick={() => setSelected(index)}
              className={`relative flex h-16 flex-col items-center justify-between rounded-lg p-1 ${isReady ? 'bg-amber-100 ring-2 ring-amber-400 dark:bg-amber-900/40' : isDone ? 'bg-primary-100 dark:bg-primary-900/30' : 'bg-surface-100 dark:bg-surface-700'} ${shown === index ? 'outline outline-2 outline-primary-500' : ''}`}
            >
              <span className={`flex h-10 items-center ${isDone ? 'opacity-50' : ''}`}><GiftPicture {...item} /></span>
              <span className="text-[11px] font-bold leading-none tabular-nums">{index === 0 ? '31' : index}</span>
              {isDone && <Icon name="common.success" size="sm" className="absolute right-0.5 top-0.5" />}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-bold">{gift.name}</p>
          <p className="tabular-nums text-surface-600 dark:text-surface-300">{formatDate(shown)}: {gift.gives && 'ещё '}{formatCoins(reward.coins)} монет, {reward.exp} опыта</p>
        </div>
        {waiting > 0 && shown === claimed
          ? <Button variant="reward" onClick={handleClaim}>Забрать{waiting > 1 && `: ${waiting}`}</Button>
          : <p className="w-24 text-right text-xs text-surface-500 dark:text-surface-300">{claimed === HOLIDAY_GIFTS.length ? 'Все подарки ваши' : status}</p>}
      </div>
    </Card>
  );
};
