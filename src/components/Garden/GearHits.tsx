import type { SettingsRow } from '../../utils/settingsLink';

export interface GearHit {
  row: SettingsRow;
  label: string;
  /** Середина прибора и размер области нажатия, в единицах картинки */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Пальцу нужно место: область нажатия не меньше этого */
const MIN_SIZE = 40;

/** Прозрачные кнопки поверх приборов: нажатие открывает их строку в настройках */
export const GearHits = ({ hits, onGear }: { hits: GearHit[]; onGear: (row: SettingsRow) => void }) => (
  <g>
    {hits.map(({ row, label, x, y, ...size }) => {
      const width = Math.max(MIN_SIZE, size.width);
      const height = Math.max(MIN_SIZE, size.height);
      return (
        <rect key={label} x={x - width / 2} y={y - height / 2} width={width} height={height} rx={8} fill="transparent" className="cursor-pointer"
          role="button" tabIndex={0} aria-label={`${label}: настройки`} onClick={() => onGear(row)} onKeyDown={(e) => { if (e.key === 'Enter') onGear(row); }} />
      );
    })}
  </g>
);
