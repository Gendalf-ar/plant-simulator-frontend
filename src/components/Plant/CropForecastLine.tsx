import { Link } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import type { PlantState } from '../../types/plant';
import { getCropForecast, getStrainKnowledge, STRAIN_STEPS } from '../../utils/cropForecast';
import { isDead } from '../../utils/flooding';
import { isRipe } from '../../utils/plantNeeds';

const show = (value: number) => value.toLocaleString('ru-RU');
const MUTED = 'mt-1 text-xs text-surface-600 dark:text-surface-300';

const describeLeft = (left: number): string => (left === 1 ? 'После следующего урожая' : `Ещё через ${left} урожая`);

/** Прогноз урожая. Чем чаще игрок выращивал сорт, тем он точнее */
export const CropForecastLine = ({ plant }: { plant: PlantState }) => {
  const game = useGameStore();
  if (plant.stage === 'seed' || isDead(plant) || isRipe(plant)) return null;
  const { step, left } = getStrainKnowledge(game, plant.strainId);
  const forecast = getCropForecast(plant);
  return (
    <section aria-label="Прогноз урожая" className="rounded-xl bg-surface-50 p-3 text-sm text-surface-700 dark:bg-surface-700 dark:text-surface-200">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-bold text-surface-800 dark:text-surface-100">Прогноз урожая</h3>
        <span className="text-xs font-medium">Сорт: {STRAIN_STEPS[step].name.toLowerCase()}</span>
      </div>
      {forecast ? (
        <>
          <p className="mt-1">
            <b className="whitespace-nowrap">{show(forecast.coins[0])}–{show(forecast.coins[1])} монет</b>, качество <span className="whitespace-nowrap">{forecast.quality[0]}–{forecast.quality[1]}%</span>.
            {forecast.inSeason === 'yes' && ' Созреет в свой сезон, надбавка уже учтена.'}
            {forecast.inSeason === 'maybe' && ' К сбору может смениться сезон, а с ним и цена.'}
          </p>
          <p className={MUTED}>Если ухаживать так же, как сейчас. Больше всего даст сбор в лучший момент.{left !== null && ` ${describeLeft(left)} прогноз станет точнее.`}</p>
        </>
      ) : (
        <p className="mt-1">Вырастите этот сорт хотя бы раз, и игра начнёт предсказывать его урожай. <Link to="/help?topic=knowledge" className="underline underline-offset-2">Подробнее</Link></p>
      )}
    </section>
  );
};
