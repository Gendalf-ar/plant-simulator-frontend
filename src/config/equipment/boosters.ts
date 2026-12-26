import type { Booster } from '../../types/equipment';

export const boosters: Booster[] = [
  {
    id: 'booster-organic', kind: 'organic', name: 'Биогумус', price: 60, requiredLevel: 3,
    description: 'Органика кормит растение понемногу: питание расходуется на 35% медленнее до самого урожая. Вносите, пока растение молодое.',
  },
  {
    id: 'booster-root', kind: 'root', name: 'Стимулятор корней', price: 90, requiredLevel: 5,
    description: 'Крепкие корни ускоряют рост на 10% до самого урожая. Вносите до цветения, и чем раньше, тем больше пользы.',
  },
  {
    id: 'booster-bloom', kind: 'bloom', name: 'Бустер цветения', price: 200, requiredLevel: 7,
    description: 'Урожай на 15% больше. Вносите во время цветения. Окупается на урожае от 1400 монет.',
  },
  {
    id: 'booster-resin', kind: 'resin', name: 'Смоляной комплекс', price: 250, requiredLevel: 8,
    description: 'Только для конопли. Смолистость урожая на деление выше: розина больше, и он дороже. Вносите со второй половины цветения до созревания. Окупается на урожае от 1300 монет.',
  },
];
