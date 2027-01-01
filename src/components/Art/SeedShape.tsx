/** Для этих культур есть снимки семян, остальные нарисованы */
const SHOTS = ['cactus', 'cucumber', 'pepper', 'tomato', 'weed'];

const SHAPES: Record<string, { path: string; fill: string; dark: string; light: string }> = {
  strawberry: { path: 'M 0 -9 C 5 -5 7 0 6 4 C 5 8 -5 8 -6 4 C -7 0 -5 -5 0 -9 Z', fill: '#c98f4a', dark: '#8a5a26', light: '#f0c98c' },
  basil: { path: 'M 0 -10 C 6 -9 8 -3 7 3 C 6 9 -6 9 -7 3 C -8 -3 -6 -9 0 -10 Z', fill: '#3a322e', dark: '#171210', light: '#8c8079' },
  mint: { path: 'M 0 -7 C 5 -7 7 -2 6 2 C 5 7 -5 7 -6 2 C -7 -2 -5 -7 0 -7 Z', fill: '#7a4d2c', dark: '#472a15', light: '#c19065' },
  sunflower: { path: 'M 0 -14 C 7 -7 9 1 7 7 C 5 12 -5 12 -7 7 C -9 1 -7 -7 0 -14 Z', fill: '#3b3a40', dark: '#1b1a1f', light: '#e9e6df' },
};

/** Семя крупно. 0,0 – середина, высота не больше 34 */
export const SeedShape = ({ variety = 'tomato' }: { variety?: string }) => {
  const shape = SHAPES[variety];
  if (!shape) return <image href={`/images/seeds/seed-${SHOTS.includes(variety) ? variety : 'tomato'}.webp`} x={-17} y={-17} width={34} height={34} />;
  const { path, fill, dark, light } = shape;
  return (
    <g strokeLinecap="round" fill="none">
      <path d={path} fill={fill} stroke={dark} strokeWidth={1.2} />
      {variety === 'sunflower'
        ? <path d="M -3.6 -6 C -5 0 -5 5 -3.6 9 M 0 -11 V 10 M 3.6 -6 C 5 0 5 5 3.6 9" stroke={light} strokeWidth={1.4} />
        : <path d="M -3 -4 C -4.4 -1 -4.4 2 -3.4 4" stroke={light} strokeWidth={1.6} opacity={0.8} />}
    </g>
  );
};
