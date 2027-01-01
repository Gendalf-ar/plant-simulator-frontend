import { Link } from 'react-router-dom';
import { SOIL_LEVEL } from '../../data/soil';
import { useGameStore } from '../../store/gameStore';
import { getMixLife } from '../../store/soil';
import type { PlantVariety } from '../../types/plant';
import { findSubstrate, formatFit, getSoilFit, parseMix } from '../../utils/soil';
import { MixPicture } from './SoilPicture';
import { getEquipmentImage } from '../../data/imagePaths';

interface SoilChoiceProps {
  variety: PlantVariety;
  /** Сколько литров войдёт в свободный горшок */
  liters: number;
  value: string | null;
  onChange: (mixId: string | null) => void;
}

/** Во что сажать: обычная земля или своя смесь */
export const SoilChoice = ({ variety, liters, value, onChange }: SoilChoiceProps) => {
  const { mixes, profile, selectedEquipment } = useGameStore();
  if (profile.level < SOIL_LEVEL && mixes.length === 0) return null;
  const plain = findSubstrate(selectedEquipment.substrateId);
  const options = [
    ...(plain ? [{ id: null, name: plain.name, about: 'Не кончается', disabled: false }] : []),
    ...mixes.flatMap((mix) => {
      const { id, name, liters: left } = mix;
      const recipe = parseMix(id);
      if (!recipe) return [];
      const enough = left >= liters;
      return [{ id, name, about: enough ? `${formatFit(getSoilFit(recipe, variety))}, плодородие ${Math.round(getMixLife(mix))}%, есть ${left} л` : `Есть ${left} л, нужно ${liters} л`, disabled: !enough }];
    }),
  ];

  return (
    <fieldset className="mt-3 min-w-0 border-t border-surface-200 pt-3 dark:border-surface-700">
      <legend className="sr-only">Земля для посадки</legend>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-bold text-surface-800 dark:text-surface-100">Земля, {liters} л в горшок</span>
        <Link to={`/soil?for=${variety}`} className="py-1 text-xs text-surface-600 underline underline-offset-2 dark:text-surface-300">{mixes.length ? 'Замесить' : 'Сделать свою смесь'}</Link>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {options.map((option) => (
          <button
            key={option.id ?? 'plain'}
            type="button"
            aria-pressed={value === option.id}
            disabled={option.disabled}
            onClick={() => onChange(option.id)}
            className={`flex w-44 shrink-0 items-center gap-2 rounded-lg border-2 p-2 text-left disabled:opacity-50 ${value === option.id ? 'border-green-500 bg-green-50 dark:bg-primary-900/40' : 'border-surface-200 dark:border-surface-600'}`}
          >
            {option.id
              ? <MixPicture id={option.id} className="h-9 w-9 shrink-0" />
              : <img src={getEquipmentImage(selectedEquipment.substrateId ?? 'substrate-soil-universal')} alt="" className="h-9 w-9 shrink-0 object-contain" />}
            <span className="min-w-0">
              <span className="block text-xs font-bold leading-tight text-surface-800 dark:text-surface-100">{option.name}</span>
              <span className="block text-xs leading-tight text-surface-500 dark:text-surface-400">{option.about}</span>
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
};
