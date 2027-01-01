import type { RarityInfo, RarityKind, TokenSource } from '../api/rarityApi';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { RARE_STRAINS } from '../config/seeds/rare';
import { findStrain } from '../config/seeds/registry';
import { findDecor } from './decor';

/** Рамки портрета в профиле */
export const FRAMES = [
  { id: 'frame-leaves', name: 'Рамка «Листва»' },
  { id: 'frame-gold', name: 'Золотая рамка' },
  { id: 'frame-berries', name: 'Рамка «Ягоды»' },
  { id: 'frame-newyear', name: 'Рамка «Новый год»' },
];

const EXTRA: Record<string, string> = {
  'can-copper': 'Поливает весь сад одним нажатием.',
  'pot-glazed': 'Двадцать расписных горшков, хватит на любой сад. С 6 уровня, чуть лучше большого горшка.',
  'led-dawn': 'Медная лампа с полным спектром. С 12 уровня, чуть лучше LED T4.',
};
const BY_KIND: Record<RarityKind, string> = {
  equipment: '',
  seeds: '',
  decor: 'Украшение для сада. Идёт в счёт прибавки к качеству урожая.',
  frame: 'Украшает ваш портрет. Её видят друзья, когда заходят к вам в сад.',
};

const findGear = (id: string) => [...EQUIPMENT_SHOP.tools, ...EQUIPMENT_SHOP.pots, ...EQUIPMENT_SHOP.lights].find((i) => i.id === id);

/** Название и описание вещи из лавки. undefined – игра старее сервера и такой вещи ещё не знает */
export const describeRarity = (id: string, kind: RarityKind): { name: string; text: string } | undefined => {
  const strain = kind === 'seeds' ? findStrain(id) : undefined;
  const name = {
    seeds: () => strain?.name,
    equipment: () => findGear(id)?.name,
    decor: () => findDecor(id)?.name,
    frame: () => FRAMES.find((f) => f.id === id)?.name,
  }[kind]();
  return name ? { name, text: strain?.description ?? EXTRA[id] ?? BY_KIND[kind] } : undefined;
};

/** Вещи из лавки не продаются */
export const isRareItem = (id: string) => id in EXTRA || RARE_STRAINS.some((s) => s.id === id);

/** Тип вещи для buyEquipment */
export const getGearType = (id: string): string => (id.startsWith('pot-') ? 'pot' : id.startsWith('led-') ? 'light' : 'tool');

export const SOURCE_LABELS: Record<TokenSource, { label: string; to: string }> = {
  event: { label: 'Главный приз события недели', to: '/event' },
  contest: { label: 'Участие в турнире недели', to: '/contest' },
  orders: { label: 'Каждые три выполненных заказа', to: '/rewards?tab=orders' },
  recognized: { label: 'Узнать сорт без названия', to: '/help?topic=unnamed' },
  help: { label: 'Полив сада друга', to: '/rewards?tab=friends' },
};

/** За узнанные сорта сервер пишет только после первого жетона, а знать о них нужно раньше */
export const fillSources = (week: RarityInfo['week']): RarityInfo['week'] =>
  (week.some((w) => w.source === 'recognized') ? week : [...week, { source: 'recognized', earned: 0, max: 2 }]);
