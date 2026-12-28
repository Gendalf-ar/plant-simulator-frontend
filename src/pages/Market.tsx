import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MarketDeal, MarketLot, OpenMarket, OwnLot } from '../api/marketApi';
import { StrainPicture } from '../components/Art/StrainPicture';
import { BuyButtons, LotCard, MUTED, SellForm } from '../components/Market/LotCard';
import { SeedLot, SellSeeds } from '../components/Market/SeedLots';
import { CompareLine } from '../components/Shop/CompareLine';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { ImageWithFallback } from '../components/UI/ImageWithFallback';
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
type Kind = 'all' | 'gear' | 'seeds';
const getName = ({ itemId, name }: { itemId: string; name?: string }) => (name ? `семена «${name}»` : findGear(itemId)?.name);

const GearPicture = ({ itemId }: { itemId: string }) => (
  <ImageWithFallback src={getEquipmentImage(itemId) ?? ''} fallback={<Icon name="equipment.box" size="lg" />} className="h-12 w-12 object-contain" alt="" />
);

const GearLot = ({ lot, full, canTrade, buysLeft, busy, onBuy }: { lot: MarketLot; full: number; canTrade: boolean; buysLeft: number; busy: boolean; onBuy: () => Promise<void> }) => {
  const level = useGameStore((s) => s.profile.level);
  const gear = findGear(lot.itemId)!;
  return (
    <LotCard picture={<GearPicture itemId={lot.itemId} />} title={gear.name}>
      <ul className={`mt-1 flex flex-wrap gap-x-3 ${MUTED}`}>
        {getEquipmentSpecs(gear).slice(0, 3).map(({ label, value }) => <li key={label}>{label}: {value}</li>)}
      </ul>
      {level >= lot.level && <CompareLine itemId={lot.itemId} />}
      <BuyButtons lot={lot} title={gear.name} hint={`в магазине ${formatCoins(full)}`} canTrade={canTrade} buysLeft={buysLeft} busy={busy} onBuy={onBuy} />
    </LotCard>
  );
};

const OwnRow = ({ lot, busy, onCancel }: { lot: OwnLot; busy: boolean; onCancel: () => void }) => (
  <LotCard picture={lot.name ? <StrainPicture strainId={lot.itemId} className="h-12 w-12" /> : <GearPicture itemId={lot.itemId} />} title={lot.name ? `Семена «${lot.name}»` : getName(lot)!}>
    <p className="text-sm">Вы получите <b className="tabular-nums">{formatCoins(lot.price - lot.fee)}</b></p>
    <p className={MUTED}>{lot.isShown ? `На прилавке ещё ${formatMinutes(Math.max(1, (lot.expiresAt - getNow()) / 60_000))}` : 'Появится на прилавке в течение часа'}</p>
    <Button size="sm" variant="outline" className="mt-2" disabled={busy} onClick={onCancel}>Забрать назад</Button>
  </LotCard>
);

const DEAL_NAMES: Record<MarketDeal['kind'], string> = { sold: 'Продано', bought: 'Куплено', returned: 'Вернулось' };

/** Барахолка: игроки продают оборудование и семена своих сортов друг другу за игровые монеты */
export const Market = () => {
  const { info, failed, busy, refresh, list, listSeeds, complain, buy, cancel } = useMarketStore();
  const inventory = useGameStore((s) => s.inventory);
  const getSpareQuantity = useGameStore((s) => s.getSpareQuantity);
  const { success, error } = useNotification();
  const [tab, setTab] = useState<Tab>('buy');
  const [kind, setKind] = useState<Kind>('all');
  useEffect(() => void refresh(), [refresh]);

  const finish = (result: TradeResult, message: string) => (result === 'ok' ? success(message) : error(TRADE_ERRORS[result]));

  const renderMarket = (market: OpenMarket) => {
    const { rules, mine, goods, history, problem, buysLeft } = market;
    const canTrade = problem === null;
    const known = market.lots.filter((lot) => lot.strain || findGear(lot.itemId));
    const seedCount = known.filter((lot) => lot.strain).length;
    // Последний пакет семян могли купить, пока открыт их список
    const filter = seedCount > 0 && seedCount < known.length ? kind : 'all';
    const lots = known.filter((lot) => filter === 'all' || (filter === 'seeds') === Boolean(lot.strain));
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
            <p className="text-sm text-surface-700 dark:text-surface-200">Покупок сегодня осталось: {buysLeft}. Купленную вещь можно перепродать через {rules.resaleDays} дней.{market.canTradeSeeds && ' Купленные семена перепродать нельзя, но можно вывести от них свой сорт и продавать его.'}</p>
            {seedCount > 0 && seedCount < known.length && (
              <div className="flex flex-wrap gap-2">
                {([['all', 'Всё'], ['gear', 'Оборудование'], ['seeds', 'Семена']] as const).map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={filter === key} className={`chip ${filter === key ? 'chip-active' : ''}`} onClick={() => setKind(key)}>{label}</button>
                ))}
              </div>
            )}
            {lots.length > 0 ? (
              <ul className="space-y-3">
                {lots.map((lot) => lot.strain ? (
                  <SeedLot key={lot.id} lot={lot} strain={lot.strain} pack={rules.pack} canTrade={canTrade} buysLeft={buysLeft} busy={busy}
                    onBuy={async () => { finish(await buy(lot.id), `Семена «${lot.strain!.name}» уже в инвентаре, карточка сорта – в банке семян`); }}
                    onComplain={() => void complain(lot.id).then((result) => finish(result, 'Жалоба отправлена, сорт скрыт'))} />
                ) : <GearLot key={lot.id} lot={lot} full={goods[lot.itemId]} canTrade={canTrade} buysLeft={buysLeft} busy={busy} onBuy={async () => { finish(await buy(lot.id), `${findGear(lot.itemId)!.name} уже в инвентаре`); }} />)}
              </ul>
            ) : <Card className="text-center"><p className="text-sm text-surface-600 dark:text-surface-300">Прилавок пуст. Загляните позже.</p></Card>}
          </>
        ) : (
          <>
            <p className="text-sm text-surface-700 dark:text-surface-200">Сбор {rules.feePercent}%. Лот стоит {rules.lotDays} дня, потом вещь вернётся сама. Одновременно можно держать лотов: {rules.maxLots}.</p>
            {mine.length > 0 && (
              <ul className="space-y-3">
                {mine.filter(getName).map((lot) => <OwnRow key={lot.id} lot={lot} busy={busy} onCancel={() => void cancel(lot.id).then((result) => finish(result, 'Вещь снова у вас'))} />)}
              </ul>
            )}
            {isFull && <p className="text-sm text-surface-600 dark:text-surface-300">Все места заняты. Дождитесь покупателя или заберите лот назад.</p>}
            {market.canTradeSeeds && <SellSeeds rules={rules} busy={busy} disabled={!canTrade || isFull} onSell={async (own, percent) => { finish(await listSeeds(own.id, percent), `Семена «${own.name}» выставлены`); }} />}
            <h2 className="font-semibold text-surface-800 dark:text-surface-100">Оборудование</h2>
            {sellable.length > 0 ? (
              <ul className="space-y-3">
                {sellable.map(({ id }) => (
                  <LotCard key={id} picture={<GearPicture itemId={id} />} title={findGear(id)!.name}>
                    <p className={MUTED}>Свободных: {getSpareQuantity(id)}. В магазине {formatCoins(goods[id])}, магазин примет за {formatCoins(Math.floor(goods[id] / 2))}</p>
                    <SellForm full={goods[id]} min={rules.minPercent} max={rules.maxPercent} step={5} start={75} feePercent={rules.feePercent} busy={busy} disabled={!canTrade || isFull} onSell={async (percent) => { finish(await list(id, percent), 'Вещь выставлена'); }} />
                  </LotCard>
                ))}
              </ul>
            ) : <Card><p className="text-sm text-surface-600 dark:text-surface-300">Лишнего оборудования нет. Продать можно то, что стоит от 1000 монет и не занято в саду.</p></Card>}
          </>
        )}

        {history.length > 0 && (
          <Card>
            <h2 className="font-semibold text-surface-800 dark:text-surface-100">Последние сделки</h2>
            <ul className="mt-1 text-sm text-surface-700 dark:text-surface-200">
              {history.filter(getName).map((deal) => (
                <li key={deal.id} className="flex justify-between gap-3 border-b border-surface-100 py-2 last:border-0 dark:border-surface-700">
                  <span className="min-w-0">{DEAL_NAMES[deal.kind]}: {getName(deal)}</span>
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
