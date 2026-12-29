import { getAllStrains } from '../../config/seeds/registry';
import type { SeedStrain } from '../../config/seeds/types';
import { VARIETY_NAMES } from '../../data/seasons';
import { Card } from '../UI';

const SELECT = 'mt-2 w-full rounded-lg border border-surface-200 bg-white px-3 py-2.5 text-sm text-surface-800 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-100';

/** Выбор культуры и сорта для опыта */
export const StrainPicker = ({ strain, onChange }: { strain: SeedStrain; onChange: (id: string) => void }) => {
  const strains = getAllStrains();
  return (
    <Card>
      <h2 className="font-semibold text-surface-800 dark:text-surface-100">Кого растим</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {[...new Set(strains.map((s) => s.category))].map((key) => (
          <button key={key} type="button" aria-pressed={strain.category === key} className={`chip ${strain.category === key ? 'chip-active' : ''}`}
            onClick={() => strain.category !== key && onChange(strains.find((s) => s.category === key)!.id)}>{VARIETY_NAMES[key][0].toUpperCase() + VARIETY_NAMES[key].slice(1)}</button>
        ))}
      </div>
      <select aria-label="Сорт" value={strain.id} onChange={(e) => onChange(e.target.value)} className={SELECT}>
        {strains.filter((s) => s.category === strain.category).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Здесь открыты все сорта. Семена не тратятся.</p>
    </Card>
  );
};
