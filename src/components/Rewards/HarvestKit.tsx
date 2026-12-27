import { useEffect } from 'react';
import { useNotification } from '../../hooks/useNotification';
import { useChannelsStore } from '../../store/channelsStore';
import { useGameStore } from '../../store/gameStore';
import { Button } from '../UI/Button';
import { Card } from '../UI/Card';
import { KitItems } from './KitItems';

/** Первая часть набора новичка. Появляется в саду после первого урожая и исчезает, когда её заберут */
export const HarvestKit = () => {
  const isReady = useGameStore((s) => s.profile.totalHarvests > 0 && !s.kitsTaken.includes('harvest'));
  const claimKit = useGameStore((s) => s.claimKit);
  const refresh = useChannelsStore((s) => s.refresh);
  const { success } = useNotification();
  useEffect(() => {
    if (isReady) void refresh();
  }, [isReady, refresh]);
  if (!isReady) return null;

  const handleClaim = () => {
    if (!claimKit('harvest')) return;
    const hasMore = useChannelsStore.getState().tasks.some((t) => t.hasKit) && !useGameStore.getState().kitsTaken.includes('subscribe');
    success(`Подарок в инвентаре. ${hasMore ? 'Вторая часть ждёт в «Наградах»' : 'Можно сажать ещё два растения'}`);
  };

  return (
    <Card className="mb-4">
      <p className="font-semibold text-surface-800 dark:text-surface-100">Подарок за первый урожай</p>
      <p className="text-xs text-surface-600 dark:text-surface-300 mt-0.5">С ним можно растить сразу три растения</p>
      <KitItems kit="harvest" />
      <Button size="sm" variant="success" className="w-full mt-3" onClick={handleClaim}>Забрать подарок</Button>
    </Card>
  );
};
