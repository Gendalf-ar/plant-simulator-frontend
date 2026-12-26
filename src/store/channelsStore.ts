import { create } from 'zustand';
import { checkChannel, loadChannels } from '../api/channelsApi';
import type { ChannelTask } from '../api/channelsApi';
import { getInitData } from '../api/http';

interface ChannelsState {
  tasks: ChannelTask[];
  refresh: () => Promise<void>;
  /** done – подписка есть, missing – её нет, failed – проверить не удалось */
  check: (name: string) => Promise<'done' | 'missing' | 'failed'>;
}

export const useChannelsStore = create<ChannelsState>()((set) => ({
  tasks: [],
  refresh: async () => {
    if (!getInitData()) return;
    try {
      set({ tasks: await loadChannels() });
    } catch {
      // Без связи задание просто не показывается
    }
  },
  check: async (name) => {
    try {
      const tasks = await checkChannel(name);
      set({ tasks });
      return tasks.some((t) => t.name === name && t.giftId !== null) ? 'done' : 'missing';
    } catch {
      return 'failed';
    }
  },
}));
