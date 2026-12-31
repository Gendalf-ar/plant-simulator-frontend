import { Link } from 'react-router-dom';
import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { formatMinutes } from '../../utils/growthTime';
import { PREP } from '../../utils/extraction';
import { canCure, CURE_BONUS, CURE_STEP_MINUTES, CURE_STEPS, getDryingMinutes, getJars, getRack, needsAiring } from '../../utils/curing';
import { canPress, describeBatch, getDryValue, getFreezer, getKind, getStrainName, isDry } from '../../utils/rosin';
import type { RawBatch } from '../../utils/rosin';
import { ScentText } from '../Scent/ScentText';
import { Button, Card } from '../UI';
import { DryRoomCard } from './DryRoomCard';

const NOTE = 'text-xs text-surface-600 dark:text-surface-300 mt-1';

/** Цветы в банке: сколько недель прошло и не пора ли проветрить */
const JarStatus = ({ batch, now }: { batch: RawBatch; now: number }) => {
  const airBatch = useGameStore((s) => s.airBatch);
  const takeFromJar = useGameStore((s) => s.takeFromJar);
  const { success } = useNotification();
  if (!batch.jar) return null;

  const { until, steps } = batch.jar;
  const due = needsAiring(batch, now);
  const weeks = (batch.cured ?? 0) + (due ? steps : 0);
  const minutesLeft = (until - now) / 60_000;
  const share = ((batch.cured ?? 0) + steps * Math.min(1, 1 - minutesLeft / (steps * CURE_STEP_MINUTES))) / CURE_STEPS;
  const handleAir = () => {
    if (!airBatch(batch.id)) return;
    success(weeks >= CURE_STEPS ? `${getStrainName(batch.strainId)}: выдержка закончена` : 'Банка проветрена, выдержка идёт дальше');
  };

  return (
    <>
      <div className="meter w-full h-2 mt-2"><div className="bg-primary-500" style={{ width: `${Math.max(3, share * 100)}%` }} /></div>
      <p className={NOTE}>
        {due ? `Прошло недель: ${weeks} из ${CURE_STEPS}. Откройте банку, чтобы вышла лишняя влага.` : `Дозревает в банке. Проветрить через ${formatMinutes(minutesLeft)}.`}
      </p>
      <div className="flex gap-2 mt-3">
        {due && <Button size="sm" className="flex-1" onClick={handleAir}>Проветрить</Button>}
        {!(due && weeks >= CURE_STEPS) && <Button size="sm" variant="outline" className="flex-1" onClick={() => takeFromJar(batch.id)}>Достать</Button>}
      </div>
    </>
  );
};

const BatchCard = ({ batch, now, dryingMinutes, onPress, onSeparate }: {
  batch: RawBatch; now: number; dryingMinutes: number; onPress: () => void; onSeparate: () => void;
}) => {
  const sellBatch = useGameStore((s) => s.sellBatch);
  const cureBatch = useGameStore((s) => s.cureBatch);
  const hasJars = useGameStore((s) => getJars(s.inventory) !== null);
  const curingProblem = useGameStore((s) => s.getCuringProblem());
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
      {batch.scent !== undefined && <p className="text-xs text-surface-600 dark:text-surface-300">Запах: <ScentText strainId={batch.strainId} strength={batch.scent} /></p>}
      {batch.jar ? <JarStatus batch={batch} now={now} /> : dry ? (
        <div className={`mt-3 gap-2 ${isFlower ? 'grid grid-cols-2' : 'flex'}`}>
          {canPress(batch) && <Button size="sm" className="flex-1" onClick={onPress}>На пресс</Button>}
          {isFrozen && <Button size="sm" className="flex-1" onClick={onSeparate}>В машинку</Button>}
          {isFlower && <Button size="sm" className="flex-1" onClick={onSeparate}>В сифт или хэш</Button>}
          {hasJars && canCure(batch) && <Button size="sm" variant="outline" className="flex-1" disabled={curingProblem !== null} onClick={() => cureBatch(batch.id)}>{curingProblem ?? 'В банку'}</Button>}
          <Button size="sm" variant="outline" className={isFlower && !(hasJars && canCure(batch)) ? 'col-span-2' : 'flex-1'} onClick={handleSell}>Продать: +{getDryValue(batch)}</Button>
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
  const dryRoom = useGameStore((s) => s.dryRoom);
  const dryingMinutes = rack.climateSet ? getDryingMinutes(dryRoom) : rack.dryingMinutes;
  const jars = getJars(inventory);
  const freezer = getFreezer(inventory);
  const frozen = batches.filter((b) => b.kind === 'frozen').length;
  const drying = batches.filter((b) => getKind(b) === 'flower' && !isDry(b, now)).length;

  return (
    <div className="space-y-3">
      <p className="text-sm text-surface-600 dark:text-surface-300">
        {rack.name}: занято {drying} из {rack.dryingPlaces}, время сушки {formatMinutes(dryingMinutes)}.
        {jars && <span className="block">{jars.name}: занято {batches.filter((b) => b.jar).length} из {jars.curingPlaces}.</span>}
        {freezer && <span className="block">{freezer.name}: занято {frozen} из {freezer.freezerPlaces}.</span>}
      </p>
      {rack.climateSet && <DryRoomCard />}
      {!jars && batches.some((b) => getKind(b) === 'flower' && isDry(b, now)) && (
        <p className="text-sm text-surface-600 dark:text-surface-300">
          Сухие цветы можно выдержать в банках: они подорожают на {CURE_BONUS}%. <Link to="/shop?category=dryingRacks" className="underline">Банки в магазине</Link>
        </p>
      )}
      {batches.length === 0 && (
        <Card><p className="text-sm text-surface-600 dark:text-surface-300">Здесь пока пусто. Когда созреет канна, при сборе выберите «Повесить сушиться» или «Заморозить».</p></Card>
      )}
      {[...batches].sort((a, b) => Number(needsAiring(b, now)) - Number(needsAiring(a, now)) || a.readyAt - b.readyAt).map((batch) => (
        <BatchCard key={batch.id} batch={batch} now={now} dryingMinutes={dryingMinutes} onPress={() => onPress(batch.id)} onSeparate={() => onSeparate(batch.id)} />
      ))}
    </div>
  );
};
