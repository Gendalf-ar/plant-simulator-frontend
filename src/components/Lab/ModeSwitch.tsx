/** Что сравниваем: одно условие или весь уход по этапам */
export const ModeSwitch = ({ isCare, onSwitch }: { isCare: boolean; onSwitch: () => void }) => (
  <div className="flex gap-2" role="group" aria-label="Что сравниваем">
    {([[false, 'Одно условие'], [true, 'Уход по этапам']] as const).map(([value, label]) => (
      <button key={label} type="button" aria-pressed={isCare === value} className={`chip flex-1 justify-center ${isCare === value ? 'chip-active' : ''}`} onClick={() => isCare !== value && onSwitch()}>{label}</button>
    ))}
  </div>
);
