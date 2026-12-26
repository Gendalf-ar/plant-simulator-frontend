import type { Ice, Separator, WashBag } from '../../types/equipment';

export const SIFTER: Separator = {
  id: 'trichome-sifter', name: 'Сеялка для трихом', price: 16000, requiredLevel: 7, loadGrams: 30,
  description: 'Барабан с тонкой сеткой вытряхивает трихомы из сухих цветов. Получается сифт.',
};

export const WASHER: Separator = {
  id: 'wash-machine', name: 'Машинка для стирки', price: 45000, requiredLevel: 9, loadGrams: 40,
  description: 'Перемешивает цветы со льдом. Трихомы отрываются и оседают в мешках: получается бабл хэш.',
};

export const ICE: Ice = {
  id: 'wash-ice', name: 'Лёд', packSize: 5, price: 100, requiredLevel: 9,
  description: 'На одну стирку уходит одно ведёрко.',
};

/** Цвет мешка подсказывает размер сетки */
export const BAG_COLORS = { 120: '#e2574c', 75: '#f0a92b', 50: '#4a86c9', 25: '#7a6bc0' } as const;

const bag = (micron: WashBag['micron'], price: number, description: string): WashBag => ({
  id: `wash-bag-${micron}`, name: `Мешок для стирки ${micron} мкм`, micron, price, requiredLevel: 9, description,
});

export const extraction: (Separator | WashBag | Ice)[] = [
  SIFTER,
  WASHER,
  ICE,
  bag(120, 500, 'Стоит первым и ловит крупный сор. Без него сор попадёт в следующий мешок.'),
  bag(75, 1200, 'Собирает самую чистую и дорогую фракцию.'),
  bag(50, 900, 'Собирает хорошую фракцию из трихом помельче.'),
  bag(25, 600, 'Последний мешок: ловит мелочь, которая иначе уйдёт с водой.'),
];
