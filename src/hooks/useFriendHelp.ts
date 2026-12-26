import { useEffect } from 'react';
import { applyHelps } from '../services/friendHelp';
import { useCloudStore } from '../store/cloudStore';
import { useFriendsStore } from '../store/friendsStore';
import { useNotificationStore } from '../store/notificationStore';

/** Принимает помощь друзей и говорит о ней хозяину. Только на сохранении, которое сверено с сервером */
export const useFriendHelp = () => {
  const helps = useFriendsStore((s) => s.info?.helps);
  const isSynced = useCloudStore((s) => s.status === 'saved');

  useEffect(() => {
    if (!helps || !isSynced) return;
    const waterings = applyHelps(helps).filter((h) => h.role === 'host');
    if (waterings.length === 0) return;
    const names = [...new Set(waterings.map((h) => h.friendName))];
    const who = names.length > 3 ? `${names.slice(0, 3).join(', ')} и другие` : names.join(', ');
    const coins = waterings.reduce((sum, h) => sum + h.coins, 0);
    useNotificationStore.getState().show(`Ваш сад полили друзья: ${who}. Растения подросли${coins > 0 ? `, +${coins} монет` : ''}`, 'success');
  }, [helps, isSynced]);
};
