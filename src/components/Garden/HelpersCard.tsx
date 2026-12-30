import { usePlantStore } from '../../store/plantStore';
import { getNeighborRows } from '../../utils/neighborRows';
import { HELPERS } from '../../data/ailments';
import { getEquipmentImage } from '../../data/imagePaths';
import { useGameStore } from '../../store/gameStore';
import { formatHelperTime } from '../../utils/ailments';

/** Кто сейчас помогает саду: полезные насекомые и растения-соседи */
export const HelpersCard = () => {
  const helpers = useGameStore((s) => s.helpers);
  const active = HELPERS.filter((h) => (helpers[h.kind] ?? 0) > 0);
  const plants = usePlantStore((s) => s.plants);
  const boxId = useGameStore((s) => s.selectedEquipment.boxId);
  const season = useGameStore((s) => s.season);
  const neighbors = getNeighborRows(plants, boxId, season);
  if (active.length === 0 && neighbors.length === 0) return null;
  return (
    <section className="mt-3 rounded-2xl bg-white p-3 shadow-card dark:bg-surface-800" aria-label="Помощники в саду">
      <h2 className="text-sm font-bold text-surface-800 dark:text-surface-100">Помощники в саду</h2>
      <ul className="mt-2 space-y-2">
        {active.map((h) => (
          <li key={h.kind} className="flex items-center gap-3">
            <span className="tile h-11 w-11 shrink-0"><img loading="lazy" fetchPriority="low" src={getEquipmentImage(h.itemId)} alt="" className="h-9 w-9 object-contain" /></span>
            <span className="min-w-0 flex-1 text-xs text-surface-500 dark:text-surface-400">
              <b className="block text-sm text-surface-800 dark:text-surface-100">{h.name}</b>{h.work}
            </span>
            <span className="shrink-0 text-xs font-bold tabular-nums text-surface-700 dark:text-surface-200">ещё {formatHelperTime(helpers[h.kind]!)}</span>
          </li>
        ))}
        {neighbors.map((n) => (
          <li key={n.id} className="flex items-center gap-3">
            <span className="tile h-11 w-11 shrink-0"><img loading="lazy" fetchPriority="low" src={n.image} alt="" className="h-9 w-9 object-contain" /></span>
            <span className="min-w-0 flex-1 text-xs text-surface-500 dark:text-surface-400">
              <b className="block text-sm text-surface-800 dark:text-surface-100">{n.name}</b>{n.work}
            </span>
            <span className="shrink-0 text-xs font-bold text-surface-700 dark:text-surface-200">{n.effect}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};
