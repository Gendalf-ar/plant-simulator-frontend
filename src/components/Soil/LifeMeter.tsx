import { describeLife } from '../../utils/soilLife';

/** Плодородие земли и что оно даёт */
export const LifeMeter = ({ life }: { life: number }) => (
  <div className="text-xs text-surface-600 dark:text-surface-300">
    <div className="flex justify-between"><span>Плодородие</span><span className="font-bold tabular-nums">{Math.round(life)}%</span></div>
    <div className="meter mt-0.5 h-2 w-full"><div className={`transition-all ${life >= 50 ? 'bg-green-500' : life >= 25 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${life}%` }} /></div>
    <p className="mt-0.5 first-letter:uppercase">{describeLife(life)}</p>
  </div>
);
