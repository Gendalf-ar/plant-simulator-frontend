import { Icon } from '../UI';

/** Открывает сборы перед отъездом */
export const LeavingButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className="mt-3 flex w-full items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-left text-sm text-surface-700 shadow-card dark:bg-surface-800 dark:text-surface-200">
    <span className="tile h-11 w-11 shrink-0"><Icon name="status.calendar" size="md" /></span>
    <span className="min-w-0 flex-1">
      <span className="block font-semibold">Уезжаю на пару дней</span>
      <span className="block text-xs text-surface-500 dark:text-surface-400">Каким станет сад и что сделать заранее</span>
    </span>
    <span aria-hidden="true" className="text-surface-400">›</span>
  </button>
);
