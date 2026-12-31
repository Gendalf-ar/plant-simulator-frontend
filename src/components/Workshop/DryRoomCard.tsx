import { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { DRY_ROOM_LIMITS, getDryingMinutes, judgeDrying } from '../../utils/curing';
import { formatMinutes } from '../../utils/growthTime';
import { getDryScentLoss } from '../../utils/scent';
import { Card } from '../UI';
import { Slider } from '../UI/Slider';

/** Настройка сушильного шкафа: что важнее, аромат или время */
export const DryRoomCard = () => {
  const { dryRoom, setDryRoom } = useGameStore();
  const [open, setOpen] = useState(false);
  const { change, advice } = judgeDrying(dryRoom);
  return (
    <Card>
      <button type="button" aria-expanded={open} className="flex w-full items-center justify-between gap-2 text-left text-surface-800 dark:text-surface-100" onClick={() => setOpen(!open)}>
        <span className="font-semibold">Климат в шкафу</span>
        <span className="whitespace-nowrap text-sm tabular-nums">{dryRoom.temperature} °C, {dryRoom.humidity}% <span aria-hidden="true">{open ? '▴' : '▾'}</span></span>
      </button>
      {open && <div className="mt-2 space-y-2">
        <Slider label="Температура" text={`${dryRoom.temperature} °C`} value={dryRoom.temperature} {...DRY_ROOM_LIMITS.temperature} onChange={(temperature) => setDryRoom({ ...dryRoom, temperature })} />
        <Slider label="Влажность" text={`${dryRoom.humidity}%`} value={dryRoom.humidity} {...DRY_ROOM_LIMITS.humidity} onChange={(humidity) => setDryRoom({ ...dryRoom, humidity })} />
      </div>}
      <p className="mt-2 text-sm font-medium text-surface-800 dark:text-surface-100 tabular-nums">
        Высохнет за {formatMinutes(getDryingMinutes(dryRoom))}, качество {change > 0 ? '+' : change < 0 ? '−' : ''}{Math.abs(change)}%, запах {getDryScentLoss(dryRoom) > 0 ? `−${getDryScentLoss(dryRoom)}` : 'сохранится'}
      </p>
      <p className="text-xs text-surface-600 dark:text-surface-300">{advice}{open && ' Настройка действует на урожай, который повесите после неё.'}</p>
    </Card>
  );
};
