import { EQUIPMENT_SHOP } from '../config/equipment';
import type { Season } from '../types/game';

const getBoxType = (boxId: string | null | undefined) => EQUIPMENT_SHOP.boxes.find((b) => b.id === boxId)?.type;

/** Теплица стоит на улице, а бокс и горшки без бокса – в комнате */
export const isGreenhouse = (boxId: string | null | undefined): boolean => getBoxType(boxId) === 'greenhouse';

/** Горшки с открытого грунта на зиму переезжают в дом */
export const isWintering = (boxId: string | null | undefined, season: Season): boolean => getBoxType(boxId) === 'open' && season === 'winter';
