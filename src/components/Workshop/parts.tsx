import { Link } from 'react-router-dom';
import { getStrainName } from '../../utils/rosin';
import type { RawBatch } from '../../utils/rosin';
import { Card } from '../UI';

interface SliderProps {
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  step: number;
  disabled: boolean;
  onChange: (value: number) => void;
}

export const Slider = ({ label, text, onChange, ...input }: SliderProps) => (
  <label className="block text-sm text-surface-700 dark:text-surface-200">
    <span className="flex justify-between"><span>{label}</span><span className="font-bold tabular-nums">{text}</span></span>
    <input type="range" className="w-full h-8 accent-primary-600" aria-valuetext={text} {...input} onChange={(e) => onChange(Number(e.target.value))} />
  </label>
);

/** category – раздел магазина, где продаётся недостающее */
export const Missing = ({ text, category }: { text: string; category: string }) => (
  <Card className="text-center">
    <p className="text-sm text-surface-600 dark:text-surface-300">{text}</p>
    <Link to={`/shop?category=${category}`} className="btn text-sm px-4 py-2.5 rounded-2xl mt-3">В магазин</Link>
  </Card>
);

interface BatchSelectProps {
  batches: RawBatch[];
  value: string;
  disabled: boolean;
  describe?: (batch: RawBatch) => string;
  onChange: (id: string) => void;
}

export const BatchSelect = ({ batches, value, disabled, describe, onChange }: BatchSelectProps) => (
  <div>
  <label className="block text-sm font-medium text-surface-700 dark:text-surface-200">
    Сырьё
    <select className="field" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      {batches.map((b) => (
        <option key={b.id} value={b.id}>
          {getStrainName(b.strainId)}{describe ? `, ${describe(b)}` : ''}: {b.grams.toLocaleString('ru-RU')} г, {b.quality}%
        </option>
      ))}
    </select>
  </label>
  {describe && (
    <p className="mt-1 text-xs text-surface-600 dark:text-surface-300 tabular-nums">
      {batches.filter((b) => b.id === value).map((b) => `${describe(b)}, ${b.grams.toLocaleString('ru-RU')} г, качество ${b.quality}%`)}
    </p>
  )}
  </div>
);
