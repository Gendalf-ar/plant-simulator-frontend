import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { formatMinutes } from '../../utils/growthTime';
import { PREP } from '../../utils/extraction';
import { canPress, describeBatch, getDryValue, getFreezer, getKind, getRack, getStrainName, isDry } from '../../utils/rosin';
import type { RawBatch } from '../../utils/rosin';
import { Button, Card } from '../UI';

const BatchCard = ({ batch, now, dryingMinutes, onPress, onSeparate }: {
  batch: RawBatch; now: number; dryingMinutes: number; onPress: () => void; onSeparate: () => void;
}) => {
  const sellBatch = useGameStore((s) => s.sellBatch);
  const { success } = useNotification();
  const dry = isDry(batch, now);
  const isFlower = getKind(batch) === 'flower';
  const isFrozen = getKind(batch) === 'frozen';
  const totalMinutes = isFlower ? dryingMinutes : PREP.hash.dryingMinutes;
  const minutesLeft = (batch.readyAt - now) / 60_000;
  const handleSell = () => {
    const coins = sellBatch(batch.id);
    if (coins) success(`${describeBatch(batch)}: продано за ${coins} монет`);
  };

  return (
    <Card>
      <p className="font-semibold text-surface-800 dark:text-surface-100">{getStrainName(batch.strainId)}</p>
      <p className="text-xs text-surface-600 dark:text-surface-300 tabular-nums">{describeBatch(batch)}, {batch.grams.toLocaleString('ru-RU')} г, качество {batch.quality}%</p>
      {dry ? (
        <div className="flex flex-wrap gap-2 mt-3">
          {canPress(batch) && <Button size="sm" className="flex-1" onClick={onPress}>На пресс</Button>}
          {isFrozen && <Button size="sm" className="flex-1" onClick={onSeparate}>В машинку</Button>}
          {isFlower && <Button size="sm" className="flex-1" onClick={onSeparate}>В сифт или хэш</Button>}
          <Button size="sm" variant="outline" className={isFlower ? 'w-full' : 'flex-1'} onClick={handleSell}>Продать: +{getDryValue(batch)}</Button>
        </div>
      ) : (
        <>
          <div className="meter w-full h-2 mt-2"><div className="bg-primary-500" style={{ width: `${Math.min(100, Math.max(3, (1 - minutesLeft / totalMinutes) * 100))}%` }} /></div>
          <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">Сохнет, осталось {formatMinutes(minutesLeft)}</p>
        </>
      )}
    </Card>
  );
};

/** Склад: что сохнет и что уже высохло */
export const BatchList = ({ onPress, onSeparate }: { onPress: (batchId: string) => void; onSeparate: (batchId: string) => void }) => {
  const { batches, inventory } = useGameStore();
  const now = useNow();
  const rack = getRack(inventory);
  const freezer = getFreezer(inventory);
  const frozen = batches.filter((b) => b.kind === 'frozen').length;
  const drying = batches.filter((b) => getKind(b) === 'flower' && !isDry(b, now)).length;

  return (
    <div className="space-y-3">
      <p className="text-sm text-surface-600 dark:text-surface-300">
        {rack.name}: занято {drying} из {rack.dryingPlaces}, время сушки {rack.dryingMinutes} мин.
        {freezer && <span className="block">{freezer.name}: занято {frozen} из {freezer.freezerPlaces}.</span>}
      </p>
      {batches.length === 0 && (
        <Card><p className="text-sm text-surface-600 dark:text-surface-300">Здесь пока пусто. Когда созреет конопля, при сборе выберите «Повесить сушиться» или «Заморозить».</p></Card>
      )}
      {[...batches].sort((a, b) => a.readyAt - b.readyAt).map((batch) => (
        <BatchCard key={batch.id} batch={batch} now={now} dryingMinutes={rack.dryingMinutes} onPress={() => onPress(batch.id)} onSeparate={() => onSeparate(batch.id)} />
      ))}
    </div>
  );
};
