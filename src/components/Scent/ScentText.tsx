import { describeAroma } from '../../config/seeds/scents';
import { findStrain } from '../../config/seeds/registry';
import { describeStrength } from '../../utils/scent';

/** «Цитрус с ноткой хвои, заметный: 74 из 100». Без силы – только сам запах */
export const ScentText = ({ strainId, strength }: { strainId: string; strength?: number }) => {
  const aroma = findStrain(strainId)?.aroma;
  if (!aroma || strength === undefined) return null;
  return <>{describeAroma(aroma)}, {describeStrength(strength)}: {strength} из 100</>;
};
