import { SEED_STRAINS } from '../config/seeds';
import type { SeedStrain } from '../config/seeds/types';

export type GameId = 'ph' | 'sort';

/** Столько результатов в день можно обменять на награду, на обе игры вместе */
export const DAILY_TRIES = 3;
/** Дальше награда не растёт */
const TOP_LEVEL = 30;
/** Доля полной награды за одну, две и три звезды */
const STAR_SHARE = [0, 0.4, 0.7, 1];
/** Как часто за три звезды в «Сортировке» попадается семя */
export const SEED_CHANCE = 0.2;

export const GAMES: { id: GameId; name: string; about: string; rules: string[]; bonus: string }[] = [
  {
    id: 'ph', name: 'Точный pH', about: 'Доведите воду в пяти сосудах до нужного pH.',
    rules: [
      'Держите кнопку, чтобы лить. Кислота снижает pH, щёлочь повышает.',
      'Отпускайте чуть раньше: капли размешиваются не сразу.',
      'В большом сосуде pH меняется медленнее.',
    ],
    bonus: 'и флакон регулятора pH',
  },
  {
    id: 'sort', name: 'Сортировка', about: 'Разложите двадцать семян по пакетам.',
    rules: [
      'Посмотрите на семя и нажмите на пакет с его культурой.',
      'Семена нарисованы похожими на настоящие, поэтому их легко запомнить.',
      'Ошибка добавляет две секунды.',
    ],
    bonus: 'и иногда семя',
  },
];

/** Монеты и опыт за результат. Все три попытки вместе – не больше 5% дневного дохода */
export const getGameReward = (level: number, stars: number) => {
  const capped = Math.min(level, TOP_LEVEL);
  const share = STAR_SHARE[stars] ?? 0;
  return { coins: Math.round((15 + 4 * capped ** 2) * share), exp: Math.round((5 + 3 * capped) * share) };
};

/** Семя в подарок стоит не дороже самой награды */
export const pickGiftSeed = (level: number, random = Math.random()): SeedStrain => {
  const { coins } = getGameReward(level, 3);
  const open = SEED_STRAINS.filter((s) => s.requiredLevel <= level).sort((a, b) => a.price - b.price);
  const fitting = open.filter((s) => s.price <= coins);
  const list = fitting.length > 0 ? fitting : open.slice(0, 1);
  return list[Math.floor(random * list.length)];
};
