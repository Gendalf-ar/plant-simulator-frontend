import { useState } from 'react';
import type { ReactNode } from 'react';
import type { MarketLot } from '../../api/marketApi';
import { useGameStore } from '../../store/gameStore';
import { formatCoins } from '../../utils/formatCoins';
import { Button, Icon } from '../UI';
import { Slider } from '../UI/Slider';

export const MUTED = 'text-xs text-surface-500 dark:text-surface-400';

export const LotCard = ({ picture, title, children }: { picture: ReactNode; title: string; children: ReactNode }) => (
  <li className="flex gap-3 rounded-xl bg-white p-3 shadow-card dark:bg-surface-800">
    <span className="tile h-16 w-16 shrink-0">{picture}</span>
    <div className="min-w-0 flex-1 text-surface-700 dark:text-surface-200">
      <p className="break-words font-bold text-surface-800 dark:text-surface-100">{title}</p>
      {children}
    </div>
  </li>
);

interface BuyProps {
  lot: MarketLot;
  title: string;
  /** С чем сравнить цену */
  hint: string;
  /** Что ещё мешает купить */
  obstacle?: string | null;
  canTrade: boolean;
  buysLeft: number;
  busy: boolean;
  onBuy: () => Promise<void>;
}

/** Покупка в два нажатия */
export const BuyButtons = ({ lot, title, hint, obstacle, canTrade, buysLeft, busy, onBuy }: BuyProps) => {
  const [confirming, setConfirming] = useState(false);
  const { coins, level } = useGameStore((s) => s.profile);
  const problem = level < lot.level ? `С ${lot.level} уровня`
    : obstacle ?? (coins < lot.price ? `Не хватает ${formatCoins(Math.ceil(lot.price - coins))}` : buysLeft === 0 ? 'Покупки на сегодня кончились' : null);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2" aria-live="polite">
      {confirming ? (
        <>
          <Button size="sm" variant="success" disabled={busy} onClick={() => void onBuy().then(() => setConfirming(false))}>Купить за {formatCoins(lot.price)}</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Отмена</Button>
        </>
      ) : (
        <>
          <Button size="sm" disabled={busy || !canTrade || problem !== null} ariaLabel={`Купить: ${title}, ${lot.price} монет`} onClick={() => setConfirming(true)}><Icon name="common.coins" size="sm" /> {formatCoins(lot.price)}</Button>
          <span className={MUTED}>{canTrade && problem ? problem : hint}</span>
        </>
      )}
    </div>
  );
};

interface SellProps {
  /** Цена при 100% */
  full: number;
  min: number;
  max: number;
  step: number;
  start: number;
  feePercent: number;
  busy: boolean;
  disabled: boolean;
  onSell: (percent: number) => Promise<void>;
}

/** Выбор цены и отправка на прилавок */
export const SellForm = ({ full, min, max, step, start, feePercent, busy, disabled, onSell }: SellProps) => {
  const [percent, setPercent] = useState<number | null>(null);
  if (percent === null) return <Button size="sm" className="mt-2" disabled={busy || disabled} onClick={() => setPercent(start)}>Выставить</Button>;
  const price = Math.round((full * percent) / 100);
  return (
    <div className="mt-2">
      <Slider label="Цена" text={formatCoins(price)} value={percent} min={min} max={max} step={step} disabled={busy} onChange={setPercent} />
      <p className="mt-1 text-sm">Вы получите <b className="tabular-nums">{formatCoins(price - Math.floor(price * feePercent / 100))}</b></p>
      <div className="mt-2 flex gap-2">
        <Button size="sm" variant="success" disabled={busy || disabled} onClick={() => void onSell(percent).then(() => setPercent(null))}>На прилавок</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => setPercent(null)}>Отмена</Button>
      </div>
    </div>
  );
};
