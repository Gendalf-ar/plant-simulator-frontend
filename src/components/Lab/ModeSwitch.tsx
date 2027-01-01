export type LabMode = 'factor' | 'care' | 'bushes' | 'graft';

const MODES: [LabMode, string][] = [['factor', 'Одно условие'], ['care', 'Уход по этапам'], ['bushes', 'Свои клоны'], ['graft', 'Прививка']];

/** Что сравниваем: одно условие, весь уход по этапам кусты с разным характером или чужие корни */
export const ModeSwitch = ({ mode, onSwitch }: { mode: LabMode; onSwitch: (mode: LabMode) => void }) => (
  <div className="flex flex-wrap gap-2" role="group" aria-label="Что сравниваем">
    {MODES.map(([key, label]) => (
      <button key={key} type="button" aria-pressed={mode === key} className={`chip flex-1 justify-center whitespace-nowrap ${mode === key ? 'chip-active' : ''}`} onClick={() => mode !== key && onSwitch(key)}>{label}</button>
    ))}
  </div>
);
