import { useEffect, useReducer } from 'react';
import { m as motion } from 'framer-motion';
import { useFrames } from '../../hooks/useFrames';
import { PlantVariety } from '../../types/plant';
import { createSortGame, getSortStars, MISTAKE_SECONDS, playSort, SORT_TIME, SORT_VARIETIES } from '../../utils/sortGame';
import { getSeedPacket } from '../Art/plantFrames';
import { GameFrame } from './GameFrame';
import type { GameProps } from './types';

const NAMES: Record<PlantVariety, string> = {
  [PlantVariety.TOMATO]: 'Томат',
  [PlantVariety.PEPPER]: 'Перец',
  [PlantVariety.CUCUMBER]: 'Огурец',
  [PlantVariety.WEED]: 'Канна',
  [PlantVariety.CACTUS]: 'Кактус',
  [PlantVariety.STRAWBERRY]: 'Клубника',
  [PlantVariety.BASIL]: 'Базилик',
  [PlantVariety.MINT]: 'Мята',
  [PlantVariety.SUNFLOWER]: 'Подсолнух',
};
/** Тарелка светлая и в тёмной теме: чёрное семя кактуса должно быть видно */
const PLATE = '#f7f4ea';
const getSeedImage = (variety: PlantVariety) => `/images/seeds/seed-${variety}.webp`;

export const SortGame = ({ title, onQuit, onFinish }: GameProps) => {
  const [game, act] = useReducer(playSort, undefined, () => createSortGame());
  const { seeds, index, wrong, time, isOver } = game;
  useFrames(!isOver, (seconds) => act({ type: 'tick', seconds }));
  useEffect(() => {
    if (isOver) onFinish({ stars: getSortStars(game), seconds: time, isComplete: index === seeds.length });
  }, [isOver, game, time, index, seeds.length, onFinish]);

  const current = seeds[Math.min(index, seeds.length - 1)];
  const next = seeds[index + 1];

  return (
    <GameFrame title={title} progress={`${index} из ${seeds.length}`} seconds={time} limit={SORT_TIME} onQuit={onQuit}>
      <div className="relative flex flex-1 items-center justify-center py-3">
        <motion.img
          key={index}
          src={getSeedImage(current)}
          alt="Семя, которое нужно разложить"
          draggable={false}
          initial={{ opacity: 0.4, scale: 0.6, x: 90 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 0.13 }}
          style={{ background: PLATE }}
          className="h-44 w-44 rounded-full p-5 shadow-card"
        />
        {next && <img src={getSeedImage(next)} alt="" draggable={false} style={{ background: PLATE }} className="absolute right-0 h-16 w-16 rounded-full p-2 opacity-70" />}
      </div>
      <p role="status" className="h-6 text-center text-sm font-bold text-red-700 dark:text-red-300">
        {wrong && `Это не ${NAMES[wrong].toLowerCase()}, плюс ${MISTAKE_SECONDS} секунды`}
      </p>
      <div className="grid grid-cols-6 gap-2 pb-6">
        {SORT_VARIETIES.map((variety, i) => (
          <motion.button
            key={variety}
            type="button"
            animate={wrong === variety ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }}
            onClick={() => act({ type: 'drop', to: variety })}
            className={`${i < 3 ? 'col-span-2' : 'col-span-3'} flex touch-manipulation flex-col items-center rounded-2xl border-2 bg-white p-2 font-bold shadow-card active:scale-95 dark:bg-surface-800 ${wrong === variety ? 'border-red-500' : 'border-transparent'}`}
          >
            <img src={getSeedPacket(variety)} alt="" draggable={false} className="h-20 w-20 object-contain" />
            <span className="text-sm">{NAMES[variety]}</span>
          </motion.button>
        ))}
      </div>
    </GameFrame>
  );
};
