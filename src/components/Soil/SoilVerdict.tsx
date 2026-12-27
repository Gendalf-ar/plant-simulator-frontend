import { SOIL_TASTES } from '../../data/soil';
import type { PlantVariety } from '../../types/plant';
import { formatFit, getSoilFit } from '../../utils/soil';
import type { Recipe, SoilFit } from '../../utils/soil';

const ADVICE: Record<NonNullable<SoilFit['trouble']>, string> = {
  dense: 'Корням мало воздуха: добавьте перлит или керамзит.',
  loose: 'Слишком рыхлая: уберите часть перлита или керамзита.',
  hungry: 'Плохо держит удобрения: добавьте торф или вермикулит.',
};

/** Что смесь даст выбранной культуре и как её улучшить */
export const SoilVerdict = ({ recipe, variety }: { recipe: Recipe; variety: PlantVariety }) => {
  const fit = getSoilFit(recipe, variety);
  const good = fit.score > 0;
  const { forWhom } = SOIL_TASTES[variety];
  return (
    <div className={`rounded-lg p-3 text-sm ${good ? 'bg-primary-50 text-primary-800 dark:bg-primary-900/40 dark:text-primary-200' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300'}`}>
      <p className="font-bold">{fit.score > 0.95 ? 'Отлично' : good ? 'Подходит' : 'Не подходит'} для {forWhom}: {formatFit(fit)}</p>
      {fit.trouble && <p className="mt-1">{ADVICE[fit.trouble]}</p>}
    </div>
  );
};
