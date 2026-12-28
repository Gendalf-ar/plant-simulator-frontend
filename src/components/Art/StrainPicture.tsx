import { getLook, getStrainLook } from '../../config/seeds/look';
import type { SeedStrain } from '../../config/seeds/types';
import { HarvestFruit } from './PlantFigure';

/** Плод или соцветие сорта. strain – для сортов, которых у игрока ещё нет */
export const StrainPicture = ({ strainId, strain, className }: { strainId?: string; strain?: SeedStrain; className?: string }) => {
  const look = strain ? getLook(strain) : getStrainLook(strainId);
  return look && (
    <svg viewBox="-26 -28 52 56" className={className} aria-hidden="true">
      <HarvestFruit variety={look.variety} color={look.fruit} form={look.form} />
    </svg>
  );
};
