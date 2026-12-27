import { getStrainLook } from '../../config/seeds/look';
import { HarvestFruit } from './PlantFigure';

/** Плод или соцветие сорта */
export const StrainPicture = ({ strainId, className }: { strainId: string; className?: string }) => {
  const look = getStrainLook(strainId);
  return look && (
    <svg viewBox="-26 -28 52 56" className={className} aria-hidden="true">
      <HarvestFruit variety={look.variety} color={look.fruit} form={look.form} />
    </svg>
  );
};
