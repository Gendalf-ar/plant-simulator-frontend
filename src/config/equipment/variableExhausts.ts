import type { VariableExhaust } from '../../types/equipment';

export const variableExhausts: VariableExhaust[] = [
  { id: 'vexhaust-small', name: 'Вытяжка Vario 100', minPower: 50, maxPower: 150, speedControl: true, price: 5000 },
  { id: 'vexhaust-medium', name: 'Вытяжка Vario 200', minPower: 100, maxPower: 250, speedControl: true, price: 8500 },
  { id: 'vexhaust-large', name: 'Вытяжка Vario 400', minPower: 200, maxPower: 400, speedControl: true, price: 15000 },
];