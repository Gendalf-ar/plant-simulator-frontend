import { getStrainLook } from '../../config/seeds/look';
import { getSeedPacket } from './plantFrames';

/** Пакет семян сорта */
export const SeedPacket = ({ strainId, className = '' }: { strainId: string; className?: string }) => {
  const look = getStrainLook(strainId);
  return look && <img src={getSeedPacket(look.variety, look.fruit, look.form)} alt="" className={`object-contain ${className}`} />;
};
