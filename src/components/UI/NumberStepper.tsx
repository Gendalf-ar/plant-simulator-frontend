import { useState } from 'react';
import { getNextStep } from '../../utils/steps';
import { StepButton } from './StepButton';

interface NumberStepperProps {
  label: string;
  value: number | null;
  min: number;
  max: number;
  step: number;
  unit?: string;
  /** С какого числа начать, если значение не задано */
  start?: number;
  /** После наибольшего идёт наименьшее, как на часах */
  loop?: boolean;
  onChange: (value: number) => void;
  /** Если есть, значение можно убрать */
  onClear?: () => void;
}

const format = (value: number) => value.toLocaleString('ru-RU', { useGrouping: false, maximumFractionDigits: 2 });

/** Число со стрелками. По самому числу тоже можно нажать и ввести его с клавиатуры */
export const NumberStepper = ({ label, value, min, max, step, unit, start = min, loop, onChange, onClear }: NumberStepperProps) => {
  // Пока игрок печатает, его текст никто не меняет. Записываем, когда он закончил
  const [draft, setDraft] = useState<string | null>(null);

  const handleStep = (direction: 1 | -1) => {
    setDraft(null);
    if (value === null) onChange(start);
    else if (loop && direction > 0 && value >= max) onChange(min);
    else if (loop && direction < 0 && value <= min) onChange(max);
    else onChange(getNextStep(value, direction, { min, max, step }));
  };

  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    if (!draft.trim()) return onClear?.();
    const number = Number(draft.replace(',', '.'));
    if (Number.isFinite(number)) onChange(Math.min(max, Math.max(min, number)));
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="text-sm text-surface-700 dark:text-surface-200">
        {label}
        {onClear && value !== null && (
          <button type="button" className="block py-1 text-xs text-surface-500 underline dark:text-surface-400" onClick={() => { setDraft(null); onClear(); }}>Сбросить</button>
        )}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <StepButton direction={-1} label={label} disabled={!loop && value !== null && value <= min} onStep={handleStep} />
        <label className="flex h-11 w-20 items-center justify-center gap-1 rounded-xl border border-surface-200 bg-white px-1 text-surface-800 dark:border-surface-600 dark:bg-surface-700 dark:text-surface-100">
          <input
            type="text"
            inputMode="decimal"
            aria-label={label}
            className="w-full min-w-0 bg-transparent text-center font-bold tabular-nums outline-none"
            placeholder="–"
            value={draft ?? (value === null ? '' : format(value))}
            onFocus={(e) => { setDraft(value === null ? '' : format(value)); const input = e.target; setTimeout(() => input.select()); }}
            onChange={(e) => setDraft(e.target.value.replace(/[^\d.,]/g, '').slice(0, 6))}
            onBlur={commit}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          />
          {unit && <span className="shrink-0 pr-1 text-xs text-surface-500 dark:text-surface-300">{unit}</span>}
        </label>
        <StepButton direction={1} label={label} disabled={!loop && value !== null && value >= max} onStep={handleStep} />
      </div>
    </div>
  );
};
