/** Монеты для показа: миллионы коротко, остальное с пробелами. Округляем вниз, чтобы не обещать лишнего */
export const formatCoins = (coins: number): string =>
  coins >= 1_000_000
    ? `${(Math.floor(coins / 10_000) / 100).toLocaleString('ru-RU')}\u00a0млн`
    : Math.floor(coins).toLocaleString('ru-RU');
