import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { MarketDeal, MarketLot, OpenMarket, OwnLot } from '../api/marketApi';
import { CompareLine } from '../components/Shop/CompareLine';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { ImageWithFallback } from '../components/UI/ImageWithFallback';
import { Slider } from '../components/UI/Slider';
import { getEquipmentImage } from '../data/imagePaths';
import { describeProblem, findGear, TRADE_ERRORS } from '../data/market';
import { useNotification } from '../hooks/useNotification';
import { useGameStore } from '../store/gameStore';
import { useMarketStore } from '../store/marketStore';
import type { TradeResult } from '../store/marketStore';
import { getNow } from '../utils/clock';
import { getEquipmentSpecs } from '../utils/equipmentSpecs';
import { formatCoins } from '../utils/formatCoins';
import { formatMinutes } from '../utils/growthTime';

type Tab = 'buy' | 'sell';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';

const Row = ({ itemId, children }: { itemId: string; children: ReactNode }) => (
  <li className="flex gap-3 rounded-xl bg-white p-3 shadow-card dark:bg-surface-800">
    <span className="tile h-16 w-16 shrink-0"><ImageWithFallback src={getEquipmentImage(itemId) ?? ''} fallback={<Icon name="equipment.box" size="lg" />} className="h-12 w-12 object-contain" alt="" /></span>
    <div className="min-w-0 flex-1 text-surface-700 dark:text-surface-200">
      <p className="font-bold text-surface-800 dark:text-surface-100">{findGear(itemId)!.name}</p>
      {children}
    </div>
  </li>
);

const LotRow = ({ lot, full, canTrade, buysLeft, busy, onBuy }: { lot: MarketLot; full: number; canTrade: boolean; buysLeft: number; busy: boolean; onBuy: () => Promise<void> }) => {
  const [confirming, setConfirming] = useState(false);
  const coins = useGameStore((s) => s.profile.coins);
  const level = useGameStore((s) => s.profile.level);
  const problem = level < lot.level ? `С ${lot.level} уровня` : coins < lot.price ? `Не хватает ${formatCoins(Math.ceil(lot.price - coins))}` : buysLeft === 0 ? 'Покупки на сегодня кончились' : null;
  return (
    <Row itemId={lot.itemId}>
      <ul className={`mt-1 flex flex-wrap gap-x-3 ${MUTED}`}>
        {getEquipmentSpecs(findGear(lot.itemId)!).slice(0, 3).map(({ label, value }) => <li key={label}>{label}: {value}</li>)}
      </ul>
      {level >= lot.level && <CompareLine itemId={lot.itemId} />}
      <div className="mt-2 flex flex-wrap items-center gap-2" aria-live="polite">
        {confirming ? (
          <>
            <Button size="sm" variant="success" disabled={busy} onClick={() => void onBuy().then(() => setConfirming(false))}>Купить за {formatCoins(lot.price)}</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Отмена</Button>
          </>
        ) : (
          <>
            <Button size="sm" disabled={busy || !canTrade || problem !== null} ariaLabel={`Купить: ${findGear(lot.itemId)!.name}, ${lot.price} монет`} onClick={() => setConfirming(true)}><Icon name="common.coins" size="sm" /> {formatCoins(lot.price)}</Button>
            <span className={MUTED}>{canTrade && problem ? problem : `в магазине ${formatCoins(full)}`}</span>
          </>
        )}
      </div>
    </Row>
  );
};

const OwnRow = ({ lot, busy, onCancel }: { lot: OwnLot; busy: boolean; onCancel: () => void }) => (
  <Row itemId={lot.itemId}>
    <p className="text-sm">Вы получите <b className="tabular-nums">{formatCoins(lot.price - lot.fee)}</b></p>
    <p className={MUTED}>{lot.isShown ? `На прилавке ещё ${formatMinutes(Math.max(1, (lot.expiresAt - getNow()) / 60_000))}` : 'Появится на прилавке в течение часа'}</p>
    <Button size="sm" variant="outline" className="mt-2" disabled={busy} onClick={onCancel}>Забрать назад</Button>
  </Row>
);

const SellRow = ({ itemId, full, spare, rules, busy, disabled, onSell }: { itemId: string; full: number; spare: number; rules: OpenMarket['rules']; busy: boolean; disabled: boolean; onSell: (percent: number) => Promise<void> }) => {
  const [percent, setPercent] = useState<number | null>(null);
  const price = Math.round((full * (percent ?? 0)) / 100);
  return (
    <Row itemId={itemId}>
      <p className={MUTED}>Свободных: {spare}. В магазине {formatCoins(full)}, магазин примет за {formatCoins(Math.floor(full / 2))}</p>
      {percent === null ? (
        <Button size="sm" className="mt-2" disabled={busy || disabled} onClick={() => setPercent(75)}>Выставить</Button>
      ) : (
        <div className="mt-2">
          <Slider label="Цена" text={formatCoins(price)} value={percent} min={rules.minPercent} max={rules.maxPercent} step={5} disabled={busy} onChange={setPercent} />
          <p className="mt-1 text-sm">Вы получите <b className="tabular-nums">{formatCoins(price - Math.floor(price * rules.feePercent / 100))}</b></p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" variant="success" disabled={busy || disabled} onClick={() => void onSell(percent).then(() => setPercent(null))}>На прилавок</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setPercent(null)}>Отмена</Button>
          </div>
        </div>
      )}
    </Row>
  );
};

const DEAL_NAMES: Record<MarketDeal['kind'], string> = { sold: 'Продано', bought: 'Куплено', returned: 'Вернулось' };

/** Барахолка: игроки продают оборудование друг другу за игровые монеты */
export const Market = () => {
  const { info, failed, busy, refresh, list, buy, cancel } = useMarketStore();
  const inventory = useGameStore((s) => s.inventory);
  const getSpareQuantity = useGameStore((s) => s.getSpareQuantity);
  const { success, error } = useNotification();
  const [tab, setTab] = useState<Tab>('buy');
  useEffect(() => void refresh(), [refresh]);

  const finish = (result: TradeResult, message: string) => (result === 'ok' ? success(message) : error(TRADE_ERRORS[result]));

  const renderMarket = (market: OpenMarket) => {
    const { rules, mine, goods, history, problem, buysLeft } = market;
    const canTrade = problem === null;
    const lots = market.lots.filter((lot) => findGear(lot.itemId));
    const isFull = mine.length >= rules.maxLots;
    const sellable = inventory.filter((item) => goods[item.id] && findGear(item.id) && getSpareQuantity(item.id) > 0);
    return (
      <>
        {market.isTest && <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">Барахолка закрыта для игроков. Вы проверяете её: лоты появляются сразу, а уровень и время в игре для входа не нужны.</p>}
        {problem && <Card><p className="text-sm text-surface-700 dark:text-surface-200">{describeProblem(problem, rules)}</p></Card>}
        <div className="grid grid-cols-2 gap-2">
          {([['buy', 'Прилавок'], ['sell', mine.length ? `Мои лоты: ${mine.length}` : 'Продать']] as const).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} className={`btn rounded-xl px-3 py-2 text-xs ${tab === key ? '' : 'btn-outline'}`} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>

        {tab === 'buy' ? (
          <>
            <p className="text-sm text-surface-700 dark:text-surface-200">Покупок сегодня осталось: {buysLeft}. Купленную вещь можно перепродать через {rules.resaleDays} дней.</p>
            {lots.length > 0 ? (
              <ul className="space-y-3">
                {lots.map((lot) => <LotRow key={lot.id} lot={lot} full={goods[lot.itemId]} canTrade={canTrade} buysLeft={buysLeft} busy={busy} onBuy={async () => { finish(await buy(lot.id), `${findGear(lot.itemId)!.name} уже в инвентаре`); }} />)}
              </ul>
            ) : <Card className="text-center"><p className="text-sm text-surface-600 dark:text-surface-300">Прилавок пуст. Загляните позже.</p></Card>}
          </>
        ) : (
          <>
            <p className="text-sm text-surface-700 dark:text-surface-200">Сбор {rules.feePercent}%. Лот стоит {rules.lotDays} дня, потом вещь вернётся сама. Одновременно можно держать лотов: {rules.maxLots}.</p>
            {mine.length > 0 && (
              <ul className="space-y-3">
                {mine.filter((lot) => findGear(lot.itemId)).map((lot) => <OwnRow key={lot.id} lot={lot} busy={busy} onCancel={() => void cancel(lot.id).then((result) => finish(result, 'Вещь снова у вас'))} />)}
              </ul>
            )}
            <h2 className="font-semibold text-surface-800 dark:text-surface-100">Что можно продать</h2>
            {isFull && <p className="text-sm text-surface-600 dark:text-surface-300">Все места заняты. Дождитесь покупателя или заберите лот назад.</p>}
            {sellable.length > 0 ? (
              <ul className="space-y-3">
                {sellable.map(({ id }) => <SellRow key={id} itemId={id} full={goods[id]} spare={getSpareQuantity(id)} rules={rules} busy={busy} disabled={!canTrade || isFull} onSell={async (percent) => { finish(await list(id, percent), 'Вещь выставлена'); }} />)}
              </ul>
            ) : <Card><p className="text-sm text-surface-600 dark:text-surface-300">Лишнего оборудования нет. Продать можно то, что стоит от 1000 монет и не занято в саду.</p></Card>}
          </>
        )}

        {history.length > 0 && (
          <Card>
            <h2 className="font-semibold text-surface-800 dark:text-surface-100">Последние сделки</h2>
            <ul className="mt-1 text-sm text-surface-700 dark:text-surface-200">
              {history.filter((deal) => findGear(deal.itemId)).map((deal) => (
                <li key={deal.id} className="flex justify-between gap-3 border-b border-surface-100 py-2 last:border-0 dark:border-surface-700">
                  <span className="min-w-0">{DEAL_NAMES[deal.kind]}: {findGear(deal.itemId)!.name}</span>
                  {deal.kind !== 'returned' && <span className="shrink-0 font-bold tabular-nums">{deal.kind === 'sold' ? '+' : '−'}{formatCoins(deal.coins)}</span>}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <div className="flex items-center gap-3">
          <Link to="/" aria-label="Назад в сад" className="tile h-10 w-10 shrink-0"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title min-w-0 flex-1">Барахолка</h1>
        </div>
        {info?.isOpen ? renderMarket(info) : (
          <Card className="text-center">
            <p className="text-sm text-surface-600 dark:text-surface-300">{info ? 'Барахолка скоро откроется.' : failed ? 'Не получилось открыть барахолку.' : 'Открываем барахолку…'}</p>
            {failed && <Button size="sm" className="mt-2" onClick={() => void refresh()}>Повторить</Button>}
          </Card>
        )}
      </div>
      <TabBar />
    </div>
  );
};
