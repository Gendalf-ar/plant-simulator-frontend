interface SwitchProps {
  label: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

/** Переключатель прибора. Подпись говорит, что с прибором сейчас, а не что сделает нажатие */
export const Switch = ({ label, isOn, onChange }: SwitchProps) => (
  <button type="button" role="switch" aria-checked={isOn} aria-label={label} onClick={() => onChange(!isOn)} className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left">
    <span className="min-w-0 text-sm font-medium text-surface-800 dark:text-surface-100">{label}</span>
    <span className="flex shrink-0 items-center gap-2">
      <span className={`text-sm font-bold ${isOn ? 'text-green-700 dark:text-green-400' : 'text-surface-500 dark:text-surface-400'}`}>{isOn ? 'Включено' : 'Выключено'}</span>
      <span className={`relative h-7 w-12 rounded-full transition-colors ${isOn ? 'bg-green-600' : 'bg-surface-300 dark:bg-surface-600'}`}>
        <span className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${isOn ? 'translate-x-5' : ''}`} />
      </span>
    </span>
  </button>
);
