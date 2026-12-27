import type { RarityKind } from '../../api/rarityApi';
import { findDecor } from '../../data/decor';
import { getEquipmentImage } from '../../data/imagePaths';
import { SeedPacket } from '../Art/SeedPacket';
import { DecorPicture } from '../Decor/DecorPicture';
import { Avatar } from '../UI/Avatar';

/** Как выглядит вещь из лавки */
export const RarityPicture = ({ id, kind }: { id: string; kind: RarityKind }) => {
  const decor = kind === 'decor' ? findDecor(id) : undefined;
  return (
    <span className="tile h-20 w-20 shrink-0 overflow-hidden">
      {kind === 'seeds' && <SeedPacket strainId={id} className="h-16 w-16" />}
      {kind === 'equipment' && <img src={getEquipmentImage(id)} alt="" className="h-16 w-16 object-contain" />}
      {decor && <DecorPicture item={decor} className="h-full w-full" />}
      {kind === 'frame' && <Avatar name="Я" frame={id} className="h-11 w-11 text-lg" />}
    </span>
  );
};
