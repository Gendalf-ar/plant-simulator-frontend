import { getReadyRewards } from '../data/album';
import { countHolidayGifts } from '../data/holiday';
import { isOrderDone } from '../data/orders';
import { useReadyChannelTasks } from '../store/channelsStore';
import { useNewPrizes } from '../store/contestStore';
import { countAllRewards } from '../store/events';
import { useNewGifts } from '../store/friendsStore';
import { useGameStore } from '../store/gameStore';
import { useWheelReady } from '../store/wheelStore';

export type RewardTab = 'rewards' | 'orders' | 'friends' | 'achievements';

export interface ReadyReward {
  id: 'channel' | 'holiday' | 'wheel' | 'calendar' | 'quests' | 'event' | 'album' | 'contest' | 'orders' | 'friends' | 'achievements';
  label: string;
  count: number;
  /** Вкладка «Наград», где лежит награда */
  tab: RewardTab;
  /** Отдельная страница, если награду забирают на ней */
  page?: string;
}

/** Все награды, которые можно забрать прямо сейчас, и где они лежат */
export const useReadyRewards = (): ReadyReward[] => {
  const all: ReadyReward[] = [
    { id: 'channel', label: 'За подписку', tab: 'rewards', count: useReadyChannelTasks().length },
    { id: 'holiday', label: 'Новогодний подарок', tab: 'rewards', count: useGameStore((s) => countHolidayGifts(s.holiday)) },
    { id: 'wheel', label: 'Колесо удачи', tab: 'rewards', page: '/wheel', count: useWheelReady() ? 1 : 0 },
    { id: 'calendar', label: 'Подарок дня', tab: 'rewards', count: useGameStore((s) => (s.getCalendar().canClaim ? 1 : 0)) },
    { id: 'quests', label: 'Задания дня', tab: 'rewards', count: useGameStore((s) => s.dailyQuests.filter((q) => q.completed).length) },
    { id: 'event', label: 'Событие недели', tab: 'rewards', page: '/event', count: useGameStore(countAllRewards) },
    { id: 'album', label: 'Альбом', tab: 'rewards', page: '/album', count: useGameStore((s) => getReadyRewards(s.album, s.claimedAlbumRewards).length) },
    { id: 'contest', label: 'Турнир', tab: 'rewards', page: '/contest', count: useNewPrizes().length },
    { id: 'orders', label: 'Заказы', tab: 'orders', count: useGameStore((s) => s.orders.filter(isOrderDone).length) },
    { id: 'friends', label: 'Друзья', tab: 'friends', count: useNewGifts().length },
    { id: 'achievements', label: 'Достижения', tab: 'achievements', count: useGameStore((s) => s.achievements.filter((a) => a.completed && !a.claimed).length) },
  ];
  return all.filter((reward) => reward.count > 0);
};

/** Место на вкладке, к которому прокручивает строка «Можно забрать» */
export const getRewardAnchor = (id: ReadyReward['id']) => `reward-${id}`;
