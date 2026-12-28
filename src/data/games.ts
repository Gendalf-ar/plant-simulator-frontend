import { SEED_STRAINS } from '../config/seeds';
import { isOutdoorOnly } from '../utils/neighbors';
import { BREEDING_LEVEL } from '../config/seeds/breeding';
import type { SeedStrain } from '../config/seeds/types';
import { isHerb } from '../config/seeds/waves';

export type GameId = 'ph' | 'sort' | 'pollen' | 'prune';

/** Столько результатов в день можно обменять на награду, на все игры вместе */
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
  {
    id: 'pollen', name: 'Опыление', about: 'Проведите шмеля по цветам одной линией.',
    rules: [
      'Ведите пальцем через все цветы нужной культуры и не отрывайте его.',
      'Чужие цветы облетайте: каждый добавляет две секунды.',
      'Так и в природе: чужая пыльца цветку не подходит, поэтому шмель за один вылет обычно держится одной культуры.',
    ],
    bonus: `и порция пыльцы, с ${BREEDING_LEVEL} уровня`,
  },
  {
    id: 'prune', name: 'Подрезка', about: 'Уберите с пяти кустов томата всё лишнее.',
    rules: [
      'Нажимайте на жёлтые листья и на побеги, которые растут вверх между стеблем и листом. Их называют пасынками.',
      'Не трогайте верхушку, здоровые листья, цветы и плоды: ошибка добавляет две секунды.',
      'Без пасынков куст тратит силы на плоды, а не на лишнюю зелень.',
    ],
    bonus: 'и флакон удобрения',
  },
];

/** Монеты и опыт за результат. Все три попытки вместе – не больше 5% дневного дохода */
export const getGameReward = (level: number, stars: number) => {
  const capped = Math.min(level, TOP_LEVEL);
  const share = STAR_SHARE[stars] ?? 0;
  return { coins: Math.round((15 + 4 * capped ** 2) * share), exp: Math.round((5 + 3 * capped) * share) };
};

/** Сорта, которые не дороже самой награды */
const getGiftStrains = (level: number): SeedStrain[] => {
  const { coins } = getGameReward(level, 3);
  const open = SEED_STRAINS.filter((s) => s.requiredLevel <= level && !isOutdoorOnly(s.category)).sort((a, b) => a.price - b.price);
  const fitting = open.filter((s) => s.price <= coins);
  return fitting.length > 0 ? fitting : open.slice(0, 1);
};

export const pickGiftSeed = (level: number, random = Math.random()): SeedStrain => {
  const list = getGiftStrains(level);
  return list[Math.floor(random * list.length)];
};

/** Пыльца сорта, для которого ещё есть место. Травы не скрещивают */
export const pickGiftPollen = (level: number, hasRoom: (strainId: string) => boolean, random = Math.random()): SeedStrain | undefined => {
  const list = getGiftStrains(level).filter((s) => !isHerb(s.category) && hasRoom(s.id));
  return list[Math.floor(random * list.length)];
};
