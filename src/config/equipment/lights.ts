import type { Light } from '../../types/equipment';

export const lights: Light[] = [
  // LED
  { id: 'led-t1', name: 'LED T1 (базовая)', type: 'led', power: 50, lightEfficiency: 1.1, heatOutput: 0.08, spectrumType: 'full', tier: 1, dimmable: false, spectrumModes: ['full'], price: 1500 },
  { id: 'led-t2', name: 'LED T2 (начальная)', type: 'led', power: 80, lightEfficiency: 1.2, heatOutput: 0.1, spectrumType: 'full', tier: 2, dimmable: false, spectrumModes: ['full'], price: 3000 },
  { id: 'led-t3', name: 'LED T3 (средняя)', type: 'led', power: 100, lightEfficiency: 1.3, heatOutput: 0.12, spectrumType: 'full', tier: 3, dimmable: true, spectrumModes: ['veg', 'flower', 'full'], price: 6500 },
  { id: 'led-t4', name: 'LED T4 (продвинутая)', type: 'led', power: 150, lightEfficiency: 1.5, heatOutput: 0.15, spectrumType: 'full', tier: 4, dimmable: true, spectrumModes: ['veg', 'flower', 'full'], price: 15000 },
  { id: 'led-t5', name: 'LED T5 (топовая)', type: 'led', power: 200, lightEfficiency: 1.8, heatOutput: 0.18, spectrumType: 'full', tier: 5, dimmable: true, spectrumModes: ['veg', 'flower', 'full'], price: 30000 },
  // HPS
  { id: 'hps-t2', name: 'HPS T2 (начальная)', type: 'hps', power: 150, lightEfficiency: 1.3, heatOutput: 0.3, spectrumType: 'flower', tier: 2, dimmable: false, spectrumModes: ['flower'], price: 2500 },
  { id: 'hps-t3', name: 'HPS T3 (средняя)', type: 'hps', power: 250, lightEfficiency: 1.5, heatOutput: 0.4, spectrumType: 'flower', tier: 3, dimmable: false, spectrumModes: ['flower'], price: 4500 },
  { id: 'hps-t4', name: 'HPS T4 (продвинутая)', type: 'hps', power: 400, lightEfficiency: 1.7, heatOutput: 0.5, spectrumType: 'flower', tier: 4, dimmable: false, spectrumModes: ['flower'], price: 7000 },
  // Люминесцентные
  { id: 'fluo-t1', name: 'Люминесцентная T1 (базовая)', type: 'fluorescent', power: 40, lightEfficiency: 0.9, heatOutput: 0.15, spectrumType: 'veg', tier: 1, dimmable: false, spectrumModes: ['veg'], price: 1200 },
  { id: 'fluo-t2', name: 'Люминесцентная T2 (средняя)', type: 'fluorescent', power: 60, lightEfficiency: 1.1, heatOutput: 0.2, spectrumType: 'veg', tier: 2, dimmable: false, spectrumModes: ['veg'], price: 2500 },
  // Старые лампы для совместимости с инвентарём
  { id: 'light-led', name: 'LED лампа (старая)', type: 'led', power: 100, lightEfficiency: 1.3, heatOutput: 0.1, spectrumType: 'full', tier: 3, dimmable: false, spectrumModes: ['full'], price: 3000 },
  { id: 'light-hps', name: 'HPS лампа (старая)', type: 'hps', power: 250, lightEfficiency: 1.5, heatOutput: 0.4, spectrumType: 'flower', tier: 3, dimmable: false, spectrumModes: ['flower'], price: 4500 },
  { id: 'light-fluorescent', name: 'Люминесцентная лампа (старая)', type: 'fluorescent', power: 60, lightEfficiency: 1.1, heatOutput: 0.2, spectrumType: 'veg', tier: 2, dimmable: false, spectrumModes: ['veg'], price: 2500 },
];