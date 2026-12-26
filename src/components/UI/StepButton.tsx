import { useEffect, useRef } from 'react';

const HOLD_DELAY_MS = 400;
const HOLD_REPEAT_MS = 90;

interface StepButtonProps {
  direction: 1 | -1;
  /** Что меняет кнопка: читают программы для незрячих */
  label: string;
  disabled?: boolean;
  onStep: (direction: 1 | -1) => void;
}

/** Стрелка «больше» или «меньше». Если держать, значение меняется быстро */
export const StepButton = ({ direction, label, disabled, onStep }: StepButtonProps) => {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const held = useRef(false);
  const latest = useRef(onStep);
  useEffect(() => { latest.current = onStep; }, [onStep]);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Дошли до края: дальше повторять нечего
  useEffect(() => { if (disabled) clearTimeout(timer.current); }, [disabled]);

  const repeat = () => {
    held.current = true;
    latest.current(direction);
    timer.current = setTimeout(repeat, HOLD_REPEAT_MS);
  };
  const stop = () => clearTimeout(timer.current);

  return (
    <button
      type="button"
      aria-label={`${label}: ${direction > 0 ? 'больше' : 'меньше'}`}
      disabled={disabled}
      className="tile h-11 w-10 shrink-0 touch-manipulation select-none text-surface-700 disabled:opacity-40 dark:text-surface-100"
      onPointerDown={() => { held.current = false; stop(); timer.current = setTimeout(repeat, HOLD_DELAY_MS); }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      // Первый шаг по нажатию, а не по касанию: иначе значение сбивалось бы при прокрутке страницы
      onClick={() => { if (!held.current) onStep(direction); held.current = false; }}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
        <path d={direction > 0 ? 'M3 11 L8 5 L13 11' : 'M3 5 L8 11 L13 5'} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
};
