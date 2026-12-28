import type { Season } from '../types/game';
import type { PlantState } from '../types/plant';
import { getSeedPacket } from '../components/Art/plantFrames';
import { getBasilShare, getPollinatorShare, NEIGHBORS_PER_PLANT, POLLINATOR_BONUS } from './neighbors';

interface NeighborRow {
  id: string;
  image: string;
  name: string;
  work: string;
  effect: string;
}

/** Растения, которые сейчас помогают соседям */
export const getNeighborRows = (plants: PlantState[], boxId: string | null, season: Season): NeighborRow[] => {
  const bees = getPollinatorShare(plants, boxId, season);
  const basil = getBasilShare(plants);
  const more = (share: number) => (share < 1 ? `. Одного хватает на ${NEIGHBORS_PER_PLANT} соседей` : '');
  return [
    ...(bees > 0 ? [{ id: 'sunflower', image: getSeedPacket('sunflower'), name: 'Подсолнух', work: `зовёт шмелей к цветам${more(bees)}`, effect: `урожай до +${Math.round(POLLINATOR_BONUS * bees * 100)}%` }] : []),
    ...(basil > 0 ? [{ id: 'basil', image: getSeedPacket('basil'), name: 'Базилик', work: `отпугивает тлю и белокрылку${more(basil)}`, effect: basil < 1 ? 'частично' : 'весь сад' }] : []),
  ];
};
