import { useState } from 'react';

interface DayBarsProps {
  title: string;
  days: { day: string; value: number }[];
  format?: (value: number) => string;
}

const WIDTH = 320;
const HEIGHT = 96;
const BOTTOM = 80;
const TOP = 6;

const formatDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Столбики по дням. Нажмите на день, чтобы увидеть число */
export const DayBars = ({ title, days, format = String }: DayBarsProps) => {
  const [picked, setPicked] = useState<number | null>(null);
  const top = Math.max(1, ...days.map(({ value }) => value));
  const step = WIDTH / days.length;
  const shown = days[picked ?? days.length - 1];
  return (
    <div>
      <p className="flex justify-between gap-3 text-sm">
        <span className="font-medium text-surface-800 dark:text-surface-100">{title}</span>
        <span className="tabular-nums text-surface-600 dark:text-surface-300">{picked === null ? 'сегодня' : formatDay(shown.day)}: <b className="text-surface-800 dark:text-surface-100">{format(shown.value)}</b></span>
      </p>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="mt-1 w-full select-none" role="group" aria-label={title} onPointerLeave={() => setPicked(null)}>
        <line x1={0} x2={WIDTH} y1={BOTTOM} y2={BOTTOM} className="stroke-surface-300 dark:stroke-surface-500" strokeWidth={0.8} />
        {days.map(({ day, value }, i) => {
          const height = value > 0 ? Math.max(3, (value / top) * (BOTTOM - TOP)) : 0;
          const [left, width] = [i * step + step * 0.18, step * 0.64];
          const r = Math.min(4, height);
          return (
            <g key={day} role="img" aria-label={`${formatDay(day)}: ${format(value)}`} onPointerEnter={() => setPicked(i)} onPointerDown={() => setPicked(i)}>
              <rect x={i * step} y={0} width={step} height={HEIGHT} fill="transparent" />
              {height > 0 && (
                <path
                  d={`M ${left} ${BOTTOM} v ${-(height - r)} q 0 ${-r} ${r} ${-r} h ${width - 2 * r} q ${r} 0 ${r} ${r} v ${height - r} z`}
                  className={picked === i ? 'fill-primary-800 dark:fill-primary-200' : 'fill-primary-600 dark:fill-primary-400'}
                />
              )}
            </g>
          );
        })}
        <text x={2} y={HEIGHT - 3} fontSize={10} className="fill-surface-500 dark:fill-surface-300">{formatDay(days[0].day)}</text>
        <text x={WIDTH - 2} y={HEIGHT - 3} fontSize={10} textAnchor="end" className="fill-surface-500 dark:fill-surface-300">сегодня</text>
      </svg>
    </div>
  );
};
