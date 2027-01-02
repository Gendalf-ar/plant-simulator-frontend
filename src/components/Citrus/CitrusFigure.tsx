import { FRUIT_SIZE, getFruitScale, getPhaseHours } from '../../utils/citrus';
import type { CitrusTree } from '../../utils/citrus';
import { CITRUS_SHOTS, FRUIT_PLACES } from './citrusShots';

/** Высота дерева на каждом снимке */
const HEIGHTS = [46, 74, 104, 136];
const START = 0.13;

const ease = (v: number, from: number, to: number) => {
  const x = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return x * x * (3 - 2 * x);
};

/** Высота дерева в единицах сцены */
const getTreeHeight = (size: number): number => 46 + (90 * Math.max(0, size - START)) / (1 - START);

interface LayerProps {
  name: string;
  opacity: number;
}

const Layer = ({ name, opacity }: LayerProps) => {
  const box = CITRUS_SHOTS[name];
  if (!box || opacity < 0.01) return null;
  return <image href={`/images/citrus/${name}.webp`} x={box[0]} y={box[1]} width={box[2]} height={box[3]} opacity={Math.min(1, opacity)} style={{ transition: 'opacity .8s' }} />;
};

/** Какой снимок ближе к нынешней высоте. Накладывать соседние нельзя: дерево растёт днями, и всё это время были бы видны прозрачные листья */
const getFrame = (size: number, height: number): number => {
  if (size < FRUIT_SIZE) return 0;
  return height < 89 ? 1 : height < 120 ? 2 : 3;
};

/** Плоды висят поштучно: сколько их на дереве, столько и видно */
const Fruits = ({ tree, frame, p }: { tree: CitrusTree; frame: number; p: number }) => {
  const places = FRUIT_PLACES[frame - 1];
  if (!places) return null;
  const full = getFruitScale(tree);
  // Завязь с горошину, к середине срока плод уже в полный размер
  const size = tree.phase === 'set' ? 0.1 + 0.15 * p : 0.25 + (Math.min(1.25, full) - 0.25) * ease(p, 0, 0.75);
  const ripe = tree.phase === 'set' ? 0 : ease(p, 0.6, 0.97);
  return (
    <g>
      {places.slice(0, tree.fruits).map((place, i) => ({ place, i })).sort((a, b) => a.place[2] - b.place[2]).map(({ place: [x, y], i }) => (
        <g key={i} transform={`translate(${x} ${-y}) rotate(${((i * 7) % 5) * 4 - 8}) scale(${(size * (0.94 + ((i * 3) % 4) * 0.04)).toFixed(3)})`}>
          <Layer name={`one-${tree.kind}-g`} opacity={ripe > 0.98 ? 0 : 1} />
          <Layer name={`one-${tree.kind}-r`} opacity={ripe} />
        </g>
      ))}
    </g>
  );
};

const Crown = ({ tree, frame }: { tree: CitrusTree; frame: number }) => {
  const base = String(frame + 1);
  const { phase } = tree;
  const dry = ease(1 - tree.water / 25, 0.15, 1);
  const pale = (1 - ease(tree.food, 0, 22)) * 0.8;
  const p = phase === 'ripe' ? 1 : Math.min(1, tree.hours / getPhaseHours(tree));
  return (
    <g>
      <Layer name={base} opacity={dry < 0.5 ? 1 : 2 - 2 * dry} />
      <Layer name={`${base}-y`} opacity={pale} />
      <Layer name={`${base}-d`} opacity={dry * 1.6} />
      <Layer name={`${base}-buds`} opacity={phase === 'bud' ? ease(p, 0, 0.7) : phase === 'bloom' ? 1 - ease(p, 0.1, 0.4) : 0} />
      <Layer name={`${base}-bloom`} opacity={phase === 'bloom' ? ease(p, 0, 0.3) : phase === 'set' ? 1 - ease(p, 0, 0.6) : 0} />
      {(phase === 'set' || phase === 'fruit' || phase === 'ripe') && <Fruits tree={tree} frame={frame} p={p} />}
    </g>
  );
};

/** Цитрусовое дерево. Точка 0,0 – место, где ствол выходит из земли */
export const CitrusFigure = ({ tree }: { tree: CitrusTree }) => {
  const height = getTreeHeight(tree.size);
  const frame = getFrame(tree.size, height);
  const scale = height / HEIGHTS[frame];
  // Каждая обрезка делает крону гуще и шире
  const wide = 0.88 + 0.035 * (tree.order - 2);
  return <g transform={`scale(${(scale * wide).toFixed(4)} ${scale.toFixed(4)})`}><Crown tree={tree} frame={frame} /></g>;
};
