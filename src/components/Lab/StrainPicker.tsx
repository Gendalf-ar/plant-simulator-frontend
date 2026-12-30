import { getAllStrains } from '../../config/seeds/registry';
import type { SeedStrain } from '../../config/seeds/types';
import { VARIETY_NAMES } from '../../data/seasons';
import { Card, Select } from '../UI';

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
      <Select className="!mt-2" label="Сорт" value={strain.id} options={strains.filter((s) => s.category === strain.category).map((s) => ({ value: s.id, label: s.name }))} onChange={onChange} />
      <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Здесь открыты все сорта. Семена не тратятся.</p>
    </Card>
  );
};
