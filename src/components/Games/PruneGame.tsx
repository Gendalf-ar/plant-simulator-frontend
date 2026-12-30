import { useEffect, useReducer, useRef } from 'react';
import type { PointerEvent } from 'react';
import { m as motion } from 'framer-motion';
import { useFrames } from '../../hooks/useFrames';
import { BUSH, createPruneGame, getPruneStars, isExtra, PART_BOXES, playPrune, PRUNE_MISTAKE_SECONDS, PRUNE_TIME } from '../../utils/pruneGame';
import type { Part, PartKind } from '../../utils/pruneGame';
import { GameFrame } from './GameFrame';
import type { GameProps } from './types';

const WRONG: Partial<Record<PartKind, string>> = {
  leaf: 'Этот лист здоровый',
  leaf2: 'Этот лист здоровый',
  fruit: 'Это плоды',
  green: 'Это плоды, они ещё спеют',
  bloom: 'Это цветы, из них будут плоды',
  top: 'Это верхушка, без неё куст не растёт',
};
/** Листья сзади, кисти и пасынки спереди */
const LAYERS: PartKind[] = ['leaf', 'leaf2', 'yellow', 'top', 'fruit', 'green', 'bloom', 'shoot'];
const HINTS: { kind: PartKind; name: string }[] = [{ kind: 'shoot', name: 'побеги' }, { kind: 'yellow', name: 'жёлтые листья' }];
const getImage = (kind: PartKind | 'stem') => `/images/games/${kind}.webp`;

const Picture = ({ kind }: { kind: PartKind | 'stem' }) => {
  const [x, y, width, height] = PART_BOXES[kind];
  return <image href={getImage(kind)} x={x} y={y} width={width} height={height} />;
};

const PartView = ({ part, isWrong }: { part: Part; isWrong: boolean }) => (
  <g transform={`translate(0 ${BUSH.height - part.y}) scale(${part.side} 1)`}>
    <motion.g
      initial={false}
      animate={part.isCut ? { y: 90, rotate: 40, opacity: 0 } : isWrong ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
      transition={{ duration: part.isCut ? 0.4 : 0.25 }}
    >
      <Picture kind={part.kind} />
    </motion.g>
  </g>
);

export const PruneGame = ({ title, onQuit, onFinish }: GameProps) => {
  const [game, act] = useReducer(playPrune, undefined, () => createPruneGame());
  const { bushes, index, wrong, time, isOver } = game;
  const svg = useRef<SVGSVGElement>(null);
  useFrames(!isOver, (seconds) => act({ type: 'tick', seconds }));
  useEffect(() => {
    if (isOver) onFinish({ stars: getPruneStars(game), seconds: time, isComplete: index === bushes.length });
  }, [isOver, game, time, index, bushes.length, onFinish]);

  const bush = bushes[Math.min(index, bushes.length - 1)];
  const left = bush.filter((p) => isExtra(p.kind) && !p.isCut).length;
  const cut = (e: PointerEvent) => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return;
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    act({ type: 'cut', at: { x, y: BUSH.height - y } });
  };

  return (
    <GameFrame title={title} progress={`${index} из ${bushes.length}`} seconds={time} limit={PRUNE_TIME} onQuit={onQuit}>
      <div className="mt-3 flex items-center justify-center gap-3 text-sm">
        <span>Срежьте:</span>
        {HINTS.map(({ kind, name }) => (
          <span key={kind} className="flex items-center gap-1 font-bold"><img src={getImage(kind)} alt="" draggable={false} className="h-9 w-9 object-contain" />{name}</span>
        ))}
      </div>
      <svg
        ref={svg}
        viewBox={`${-BUSH.width / 2} 0 ${BUSH.width} ${BUSH.height}`}
        role="img"
        aria-label={`Куст томата. Осталось срезать: ${left}`}
        className="mt-2 max-h-[66vh] w-full cursor-pointer touch-none rounded-3xl bg-gradient-to-b from-[#e3f0f3] to-[#cfe3bd] shadow-card dark:from-[#2a3b40] dark:to-[#33482f]"
        onPointerDown={cut}
        onContextMenu={(e) => e.preventDefault()}
      >
        <motion.g key={index} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.18 }}>
          <g transform={`translate(0 ${BUSH.height})`}><Picture kind="stem" /></g>
          {bush.map((part, i) => ({ part, i })).sort((a, b) => LAYERS.indexOf(a.part.kind) - LAYERS.indexOf(b.part.kind)).map(({ part, i }) => (
            <PartView key={i} part={part} isWrong={wrong?.part === i} />
          ))}
        </motion.g>
      </svg>
      <p role="status" className="min-h-12 py-3 text-center text-sm font-bold">
        {wrong ? <span className="text-red-700 dark:text-red-300">{WRONG[wrong.kind]}, плюс {PRUNE_MISTAKE_SECONDS} секунды</span> : `Осталось на кусте: ${left}`}
      </p>
    </GameFrame>
  );
};
