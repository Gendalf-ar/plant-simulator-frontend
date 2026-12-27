import { getEquipmentImage } from '../../data/imagePaths';
import { STARTER_KITS } from '../../data/starterKits';
import type { KitId } from '../../data/starterKits';
import { SeedPacket } from '../Art/SeedPacket';

/** Что лежит в наборе новичка */
export const KitItems = ({ kit }: { kit: KitId }) => (
  <ul className="grid grid-cols-3 gap-2 mt-3">
    {STARTER_KITS[kit].map(({ id, type, label, count }) => (
      <li key={id} className="text-center text-xs text-surface-600 dark:text-surface-300">
        <span className="tile w-full h-16">
          {type === 'seed' ? <SeedPacket strainId={id} className="w-14 h-14" /> : <img src={getEquipmentImage(id)} alt="" className="w-14 h-14 object-contain" />}
        </span>
        <span className="block mt-1">{label}{count > 1 && ` × ${count}`}</span>
      </li>
    ))}
  </ul>
);
