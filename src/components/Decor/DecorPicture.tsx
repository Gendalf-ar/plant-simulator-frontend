import { isGiftOnly, TALL_FIGURES } from '../../data/decor';
import type { DecorItem, DecorKind } from '../../data/decor';
import { OutdoorBackdrop } from '../Art/EquipmentFigures';
import { LazyFigure } from './LazyFigure';
import { FenceLayer, GarlandLayer, PathLayer, RugLayer, WallLayer } from './DecorFigures';

/** Какой кусочек картинки сада показать в плитке */
const CROP: Record<DecorKind, string> = {
  figure: '-30 -64 60 72',
  garland: '78 -14 64 64',
  view: '190 70 170 170',
  fence: '16 192 62 62',
  path: '20 262 46 46',
  wall: '20 20 100 100',
  rug: '30 212 150 150',
};

export const DecorPicture = ({ item, className = '' }: { item: DecorItem; className?: string }) => {
  const { id, kind } = item;
  return (
  <svg viewBox={TALL_FIGURES.includes(id) ? '-45 -108 90 116' : isGiftOnly(item) && kind === 'figure' ? '-35 -66 70 70' : CROP[kind]} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
    {kind === 'figure' && <LazyFigure id={id} night={false} />}
    {kind === 'garland' && <GarlandLayer id={id} night={false} />}
    {kind === 'view' && <OutdoorBackdrop night={false} season="summer" weather="sunny" view={id} />}
    {kind === 'fence' && <FenceLayer id={id} />}
    {kind === 'path' && <PathLayer id={id} />}
    {kind === 'wall' && <WallLayer id={id} />}
    {kind === 'rug' && <RugLayer id={id} />}
  </svg>
  );
};
