import { getAllStrains } from '../../config/seeds/registry';
import type { SeedStrain } from '../../config/seeds/types';
import { useGameStore } from '../../store/gameStore';
import { formatCoins } from '../../utils/formatCoins';
import { canGraft, getGraftNature, getGraftPrice, getPairKey, GRAFT_LEVEL, HEAL_HUMIDITY } from '../../utils/graft';
import { describePair } from '../../utils/graftText';
import { formatNature } from '../../utils/nature';
import { Select } from '../UI/Select';

/** На чьих корнях вырастет томат: своих или другого сорта, который игрок уже выращивал */
export const RootChoice = ({ scion, value, onChange }: { scion: SeedStrain; value: string | undefined; onChange: (rootId?: string) => void }) => {
  const { album, graftsKnown } = useGameStore();
  const level = useGameStore((s) => s.profile.level);
  const roots = getAllStrains().filter((root) => album[root.id] && canGraft(scion, root));
  if (level < GRAFT_LEVEL || roots.length === 0) return null;
  const root = roots.find((r) => r.id === value);
  const isKnown = !!root && graftsKnown.includes(getPairKey(scion.id, root.id));
  return (
    <div className="mt-3 border-t border-surface-200 pt-3 text-surface-800 dark:border-surface-700 dark:text-surface-100">
      <label className="flex items-center gap-3 text-sm font-bold">
        Корни
        <Select className="!mt-0 min-w-0 flex-1" label="На чьих корнях растить" value={root?.id ?? ''} options={[{ value: '', label: 'Свои' }, ...roots.map((r) => ({ value: r.id, label: `Привить на «${r.name}»` }))]} onChange={(id) => onChange(id || undefined)} />
      </label>
      {root && (
        <p className="mt-1.5 text-xs text-surface-600 dark:text-surface-300">
          {isKnown ? `Проверено: ${formatNature(getGraftNature(scion, root)) || 'разницы нет'}` : describePair(scion, root)}. Ростку нужна влажность от {HEAL_HUMIDITY}%. Цена прививки: {formatCoins(getGraftPrice(scion))} мон.
        </p>
      )}
    </div>
  );
};
