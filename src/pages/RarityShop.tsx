import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getInitData } from '../api/http';
import type { RarityOffer } from '../api/rarityApi';
import { BetaCard } from '../components/UI/TrialCard';
import { CodeCard } from '../components/Rarity/CodeCard';
import { RarityPicture } from '../components/Rarity/RarityPicture';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { describeRarity, fillSources, SOURCE_LABELS } from '../data/rarity';
import { useNotification } from '../hooks/useNotification';
import { useRarityStore } from '../store/rarityStore';
import { getNow } from '../utils/clock';
import { formatDaysLeft } from '../utils/formatDaysLeft';

const DAY_MS = 86_400_000;

interface OfferCardProps {
  offer: RarityOffer;
  tokens: number;
  busy: boolean;
  onBuy: () => Promise<void>;
}

const OfferCard = ({ offer, tokens, busy, onBuy }: OfferCardProps) => {
  const [confirming, setConfirming] = useState(false);
  const about = describeRarity(offer.id, offer.kind);
  // Игра старше сервера: вещь появится после обновления
  if (!about) return null;
  const missing = offer.price - tokens;
  return (
    <li className="flex gap-3 rounded-xl bg-white p-3 shadow-card dark:bg-surface-800">
      <RarityPicture id={offer.id} kind={offer.kind} />
      <div className="min-w-0 flex-1">
        <p className="font-bold text-surface-800 dark:text-surface-100">{about.name}{offer.count > 1 && ` ×${offer.count}`}</p>
        <p className="text-xs text-surface-600 dark:text-surface-300">{about.text}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2" aria-live="polite">
          {offer.isOwned ? <span className="text-xs font-bold text-primary-700 dark:text-primary-300">Уже у вас</span> : confirming ? (
            <>
              <Button size="sm" variant="success" disabled={busy} onClick={() => void onBuy().then(() => setConfirming(false))}>Отдать {offer.price}</Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Отмена</Button>
            </>
          ) : (
            <>
              <Button size="sm" disabled={busy || missing > 0} ariaLabel={`${about.name}: ${offer.price}, цена в жетонах`} onClick={() => setConfirming(true)}><Icon name="common.token" size="sm" /> {offer.price}</Button>
              {missing > 0 && <span className="text-xs text-surface-500 dark:text-surface-400">Не хватает жетонов: {missing}</span>}
            </>
          )}
        </div>
      </div>
    </li>
  );
};

/** Лавка редкостей: вещи за жетоны, которые дают за активность */
export const RarityShop = () => {
  const { info, failed, refresh, buy } = useRarityStore();
  const { error } = useNotification();
  const [busy, setBusy] = useState(false);
  useEffect(() => void refresh(), [refresh]);

  const handleBuy = async (id: string) => {
    setBusy(true);
    if (!(await buy(id))) {
      error('Не получилось. Проверьте связь и попробуйте ещё раз');
      await refresh();
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <div className="flex items-center gap-3">
          <Link to="/rewards" aria-label="Назад к наградам" className="tile h-10 w-10 shrink-0"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title min-w-0 flex-1">Лавка редкостей</h1>
          {info && (
            <span className="flex items-center gap-1 rounded-full bg-white py-1.5 pl-1.5 pr-3 text-sm font-bold tabular-nums text-surface-800 shadow-card dark:bg-surface-800 dark:text-surface-100">
              <Icon name="common.token" size="md" className="-my-1" /><span className="sr-only">Жетоны:</span> {info.tokens}
            </span>
          )}
        </div>

        {info ? (
          <>
            <p className="text-sm text-surface-700 dark:text-surface-200">
              Этих вещей нет в магазине, и продать их нельзя. Набор меняется раз в месяц: {formatDaysLeft(Math.ceil((info.endsAt - getNow()) / DAY_MS))}. Потом вещи вернутся снова.
            </p>
            <ul className="space-y-3">
              {info.stock.map((offer) => <OfferCard key={offer.id} offer={offer} tokens={info.tokens} busy={busy} onBuy={() => handleBuy(offer.id)} />)}
            </ul>

            <Card>
              <h2 className="font-semibold text-surface-800 dark:text-surface-100">Как получить жетоны</h2>
              <ul className="mt-1">
                {fillSources(info.week).map(({ source, earned, max }) => (
                  <li key={source} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
                    <Link to={SOURCE_LABELS[source].to} className="flex items-center justify-between gap-3 py-2.5 text-sm text-surface-700 dark:text-surface-200">
                      <span>{SOURCE_LABELS[source].label}</span>
                      <span className="shrink-0 font-bold tabular-nums">{earned} из {max}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Справа жетоны за эту неделю. Они приходят сами и не сгорают.</p>
            </Card>

            <CodeCard />
            <BetaCard />
          </>
        ) : (
          <Card className="text-center">
            <p className="text-sm text-surface-600 dark:text-surface-300">
              {!getInitData() ? 'Лавка работает, когда игра открыта в Telegram.' : failed ? 'Не получилось открыть лавку.' : 'Открываем лавку…'}
            </p>
            {failed && <Button size="sm" className="mt-2" onClick={() => void refresh()}>Повторить</Button>}
          </Card>
        )}
      </div>
      <TabBar />
    </div>
  );
};
