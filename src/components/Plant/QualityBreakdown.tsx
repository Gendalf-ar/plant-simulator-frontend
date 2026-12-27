import type { QualityReport } from '../../utils/qualityReport';

const format = (points: number) => `${points > 0 ? '+' : '−'}${Math.max(1, Math.round(Math.abs(points)))}%`;

/** Из чего сложилось качество: сначала то, что его снизило */
export const QualityBreakdown = ({ report }: { report: QualityReport }) => {
  if (report.lines.length === 0) return <p className="text-sm text-surface-600 dark:text-surface-300">Растению всего хватало.</p>;
  return (
    <ul className="space-y-2 text-left text-sm text-surface-700 dark:text-surface-200">
      {report.lines.map(({ key, points, title, advice }) => (
        <li key={key}>
          <span className="flex justify-between gap-3 font-medium">
            <span>{title}</span>
            <span className={`tabular-nums ${points > 0 ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>{format(points)}</span>
          </span>
          {advice && points < 0 && <span className="block text-xs text-surface-500 dark:text-surface-300">{advice}</span>}
        </li>
      ))}
    </ul>
  );
};
