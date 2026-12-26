import { getNextStep } from '../../utils/steps';
import { StepButton } from './StepButton';

interface SliderProps {
  label: string;
  /** Значение словами: 90 °C */
  text: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/** Ползунок со стрелками: пальцем быстро, стрелками точно */
export const Slider = ({ label, text, onChange, ...input }: SliderProps) => {
  const { value, min, max, disabled } = input;
  const handleStep = (direction: 1 | -1) => onChange(getNextStep(value, direction, input));
  return (
    <div className="text-sm text-surface-700 dark:text-surface-200">
      <div className="flex justify-between"><span>{label}</span><span className="font-bold tabular-nums">{text}</span></div>
      <div className="mt-1 flex items-center gap-2">
        <StepButton direction={-1} label={label} disabled={disabled || value <= min} onStep={handleStep} />
        <input type="range" className="h-11 w-full min-w-0 flex-1 accent-primary-600" aria-label={label} aria-valuetext={text} {...input} onChange={(e) => onChange(Number(e.target.value))} />
        <StepButton direction={1} label={label} disabled={disabled || value >= max} onStep={handleStep} />
      </div>
    </div>
  );
};
