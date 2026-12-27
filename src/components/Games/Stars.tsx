const PATH = 'M12 2.2 L15 8.7 L22 9.5 L16.8 14.2 L18.2 21.2 L12 17.7 L5.8 21.2 L7.2 14.2 L2 9.5 L9 8.7 Z';

/** Звёзды за результат, от нуля до трёх */
export const Stars = ({ count }: { count: number }) => (
  <div role="img" aria-label={`Звёзд: ${count} из 3`} className="flex justify-center gap-1">
    {[1, 2, 3].map((n) => (
      <svg key={n} viewBox="0 0 24 24" className={`h-12 w-12 ${n <= count ? 'text-amber-400' : 'text-surface-200 dark:text-surface-600'}`} aria-hidden="true">
        <path d={PATH} fill="currentColor" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
      </svg>
    ))}
  </div>
);
