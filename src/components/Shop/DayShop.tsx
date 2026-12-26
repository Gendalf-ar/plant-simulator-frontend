import { formatCoins } from '../../utils/formatCoins';
import { useEffect } from 'react';
import { StrainPicture } from '../Art/StrainPicture';
import { getEquipmentImage } from '../../data/imagePaths';
import { useNotification } from '../../hooks/useNotification';
import { useNow } from '../../hooks/useNow';
import { shopService } from '../../services/shopService';
import { useGameStore } from '../../store/gameStore';
import type { DayOffer } from '../../utils/dayShop';
import { Button, Card, Icon } from '../UI';

const DAY_MS = 86_400_000;

const Offer = ({ offer }: { offer: DayOffer }) => {
  const buyDayOffer = useGameStore((s) => s.buyDayOffer);
  const coins = useGameStore((s) => s.profile.coins);
  const { success, error } = useNotification();
  const item = shopService.getById(offer.itemId);
  if (!item) return null;
  const discount = Math.round((1 - offer.price / offer.fullPrice) * 100);

  const handleBuy = () => {
    if (coins < offer.price) error(`Не хватает ${offer.price - coins} монет`);
    else if (buyDayOffer(offer.itemId)) success('Куплено!');
  };
  return (
    <li className={`flex items-center gap-3 ${offer.isBought ? 'opacity-60' : ''}`}>
      <span className="tile relative w-14 h-14 shrink-0">
        {item.strainData
          ? <StrainPicture strainId={item.id} className="w-11 h-11" />
          : <img src={getEquipmentImage(item.id)} alt="" className="w-11 h-11 object-contain" />}
        <span className="absolute -top-1 -left-1 rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">−{discount}%</span>
      </span>
      <span className="flex-1 min-w-0 text-sm">
        <span className="block font-bold leading-tight">{item.name}{offer.count > 1 && ` × ${offer.count}`}</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{offer.type === 'seed' ? `Семена: ${item.category.toLowerCase()}` : item.category}</span>
        <span className="block tabular-nums"><s className="text-surface-500 dark:text-surface-400">{formatCoins(offer.fullPrice)}</s> <b>{formatCoins(offer.price)}</b> <Icon name="common.coins" size="sm" /></span>
      </span>
      <Button size="sm" disabled={offer.isBought} onClick={handleBuy}>{offer.isBought ? 'Куплено' : 'Купить'}</Button>
    </li>
  );
};

/** Четыре товара со скидкой, каждый день новые */
export const DayShop = () => {
  const { dayShop, refreshDayShop } = useGameStore();
  const now = useNow(30_000);
  const today = Math.floor(now / DAY_MS);
  useEffect(() => refreshDayShop(), [refreshDayShop, today]);
  const hours = Math.ceil(((today + 1) * DAY_MS - now) / 3_600_000);

  return (
    <Card className="text-surface-800 dark:text-surface-100">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold">Товары дня</h2>
        <span className="text-xs text-surface-500 dark:text-surface-400">Новые через {hours} ч</span>
      </div>
      <ul className="mt-3 space-y-3">
        {dayShop.offers.map((offer) => <Offer key={offer.itemId} offer={offer} />)}
      </ul>
    </Card>
  );
};
