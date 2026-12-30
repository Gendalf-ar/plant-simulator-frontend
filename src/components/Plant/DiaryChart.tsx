import { useState } from 'react';
import type { DiaryPoint, PlantState } from '../../types/plant';
import { getBestCo2, getIdeal } from '../../utils/qualityReport';
import { formatMinutes } from '../../utils/growthTime';

type Metric = 1 | 2 | 3 | 4 | 5 | 6;
const METRICS: { index: Metric; label: string; unit: string; digits: number }[] = [
  { index: 1, label: 'Температура', unit: '°', digits: 1 },
  { index: 2, label: 'Влажность', unit: '%', digits: 0 },
  { index: 3, label: 'CO₂', unit: ' ppm', digits: 0 },
  { index: 4, label: 'Вода', unit: '%', digits: 0 },
  { index: 5, label: 'Питание', unit: '%', digits: 0 },
  { index: 6, label: 'Здоровье', unit: '%', digits: 0 },
];

const WIDTH = 320;
const HEIGHT = 130;
const PAD = { left: 34, right: 10, top: 10, bottom: 18 };

/** Что считается нормой для этого показателя */
const getNorm = (index: Metric, plant: PlantState): [number, number] | null => {
  const ideal = getIdeal(plant);
  if (index === 4) return [40, 100];
  if (index === 5) return [85, 100];
  if (index === 6 || !ideal) return null;
  return index === 1 ? [ideal.tempMin, ideal.tempMax] : index === 2 ? [ideal.humidityMin, ideal.humidityMax] : [getBestCo2(ideal) - 100, getBestCo2(ideal) + 100];
};

/** Как менялись условия и уход за жизнь растения. Один показатель за раз. isHarvested – растение уже собрано и записей не прибавится */
export const DiaryChart = ({ plant, isHarvested }: { plant: PlantState; isHarvested?: boolean }) => {
  const [index, setIndex] = useState<Metric>(1);
  const [picked, setPicked] = useState<number | null>(null);
  const diary: DiaryPoint[] = plant.diary ?? [];
  if (diary.length < 3) return isHarvested ? <CareLine plant={plant} /> : <p className="text-sm text-surface-600 dark:text-surface-300">Записей пока мало. График появится, когда растение подрастёт.</p>;

  const { label, unit, digits } = METRICS[index - 1];
  const show = (value: number) => `${value.toLocaleString('ru-RU', { maximumFractionDigits: digits })}${unit}`;
  const values = diary.map((point) => point[index]);
  const norm = getNorm(index, plant);
  const isPercent = unit === '%';
  const low = Math.min(...values, ...(norm ?? []));
  const high = Math.max(...values, ...(norm ?? []));
  const gap = Math.max((high - low) * 0.12, digits ? 1 : 4);
  const min = isPercent ? Math.max(0, low - gap) : low - gap;
  const max = isPercent ? Math.min(100, high + gap) : high + gap;
  const start = diary[0][0];
  const span = Math.max(diary[diary.length - 1][0] - start, 0.001);
  const x = (day: number) => PAD.left + ((day - start) / span) * (WIDTH - PAD.left - PAD.right);
  const y = (value: number) => PAD.top + (1 - (value - min) / Math.max(max - min, 0.001)) * (HEIGHT - PAD.top - PAD.bottom);
  const average = values.reduce((sum, v) => sum + v, 0) / values.length;
  const point = picked === null ? null : diary[Math.min(picked, diary.length - 1)];
  const last = diary[diary.length - 1];

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * WIDTH;
    setPicked(diary.reduce((best, p, i) => (Math.abs(x(p[0]) - at) < Math.abs(x(diary[best][0]) - at) ? i : best), 0));
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Показатель">
        {METRICS.map((metric) => (
          <button
            key={metric.index}
            type="button"
            aria-pressed={metric.index === index}
            onClick={() => { setIndex(metric.index); setPicked(null); }}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${metric.index === index ? 'bg-primary-700 text-white' : 'bg-surface-100 text-surface-700 dark:bg-surface-600 dark:text-surface-100'}`}
          >
            {metric.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm font-medium tabular-nums text-surface-800 dark:text-surface-100" aria-live="polite">
        {point ? `День ${Math.floor(point[0]) + 1}: ${show(point[index])}` : `${label}: от ${show(Math.min(...values))} до ${show(Math.max(...values))}, в среднем ${show(average)}`}
      </p>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="mt-1 w-full touch-pan-y select-none" role="img"
        aria-label={`${label} за жизнь растения${norm ? `. Норма ${show(norm[0])} – ${show(norm[1])}` : ''}`}
        onPointerDown={pick} onPointerMove={pick} onPointerLeave={() => setPicked(null)}
      >
        {norm && <rect x={PAD.left} width={WIDTH - PAD.left - PAD.right} y={y(Math.min(norm[1], max))} height={Math.max(2, y(Math.max(norm[0], min)) - y(Math.min(norm[1], max)))} className="fill-primary-100 dark:fill-primary-800" opacity={0.7} />}
        {[min, (min + max) / 2, max].map((value) => (
          <g key={value}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(value)} y2={y(value)} className="stroke-surface-200 dark:stroke-surface-600" strokeWidth={0.8} />
            <text x={PAD.left - 5} y={y(value) + 3} textAnchor="end" fontSize={9} className="fill-surface-500 dark:fill-surface-300">{Math.round(value)}</text>
          </g>
        ))}
        <polyline points={diary.map((p) => `${x(p[0]).toFixed(1)},${y(p[index]).toFixed(1)}`).join(' ')} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="stroke-primary-700 dark:stroke-primary-300" />
        {point && <line x1={x(point[0])} x2={x(point[0])} y1={PAD.top} y2={HEIGHT - PAD.bottom} className="stroke-surface-400" strokeWidth={1} />}
        <circle cx={x((point ?? last)[0])} cy={y((point ?? last)[index])} r={4.5} strokeWidth={2} className="fill-primary-700 stroke-white dark:fill-primary-300 dark:stroke-surface-700" />
        <text x={PAD.left} y={HEIGHT - 5} fontSize={9} className="fill-surface-500 dark:fill-surface-300">день {Math.floor(start) + 1}</text>
        <text x={WIDTH - PAD.right} y={HEIGHT - 5} textAnchor="end" fontSize={9} className="fill-surface-500 dark:fill-surface-300">день {Math.floor(last[0]) + 1}</text>
      </svg>
      {norm && <p className="text-xs text-surface-500 dark:text-surface-300">Зелёная полоса – норма: {show(norm[0])} – {show(norm[1])}</p>}
      <CareLine plant={plant} />
    </div>
  );
};

/** Уход словами: что сделано и что мешало */
const CareLine = ({ plant }: { plant: PlantState }) => {
  const { care } = plant;
  if (!care) return null;
  const lived = plant.climateLog?.days ?? 0;
  const share = (days: number) => (lived > 0 ? `${Math.max(1, Math.round((days / lived) * 100))}% жизни` : 'недолго');
  const facts = [
    care.pours > 0 && `Полито вручную: ${care.pours}${care.excess > 0 ? `, из них лишних ${care.excess}` : ''}`,
    care.feeds > 0 && `Подкормок: ${care.feeds}`,
    care.sick > 0 && `Болело ${share(care.sick)}`,
    care.flooded > 0 && `Корни были залиты ${share(care.flooded)}`,
    care.slept >= 1 && `Спало без воды или питания ${formatMinutes(care.slept)}`,
  ].filter((fact): fact is string => !!fact);
  if (facts.length === 0) return null;
  return <ul className="mt-2 space-y-0.5 text-xs text-surface-600 dark:text-surface-300">{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>;
};
