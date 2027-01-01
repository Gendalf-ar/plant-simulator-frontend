import { getStrainLook } from '../../config/seeds/look';
import { findStrain } from '../../config/seeds/registry';
import { isUnnamed } from '../../config/seeds/unnamed';
import { getSeedPacket } from './plantFrames';
import { PlainPacket } from './PlainPacket';

/** Цветная полоса на пакете, куда печатается название. Размеры в единицах снимка */
const LABEL = { x: 17.2, y: 10.1, width: 31, height: 12.6 };
/** Полоса наклонена так же, как пакет на снимке */
const LABEL_TILT = 'matrix(1 -0.080 0.036 1 -20.19 -46.8)';
const CHAR_WIDTH = 0.66;
const LINE_HEIGHT = 1.02;
const ONE_LINE_CHARS = 9;

/** Длинное название делится на две примерно равные строки. Уточнение в скобках на пакет не помещается */
const splitName = (name: string): string[] => {
  const short = name.replace(/\s*\(.*\)/, '');
  const words = short.match(/[^\s-]+[\s-]*/g) ?? [short];
  if (short.length <= ONE_LINE_CHARS || words.length < 2) return [short];
  const options = words.slice(1).map((_, i) => [words.slice(0, i + 1).join('').trim(), words.slice(i + 1).join('')]);
  const getWidth = (lines: string[]) => Math.max(...lines.map((line) => line.length));
  return options.reduce((best, lines) => (getWidth(lines) < getWidth(best) ? lines : best));
};

/** Пакет семян с названием сорта */
export const SeedPacket = ({ strainId, className = '' }: { strainId: string; className?: string }) => {
  const look = getStrainLook(strainId);
  if (!look) return null;
  // Картинка на пакете выдала бы сорт
  if (isUnnamed(strainId)) return <PlainPacket className={className} />;
  const lines = splitName(findStrain(strainId)!.name);
  const longest = Math.max(...lines.map((line) => line.length));
  const size = Math.min(8.5, LABEL.height / (lines.length * LINE_HEIGHT), LABEL.width / (longest * CHAR_WIDTH));
  return (
    <svg viewBox="-26.8 -49.9 54.3 56.8" className={className} aria-hidden="true">
      <image href={getSeedPacket(look.variety, look.fruit, look.form)} x={-26.8} y={-49.9} width={54.3} height={56.8} preserveAspectRatio="xMinYMin" />
      <g transform={LABEL_TILT} fill="#fff" fontSize={size} fontWeight={800} textAnchor="middle">
        {lines.map((line, i) => (
          <text key={i} x={LABEL.x} y={LABEL.y + size * (0.35 + (i - (lines.length - 1) / 2) * LINE_HEIGHT)}>{line}</text>
        ))}
      </g>
    </svg>
  );
};
