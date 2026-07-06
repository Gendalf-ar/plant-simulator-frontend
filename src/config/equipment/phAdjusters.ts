import type { PHAdjuster } from '../../types/equipment';

export const phAdjusters: PHAdjuster[] = [
  {
    id: 'ph-up',
    name: 'PH+ (повышение)',
    type: 'up',
    price: 15,
    requiredLevel: 1,
    strength: 0.1,
    volumePerUnit: 1000,
  },
  {
    id: 'ph-down',
    name: 'PH- (понижение)',
    type: 'down',
    price: 15,
    requiredLevel: 1,
    strength: 0.1,
    volumePerUnit: 1000,
  },
  {
    id: 'ph-up-adv',
    name: 'PH+ продвинутый',
    type: 'up',
    price: 30,
    requiredLevel: 8,
    strength: 0.2,
    volumePerUnit: 1000,
  },
  {
    id: 'ph-down-adv',
    name: 'PH- продвинутый',
    type: 'down',
    price: 30,
    requiredLevel: 8,
    strength: 0.2,
    volumePerUnit: 1000,
  },
];