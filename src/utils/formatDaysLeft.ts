/** «последний день», «ещё 3 дня», «ещё 7 дней» */
export const formatDaysLeft = (days: number): string =>
  days <= 1 ? 'сегодня последний день' : `ещё ${days} ${days < 5 ? 'дня' : 'дней'}`;
