import type { CarbonFilter } from '../../types/equipment';

/** Ставятся на вытяжку и складываются с её бонусом. Как считается отдача, видно в utils/airFilter.ts */
export const carbonFilters: CarbonFilter[] = [
  { id: 'filter-carbon-100', name: 'Угольный фильтр 100', airflow: 100, bonusHealth: 3, bonusGrowth: 1.02, bonusQuality: 1, price: 6500, requiredLevel: 6 },
  { id: 'filter-carbon-400', name: 'Угольный фильтр 400', airflow: 400, bonusHealth: 7, bonusGrowth: 1.05, bonusQuality: 2, price: 52000, requiredLevel: 12 },
  { id: 'filter-carbon-800', name: 'Угольный фильтр 800', airflow: 800, bonusHealth: 12, bonusGrowth: 1.08, bonusQuality: 4, price: 240000, requiredLevel: 18 },
];
