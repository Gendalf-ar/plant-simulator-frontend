/** «в 14:05» для сегодняшнего времени, иначе «25 дек. в 14:05» */
export const formatSavedAt = (timestamp: number): string => {
  const date = new Date(timestamp);
  const time = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  if (date.toDateString() === new Date().toDateString()) return `в ${time}`;
  return `${date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })} в ${time}`;
};
