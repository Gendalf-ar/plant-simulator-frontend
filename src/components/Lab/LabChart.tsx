import { useMemo, useState } from 'react';
import { PLANT_NAMES } from '../../data/labText';
import type { PlantState } from '../../types/plant';
import { getFrame } from '../../utils/lab';
import type { LabRun } from '../../utils/lab';
import { getFeedScore } from '../../utils/nutrition';
import { FILL_COLORS, LINE_COLORS } from './labColors';

const METRICS: { id: string; label: string; read: (plant: PlantState) => number }[] = [
  { id: 'health', label: 'Здоровье', read: (p) => p.health },
  { id: 'growth', label: 'Рост', read: (p) => Math.min(100, ((p.growthDays ?? 0) / p.totalDays) * 100) },
  { id: 'water', label: 'Вода', read: (p) => p.waterLevel },
  { id: 'feed', label: 'Питание', read: (p) => (p.stage === 'seed' ? 100 : getFeedScore(p) * 100) },
  { id: 'roots', label: 'Перелив', read: (p) => p.flood ?? 0 },
];

const WIDTH = 320;
const HEIGHT = 150;
const PAD = { left: 30, right: 22, top: 10, bottom: 18 };
const LABEL_GAP = 11;

interface LabChartProps {
  runs: LabRun[];
  maxDay: number;
  day: number;
  onPick: (day: number) => void;
}

/** Один показатель у всех растений опыта. Нажатие на график перематывает опыт на этот день */
export const LabChart = ({ runs, maxDay, day, onPick }: LabChartProps) => {
  const [id, setId] = useState('health');
  const metric = METRICS.find((m) => m.id === id)!;
  const x = (at: number) => PAD.left + (at / maxDay) * (WIDTH - PAD.left - PAD.right);
  const y = (value: number) => PAD.top + (1 - value / 100) * (HEIGHT - PAD.top - PAD.bottom);
  const lines = useMemo(() => runs.map((run) => {
    const every = Math.max(1, Math.ceil(run.frames.length / 160));
    return run.frames.filter((_, i) => i % every === 0 || i === run.frames.length - 1).map((f) => [f.day, metric.read(f.plant)] as const);
  }), [runs, metric]);

  // Буквы у концов линий не должны ложиться друг на друга
  const labels = lines.map((line, i) => ({ i, x: x(line[line.length - 1][0]), y: y(line[line.length - 1][1]) })).sort((a, b) => a.y - b.y);
  labels.forEach((label, i) => {
    const above = labels.slice(0, i).filter((other) => Math.abs(other.x - label.x) < 12).at(-1);
    if (above && label.y - above.y < LABEL_GAP) label.y = above.y + LABEL_GAP;
  });

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * WIDTH;
    onPick(Math.min(maxDay, Math.max(0, ((at - PAD.left) / (WIDTH - PAD.left - PAD.right)) * maxDay)));
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Показатель">
        {METRICS.map(({ id: key, label }) => (
          <button key={key} type="button" aria-pressed={key === id} onClick={() => setId(key)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${key === id ? 'bg-primary-700 text-white' : 'bg-surface-100 text-surface-700 dark:bg-surface-600 dark:text-surface-100'}`}>{label}</button>
        ))}
      </div>
      <p className="mt-2 text-sm font-medium tabular-nums text-surface-800 dark:text-surface-100">
        День {Math.floor(day)}: {runs.map((run, i) => `${PLANT_NAMES[i]} ${Math.round(metric.read(getFrame(run, day).plant))}%`).join(', ')}
      </p>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="mt-1 w-full touch-pan-y select-none" role="img" aria-label={`${metric.label} растений по дням`} onPointerDown={pick} onPointerMove={pick}>
        {[0, 50, 100].map((value) => (
          <g key={value}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(value)} y2={y(value)} className="stroke-surface-200 dark:stroke-surface-600" strokeWidth={0.8} />
            <text x={PAD.left - 5} y={y(value) + 3} textAnchor="end" fontSize={9} className="fill-surface-500 dark:fill-surface-300">{value}%</text>
          </g>
        ))}
        <line x1={x(day)} x2={x(day)} y1={PAD.top} y2={HEIGHT - PAD.bottom} className="stroke-surface-400" strokeWidth={1} />
        {lines.map((line, i) => (
          <polyline key={i} points={line.map(([at, value]) => `${x(at).toFixed(1)},${y(value).toFixed(1)}`).join(' ')} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className={LINE_COLORS[i]} />
        ))}
        {runs.map((run, i) => <circle key={i} cx={x(Math.min(day, run.days))} cy={y(metric.read(getFrame(run, day).plant))} r={4} strokeWidth={2} className={`${FILL_COLORS[i]} stroke-white dark:stroke-surface-800`} />)}
        {labels.map(({ i, x: left, y: top }) => <text key={i} x={left + 6} y={top + 3.5} fontSize={11} fontWeight={700} className="fill-surface-800 dark:fill-surface-100">{PLANT_NAMES[i]}</text>)}
        <text x={PAD.left} y={HEIGHT - 5} fontSize={9} className="fill-surface-500 dark:fill-surface-300">день 0</text>
        <text x={WIDTH - PAD.right} y={HEIGHT - 5} textAnchor="end" fontSize={9} className="fill-surface-500 dark:fill-surface-300">день {Math.round(maxDay)}</text>
      </svg>
    </div>
  );
};
