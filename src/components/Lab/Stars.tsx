const MAX_STARS = 3;

/** Оценка из трёх звёзд */
export const Stars = ({ count }: { count: number }) => (
  <span role="img" aria-label={`Звёзд: ${count} из ${MAX_STARS}`} className="shrink-0 text-lg leading-none tracking-wide text-amber-500">{'★'.repeat(count)}<span className="text-surface-300 dark:text-surface-600">{'★'.repeat(MAX_STARS - count)}</span></span>
);
