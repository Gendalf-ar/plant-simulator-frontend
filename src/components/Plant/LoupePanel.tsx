import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import type { PlantState } from '../../types/plant';
import { getStrainKnowledge, STRAIN_STEPS } from '../../utils/cropForecast';
import { getGrowthSpeed } from '../../utils/growthTime';
import { isAsleep } from '../../utils/plantNeeds';
import { canPick, EARLIEST, getGrains, getRipeness } from '../../utils/ripeness';
import type { Grain } from '../../utils/ripeness';
import { describeRipeness, getGrainNames, GRAIN_MEANING } from '../../utils/ripenessText';
import { GrainSample, LoupeFigure } from '../Art/LoupeFigure';
import { Button, Icon } from '../UI';

const GRAIN_LIST: Grain[] = ['small', 'full', 'faded'];

/** Урожай под лупой: игрок сам решает, пора собирать или подождать */
export const LoupePanel = ({ plant, onHarvest }: { plant: PlantState; onHarvest: (plantId: string) => void }) => {
  const game = useGameStore();
  const previewHarvest = usePlantStore((s) => s.previewHarvest);
  const [isSure, setIsSure] = useState(false);
  const ripeness = getRipeness(plant);
  const grains = getGrains(ripeness);
  const { many, samples } = getGrainNames(plant.variety);
  const { step, left } = getStrainKnowledge(game, plant.strainId);
  const lines = describeRipeness(ripeness, grains, step, isAsleep(plant) ? 0 : getGrowthSpeed(plant));
  const isEarly = ripeness.crop < 1 || ripeness.quality < 1;
  const preview = canPick(plant) ? previewHarvest(plant.plantId) : null;

  return (
    <section aria-label="Урожай под лупой" className="mb-4 text-center">
      <LoupeFigure variety={plant.variety} strainId={plant.strainId} grains={grains} label={`Под лупой ${many}`} className="mx-auto h-56 w-auto max-w-full" />
      <ul className="mt-2 grid grid-cols-3 gap-2 text-xs text-surface-700 dark:text-surface-200">
        {GRAIN_LIST.map((grain) => (
          <li key={grain}><GrainSample variety={plant.variety} strainId={plant.strainId} grain={grain} /><span className="mt-1 block"><b>{samples[grain]}</b><br />{GRAIN_MEANING[grain]}</span></li>
        ))}
      </ul>
      <div className="mt-3 space-y-1 text-sm text-surface-700 dark:text-surface-200" role="status">
        {lines.map((line, i) => <p key={line} className={i === 0 ? 'font-bold' : ''}>{line}</p>)}
        {lines.length === 0 && <p>Сравните с образцами и решите сами: собирать или подождать.</p>}
      </div>
      {left !== null && (
        <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">
          Сорт: {STRAIN_STEPS[step].name.toLowerCase()}. Чем больше его урожаев вы собрали, тем точнее подсказка. <Link to="/help?topic=loupe" className="underline underline-offset-2">Подробнее</Link>
        </p>
      )}
      {!preview ? (
        <p className="mt-3 text-xs text-surface-600 dark:text-surface-300">Снять урожай можно со спелости {EARLIEST}%.</p>
      ) : !isEarly ? (
        <Button variant="success" className="mt-3 w-full" onClick={() => onHarvest(plant.plantId)}><Icon name="action.harvest" size="sm" /> Собрать сейчас</Button>
      ) : isSure ? (
        <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-surface-800 dark:bg-surface-700 dark:text-surface-100">
          <p>Урожай ещё не дозрел. Цена сейчас: {preview.reward.coins} мон., качество: {preview.quality}%. Спелый обычно дороже.</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsSure(false)}>Подождать</Button>
            <Button variant="success" size="sm" onClick={() => onHarvest(plant.plantId)}>Снять</Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" className="mt-3 w-full" onClick={() => setIsSure(true)}>Снять раньше срока</Button>
      )}
    </section>
  );
};
