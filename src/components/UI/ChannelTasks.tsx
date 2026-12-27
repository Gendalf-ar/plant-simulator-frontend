import { useEffect, useState } from 'react';
import type { ChannelTask } from '../../api/channelsApi';
import { openTelegramLink } from '../../api/http';
import { useNotification } from '../../hooks/useNotification';
import { useChannelsStore } from '../../store/channelsStore';
import { useGameStore } from '../../store/gameStore';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';
import { KitItems } from '../Rewards/KitItems';

const ChannelCard = ({ task }: { task: ChannelTask }) => {
  const check = useChannelsStore((s) => s.check);
  const receiveGift = useGameStore((s) => s.receiveGift);
  const claimKit = useGameStore((s) => s.claimKit);
  const { success, error } = useNotification();
  const [checking, setChecking] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    const result = await check(task.name);
    setChecking(false);
    if (result === 'missing') error('Подписки пока нет. Подпишитесь и проверьте ещё раз');
    if (result === 'failed') error('Проверить не получилось, попробуйте позже');
  };
  const handleReceive = () => {
    if (task.hasKit) {
      if (claimKit('subscribe')) success('Спасибо за подписку! Лампа и приборы уже в саду, остальное в инвентаре');
      return;
    }
    if (receiveGift(task.giftId!, task.coins)) success(`Спасибо за подписку: +${task.coins} монет`);
  };

  return (
    <Card className="mb-4">
      <div className="flex items-center gap-3">
        <Icon name="ui.rewards" size="lg" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-surface-800 dark:text-surface-100 break-words">Подпишитесь на канал «{task.title}»</p>
          <p className="text-xs text-surface-600 dark:text-surface-300 mt-0.5">
            {task.hasKit ? 'Подарок: набор для начинающего садовода' : <><Icon name="common.coins" size="sm" /> +{task.coins} монет, один раз</>}
          </p>
        </div>
      </div>
      {task.hasKit && <KitItems kit="subscribe" />}
      {task.giftId === null ? (
        <div className="flex gap-2 mt-3">
          <Button size="sm" className="flex-1" onClick={() => openTelegramLink(`https://t.me/${task.name}`)}>Открыть канал</Button>
          <Button size="sm" variant="outline" className="flex-1" disabled={checking} onClick={handleCheck}>
            {checking ? 'Проверяем…' : 'Проверить'}
          </Button>
        </div>
      ) : (
        <Button size="sm" variant="success" className="w-full mt-3" onClick={handleReceive}>{task.hasKit ? 'Забрать набор' : 'Забрать награду'}</Button>
      )}
    </Card>
  );
};

/** Награды за подписку на каналы. Полученные больше не показываются */
export const ChannelTasks = () => {
  const { tasks, refresh } = useChannelsStore();
  const received = useGameStore((s) => s.receivedGifts);
  const kitsTaken = useGameStore((s) => s.kitsTaken);
  useEffect(() => void refresh(), [refresh]);
  return tasks
    .filter((task) => (task.hasKit ? !kitsTaken.includes('subscribe') : task.giftId === null || !received.includes(task.giftId)))
    .map((task) => <ChannelCard key={task.name} task={task} />);
};
