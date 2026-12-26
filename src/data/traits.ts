import type { TraitKey } from '../config/seeds/genetics';

export const TRAITS: { key: TraitKey; label: string; strong: string; weak: string }[] = [
  { key: 'speed', label: 'Скорость роста', strong: 'Быстрый', weak: 'Медленный' },
  { key: 'yield', label: 'Урожайность', strong: 'Урожайный', weak: 'Мало плодов' },
  { key: 'price', label: 'Ценность плодов', strong: 'Дорогие плоды', weak: 'Дешёвые плоды' },
  { key: 'hardiness', label: 'Выносливость', strong: 'Выносливый', weak: 'Капризный' },
  { key: 'thrift', label: 'Экономность', strong: 'Экономный', weak: 'Прожорливый' },
];
