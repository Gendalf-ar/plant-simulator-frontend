import { useEffect } from 'react';
import { useCloudStore } from '../store/cloudStore';
import { useFriendsStore } from '../store/friendsStore';
import { useGameStore } from '../store/gameStore';
import { useNotificationStore } from '../store/notificationStore';
import { usePlantStore } from '../store/plantStore';
import type { Tip } from '../api/friendsApi';
import { findTroubles } from '../utils/exam';

/** Новые подсказки, которые ещё пригодятся: беда никуда не делась. Каждую называет один раз */
export const takeTips = (tips: Tip[]): Tip[] => {
  const { tipSeen, setTipSeen, selectedEquipment, parkedGarden } = useGameStore.getState();
  const fresh = tips.filter((t) => t.id > tipSeen);
  if (fresh.length === 0) return [];
  setTipSeen(Math.max(...fresh.map((t) => t.id)));
  const { plants, parked } = usePlantStore.getState();
  return fresh.filter((t) => plants.some((p) => p.plantId === t.plantId && findTroubles(p, selectedEquipment).includes(t.trouble))
    || (!!parkedGarden && parked.some((p) => p.plantId === t.plantId && findTroubles(p, parkedGarden.selectedEquipment).includes(t.trouble))));
};

/** Говорит хозяину, что друзья осмотрели его растения */
export const useFriendTips = () => {
  const tips = useFriendsStore((s) => s.info?.tips);
  const isSynced = useCloudStore((s) => s.status === 'saved');
  useEffect(() => {
    if (!tips || !isSynced) return;
    const names = [...new Set(takeTips(tips).map((t) => t.friendName))];
    if (names.length === 0) return;
    const who = names.length > 3 ? `${names.slice(0, 3).join(', ')} и другие` : names.join(', ');
    useNotificationStore.getState().show(`Вам оставили подсказку: ${who}. Откройте больное растение`, 'success');
  }, [tips, isSynced]);
};
