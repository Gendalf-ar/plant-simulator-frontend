import { useEffect } from 'react';
import { describeRarity } from '../data/rarity';
import { useCloudStore } from '../store/cloudStore';
import { useGameStore } from '../store/gameStore';
import { useNotificationStore } from '../store/notificationStore';
import { useRarityStore } from '../store/rarityStore';

/** Кладёт в сад покупки из лавки редкостей и подарки по коду. Только на сохранении, которое сверено с сервером */
export const useDeliveries = () => {
  const deliveries = useRarityStore((s) => s.info?.deliveries);
  const refresh = useRarityStore((s) => s.refresh);
  const isSynced = useCloudStore((s) => s.status === 'saved');

  useEffect(() => {
    if (isSynced) void refresh();
  }, [isSynced, refresh]);

  useEffect(() => {
    if (!deliveries || !isSynced) return;
    const taken = deliveries.filter((d) => useGameStore.getState().takeDelivery(d));
    if (taken.length === 0) return;
    const names = taken.map((d) => `${describeRarity(d.itemId, d.kind!)!.name}${d.count > 1 ? ` ×${d.count}` : ''}`);
    useNotificationStore.getState().show(`Получено: ${names.join(', ')}`, 'success');
  }, [deliveries, isSynced]);
};
