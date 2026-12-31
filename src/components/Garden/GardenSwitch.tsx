import { useNow } from '../../hooks/useNow';
import { switchGarden } from '../../services/gardens';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { getGardenName, getParkedRipe } from '../../utils/gardens';

/** Переход между садами. Пока второй сад не куплен, его нет */
export const GardenSwitch = () => {
  const { gardenNow, gardenNames, parkedGarden } = useGameStore();
  const parked = usePlantStore((s) => s.parked);
  const now = useNow();
  if (!parkedGarden) return null;
  const ripe = getParkedRipe(parked, parkedGarden, now).length;

  return (
    <div className="pointer-events-auto flex max-w-full rounded-full bg-white/95 p-1 shadow-card dark:bg-surface-800/95" role="group" aria-label="Сады">
      {([1, 2] as const).map((garden) => {
        const isHere = garden === gardenNow;
        return (
          <button key={garden} type="button" aria-pressed={isHere} onClick={() => { if (!isHere) switchGarden(); }}
            className={`flex min-w-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold ${isHere ? 'bg-primary-600 text-white' : 'text-surface-700 dark:text-surface-200'}`}>
            <span className="truncate">{getGardenName({ gardenNames }, garden)}</span>
            {!isHere && ripe > 0 && <span className="shrink-0 rounded-full bg-amber-400 px-1.5 text-xs text-surface-900" aria-label={`созрело ${ripe}`}>{ripe}</span>}
          </button>
        );
      })}
    </div>
  );
};
