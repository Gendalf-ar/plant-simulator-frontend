import { useState } from 'react';
import { usePlantStore } from '../../store/plantStore';
import type { PlantState } from '../../types/plant';
import { isDead } from '../../utils/flooding';
import { DiaryChart } from './DiaryChart';
import { ReviewButton } from './ReviewButton';
import { QualityBreakdown } from './QualityBreakdown';

/** Дневник растения: какое качество выходит сейчас, почему и как шла его жизнь */
export const DiaryPanel = ({ plant }: { plant: PlantState }) => {
  const [open, setOpen] = useState(false);
  const getQualityReport = usePlantStore((s) => s.getQualityReport);
  if (plant.stage === 'seed') return null;
  const report = getQualityReport(plant);
  const alive = !isDead(plant);
  return (
    <>
    {!alive && <ReviewButton plant={plant} />}
    <section className="rounded-xl bg-surface-50 p-3 text-sm text-surface-700 dark:bg-surface-700 dark:text-surface-200">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 w-full items-center justify-between gap-3 text-left font-bold">
        <span>Дневник</span>
        <span className="whitespace-nowrap font-medium">{alive && `Качество сейчас ${report.quality}% `}<span aria-hidden="true">{open ? '▴' : '▾'}</span></span>
      </button>
      {open && (
        <div className="mt-2 space-y-4">
          {alive && <QualityBreakdown report={report} />}
          <DiaryChart plant={plant} />
        </div>
      )}
    </section>
    </>
  );
};
