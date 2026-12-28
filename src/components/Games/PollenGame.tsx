import { useEffect, useReducer, useRef } from 'react';
import type { PointerEvent } from 'react';
import { useFrames } from '../../hooks/useFrames';
import { PlantVariety } from '../../types/plant';
import type { Point } from '../../utils/geometry';
import { createPollenGame, getPollenStars, MEADOW, playPollen, POLLEN_MISTAKE_SECONDS, POLLEN_TIME } from '../../utils/pollenGame';
import { GameFrame } from './GameFrame';
import type { GameProps } from './types';

/** Кого опыляем и чей это цветок */
const NAMES: Partial<Record<PlantVariety, [what: string, whose: string]>> = {
  [PlantVariety.TOMATO]: ['томат', 'томата'],
  [PlantVariety.STRAWBERRY]: ['клубнику', 'клубники'],
  [PlantVariety.SUNFLOWER]: ['подсолнух', 'подсолнуха'],
  [PlantVariety.CACTUS]: ['кактус', 'кактуса'],
};
const FLOWER_SIZE = 62;
const BEE = { width: 30, height: 45 };
const HOME: Point = { x: MEADOW.width / 2, y: MEADOW.height - 6 };
const getFlower = (variety: PlantVariety) => `/images/games/flower-${variety}.webp`;

/** Шмель смотрит туда, куда летит */
const getAngle = (line: Point[]): number => {
  const to = line.at(-1);
  const from = line.at(-3) ?? line[0];
  if (!to || !from || (to.x === from.x && to.y === from.y)) return 0;
  return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 90;
};

export const PollenGame = ({ title, onQuit, onFinish }: GameProps) => {
  const [game, act] = useReducer(playPollen, undefined, () => createPollenGame());
  const { meadows, index, visited, line, wrong, isBroken, time, isOver } = game;
  const svg = useRef<SVGSVGElement>(null);
  useFrames(!isOver, (seconds) => act({ type: 'tick', seconds }));
  useEffect(() => {
    if (isOver) onFinish({ stars: getPollenStars(game), seconds: time, isComplete: index === meadows.length });
  }, [isOver, game, time, index, meadows.length, onFinish]);

  const { target, blooms } = meadows[Math.min(index, meadows.length - 1)];
  const left = blooms.filter((b) => b.variety === target).length - visited.length;
  const bee = line.at(-1) ?? HOME;

  const getPoint = (e: PointerEvent): Point | null => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return { x, y };
  };
  const start = (e: PointerEvent<SVGSVGElement>) => {
    const to = getPoint(e);
    if (!to) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    act({ type: 'start', to });
  };
  const move = (e: PointerEvent) => {
    const to = getPoint(e);
    if (to) act({ type: 'move', to });
  };
  const stop = () => act({ type: 'stop' });

  return (
    <GameFrame title={title} progress={`${index} из ${meadows.length}`} seconds={time} limit={POLLEN_TIME} onQuit={onQuit}>
      <div className="mt-3 flex items-center justify-center gap-2">
        <img src={getFlower(target)} alt="" draggable={false} className="h-12 w-12 object-contain" />
        <p>Опылите <b>{NAMES[target]?.[0]}</b>, осталось цветов: <b className="tabular-nums">{left}</b></p>
      </div>
      <svg
        ref={svg}
        viewBox={`0 0 ${MEADOW.width} ${MEADOW.height}`}
        role="img"
        aria-label={`Поле с цветами. Проведите линию через все цветы ${NAMES[target]?.[1]}`}
        className="mt-2 max-h-[66vh] w-full cursor-pointer touch-none rounded-3xl bg-[#c3dcab] shadow-card dark:bg-[#33482f]"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
      >
        {blooms.map((bloom, i) => (
          <g key={`${index}-${i}`} transform={`translate(${bloom.x} ${bloom.y})`}>
            {visited.includes(i) && <circle r={33} fill="#ffe27a" opacity={0.75} />}
            {wrong === i && <circle r={33} fill="#e5483d" opacity={0.55} />}
            <image href={getFlower(bloom.variety)} x={-FLOWER_SIZE / 2} y={-FLOWER_SIZE / 2} width={FLOWER_SIZE} height={FLOWER_SIZE} />
          </g>
        ))}
        <polyline points={line.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={line.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#e39a10" strokeWidth={4.5} strokeDasharray="0.1 9" strokeLinecap="round" strokeLinejoin="round" />
        <g transform={`translate(${bee.x} ${bee.y}) rotate(${getAngle(line)})`} className="pointer-events-none">
          {[-1, 1].map((side) => (
            <g key={side} transform={`translate(${side * 5} -4) scale(${side} 1)`}>
              <g className="bee-wing">
                <ellipse cx={15} cy={3} rx={16} ry={6.5} transform="rotate(-14)" fill="#fff" fillOpacity={0.72} stroke="#7d8d95" strokeWidth={0.8} />
                <ellipse cx={11} cy={9} rx={11} ry={5} transform="rotate(22)" fill="#fff" fillOpacity={0.6} stroke="#7d8d95" strokeWidth={0.8} />
              </g>
            </g>
          ))}
          <image href="/images/games/bumblebee.webp" x={-BEE.width / 2} y={-BEE.height / 2} width={BEE.width} height={BEE.height} />
        </g>
      </svg>
      <p role="status" className="min-h-12 py-3 text-center text-sm font-bold">
        {wrong !== null ? <span className="text-red-700 dark:text-red-300">Это цветок {NAMES[blooms[wrong].variety]?.[1]}, плюс {POLLEN_MISTAKE_SECONDS} секунды</span>
          : isBroken ? 'Линия прервалась. Проведите её заново, не отрывая палец.' : ''}
      </p>
    </GameFrame>
  );
};
