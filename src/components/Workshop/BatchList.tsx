import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { getStrainName } from '../../utils/rosin';
import { useGameStore } from '../../store/gameStore';
import { formatMinutes } from '../../utils/growthTime';
import { getDryValue, getRack, isDry } from '../../utils/rosin';
import type { RawBatch } from '../../utils/rosin';
import { Button, Card } from '../UI';

const BatchCard = ({ batch, now, dryingMinutes, onPress }: { batch: RawBatch; now: number; dryingMinutes: number; onPress: () => void }) => {
  const sellBatch = useGameStore((s) => s.sellBatch);
  const { success } = useNotification();
  const dry = isDry(batch, now);
  const minutesLeft = (batch.readyAt - now) / 60_000;
  const handleSell = () => {
    const coins = sellBatch(batch.id);
    if (coins) success(`Сухие цветы проданы: +${coins} монет`);
  };

  return (
    <Card>
      <p className="font-semibold text-surface-800 dark:text-surface-100">{getStrainName(batch.strainId)}</p>
      <p className="text-xs text-surface-600 dark:text-surface-300 tabular-nums">{batch.grams} г, качество {batch.quality}%</p>
      {dry ? (
        <div className="flex gap-2 mt-3">
          <Button size="sm" className="flex-1" onClick={onPress}>На пресс</Button>
          <Button size="sm" variant="outline" className="flex-1" onClick={handleSell}>Продать: +{getDryValue(batch)}</Button>
        </div>
      ) : (
        <>
          <div className="meter w-full h-2 mt-2"><div className="bg-primary-500" style={{ width: `${Math.min(100, Math.max(3, (1 - minutesLeft / dryingMinutes) * 100))}%` }} /></div>
          <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">Сохнет, осталось {formatMinutes(minutesLeft)}</p>
        </>
      )}
    </Card>
  );
};

/** Склад: что сохнет и что уже высохло */
export const BatchList = ({ onPress }: { onPress: (batchId: string) => void }) => {
  const { batches, inventory } = useGameStore();
  const now = useNow();
  const rack = getRack(inventory);
  const drying = batches.filter((b) => !isDry(b, now)).length;

  return (
    <div className="space-y-3">
      <p className="text-sm text-surface-600 dark:text-surface-300">
        {rack.name}: занято {drying} из {rack.dryingPlaces}, время сушки {rack.dryingMinutes} мин.
      </p>
      {batches.length === 0 && (
        <Card><p className="text-sm text-surface-600 dark:text-surface-300">Здесь пока пусто. Когда созреет конопля, при сборе выберите «Повесить сушиться».</p></Card>
      )}
      {[...batches].sort((a, b) => a.readyAt - b.readyAt).map((batch) => (
        <BatchCard key={batch.id} batch={batch} now={now} dryingMinutes={rack.dryingMinutes} onPress={() => onPress(batch.id)} />
      ))}
    </div>
  );
};
