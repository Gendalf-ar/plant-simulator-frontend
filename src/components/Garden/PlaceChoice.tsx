import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { getEquipmentImage } from '../../data/imagePaths';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import type { HydroSystem } from '../../types/equipment';
import { findPart, findSystem, getPartLeft, getPartNeed, getPartUnit } from '../../utils/hydro';

const LOOK = 'flex w-44 shrink-0 items-center gap-2 rounded-lg border-2 p-2 text-left';
const look = (isOn: boolean) => `${LOOK} ${isOn ? 'border-green-500 bg-green-50 dark:bg-primary-900/40' : 'border-surface-200 dark:border-surface-600'}`;

interface OptionProps { id: string; name: string; about: string; isOn: boolean; onClick: () => void }

const Option = ({ id, name, about, isOn, onClick }: OptionProps) => (
  <button type="button" aria-pressed={isOn} onClick={onClick} className={look(isOn)}>
    <img src={getEquipmentImage(id)} alt="" className="h-9 w-9 shrink-0 object-contain" />
    <span className="min-w-0">
      <span className="block text-xs font-bold leading-tight text-surface-800 dark:text-surface-100">{name}</span>
      <span className="block text-xs leading-tight text-surface-500 dark:text-surface-400">{about}</span>
    </span>
  </button>
);

/** Куда сажать, если свободны разные горшки и системы */
export const PlaceChoice = ({ ids, value, onChange }: { ids: string[]; value: string | null; onChange: (id: string) => void }) => {
  if (ids.length < 2 || !ids.some(findSystem)) return null;
  return (
    <fieldset className="mt-3 min-w-0 border-t border-surface-200 pt-3 dark:border-surface-700">
      <legend className="sr-only">Куда посадить</legend>
      <p className="mb-2 text-sm font-bold text-surface-800 dark:text-surface-100">Куда посадить</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {ids.map((id) => {
          const system = findSystem(id);
          const name = system?.name ?? EQUIPMENT_SHOP.pots.find((p) => p.id === id)?.name ?? 'Горшок';
          return <Option key={id} id={id} name={name} about={system ? `Рост до +${Math.round(system.hydro.bonus * 100)}%` : 'С землёй'} isOn={value === id} onClick={() => onChange(id)} />;
        })}
      </div>
    </fieldset>
  );
};

interface PartChoiceProps { system: HydroSystem; strainId: string; value: string; onChange: (partId: string) => void }

/** Наполнитель или деталь для системы. Чего нет, можно купить тут же, вместе с посадкой */
export const PartChoice = ({ system, strainId, value, onChange }: PartChoiceProps) => {
  const inventory = useGameStore((s) => s.inventory);
  const { plants: here, parked } = usePlantStore();
  const plants = [...here, ...parked];
  return (
    <fieldset className="mt-3 min-w-0 border-t border-surface-200 pt-3 dark:border-surface-700">
      <legend className="sr-only">Расходники для системы</legend>
      <p className="mb-2 text-sm font-bold text-surface-800 dark:text-surface-100">{system.hydro.parts.length > 1 ? 'Наполнитель' : 'Деталь'}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {system.hydro.parts.map((id) => {
          const part = findPart(id)!;
          const left = Math.max(0, getPartLeft(part, inventory, plants));
          const need = getPartNeed(part, strainId);
          const about = part.use === 'forever'
            ? left > 0 ? `Служат вечно, свободно ${left}` : 'Служат вечно, свободных нет'
            : `Нужно ${getPartUnit(part, need)}, есть ${getPartUnit(part, left)}`;
          return <Option key={id} id={id} name={part.name} about={about} isOn={value === id} onClick={() => onChange(id)} />;
        })}
      </div>
    </fieldset>
  );
};
