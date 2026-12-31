import type { FreshScent } from '../../utils/scent';
import { ScentText } from './ScentText';

/** Запах в окне сбора: что вышло и что забрало больше всего */
export const HarvestScent = ({ strainId, scent }: { strainId: string; scent: FreshScent }) => (
  <div className="mt-3 rounded-xl bg-surface-50 px-3 py-2 text-sm text-surface-700 dark:bg-surface-700 dark:text-surface-200">
    <p><b>Запах:</b> <ScentText strainId={strainId} strength={scent.strength} /></p>
    {scent.losses[0] && scent.losses[0].points >= 3 && <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">{scent.losses[0].text}</p>}
  </div>
);
