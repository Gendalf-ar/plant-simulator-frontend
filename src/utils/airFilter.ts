import { EQUIPMENT_SHOP } from '../config/equipment';

interface AirSetup {
  exhaustId?: string | null;
  variableExhaustId?: string | null;
  exhaustMode?: 'off' | 'on' | 'auto';
  /** Скорость регулируемой вытяжки: 0 – самая тихая, 100 – полная */
  exhaustCurrentPower?: number | null;
  filterId?: string | null;
}

/** Сколько воздуха гонят обе вытяжки, м³/ч */
export const getAirflow = ({ exhaustId, variableExhaustId, exhaustMode, exhaustCurrentPower }: AirSetup): number => {
  const exhaust = EQUIPMENT_SHOP.ventilations.find((v) => v.id === exhaustId)?.power ?? 0;
  const vario = EQUIPMENT_SHOP.variableExhausts.find((v) => v.id === variableExhaustId);
  if (!vario || exhaustMode === 'off') return exhaust;
  return exhaust + vario.minPower + ((vario.maxPower - vario.minPower) * (exhaustCurrentPower ?? 0)) / 100;
};

/**
 * Что даёт угольный фильтр. Без вытяжки через него не идёт воздух, а если вытяжки гонят больше,
 * чем он успевает очистить, бонус уменьшается во столько же раз
 */
export const getFilterEffect = (setup: AirSetup) => {
  const filter = EQUIPMENT_SHOP.carbonFilters.find((f) => f.id === setup.filterId);
  const airflow = getAirflow(setup);
  const share = filter && airflow > 0 ? Math.min(1, filter.airflow / airflow) : 0;
  return {
    airflow,
    /** Какая доля воздуха проходит очистку, 0–1 */
    share,
    growthMultiplier: 1 + ((filter?.bonusGrowth ?? 1) - 1) * share,
    healthBonus: (filter?.bonusHealth ?? 0) * share,
    /** Прибавка к качеству урожая, % */
    quality: (filter?.bonusQuality ?? 0) * share,
  };
};
