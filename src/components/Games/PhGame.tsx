import { useEffect, useReducer } from 'react';
import type { KeyboardEvent } from 'react';
import { useFrames } from '../../hooks/useFrames';
import { createPhGame, getPhColor, getPhStars, PH_TIME, playPh, SCALE } from '../../utils/phGame';
import { Beaker } from './Beaker';
import { GameFrame } from './GameFrame';
import type { GameProps } from './types';

const getPlace = (ph: number) => ((ph - SCALE.min) / (SCALE.max - SCALE.min)) * 100;
const format = (ph: number) => ph.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const RAINBOW = `linear-gradient(to right, ${[4, 5, 6, 7, 8, 9].map(getPhColor).join(', ')})`;
const isPressKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

export const PhGame = ({ title, onQuit, onFinish }: GameProps) => {
  const [game, act] = useReducer(playPh, undefined, () => createPhGame());
  const { jars, index, pour, time, isOver } = game;
  useFrames(!isOver, (seconds) => act({ type: 'tick', seconds }));
  useEffect(() => {
    if (isOver) onFinish({ stars: getPhStars(game), seconds: time, isComplete: index === jars.length });
  }, [isOver, game, time, index, jars.length, onFinish]);

  const jar = jars[Math.min(index, jars.length - 1)];
  const isInside = jar.shown >= jar.min && jar.shown <= jar.max;
  const stop = () => act({ type: 'pour', to: 0 });

  return (
    <GameFrame title={title} progress={`${index} из ${jars.length}`} seconds={time} limit={PH_TIME} onQuit={onQuit}>
      <div className="flex flex-1 flex-col justify-center py-4">
        <p className="text-center text-sm">Сосуд на {jar.liters} л, нужен pH <b className="tabular-nums">{format(jar.min)}–{format(jar.max)}</b></p>
        <Beaker key={index} jar={jar} pour={pour} />
        <p className={`text-center text-4xl font-bold tabular-nums ${isInside ? 'text-green-700 dark:text-green-400' : ''}`}>{format(jar.shown)}</p>
        <p className="h-5 text-center text-sm">{isInside ? (pour === 0 ? 'Держится…' : 'Отпускайте!') : ''}</p>
        <div className="relative mt-3 h-10">
          <div className="absolute inset-x-0 top-3 h-4 rounded-full" style={{ background: RAINBOW }} />
          <div className="absolute top-1.5 h-7 rounded-md border-[3px] border-surface-800 bg-white/40 dark:border-white" style={{ left: `${getPlace(jar.min)}%`, width: `${getPlace(jar.max) - getPlace(jar.min)}%` }} />
          <div className="absolute top-0 h-10 w-1.5 -translate-x-1/2 rounded-full bg-surface-900 ring-2 ring-white" style={{ left: `${getPlace(jar.shown)}%` }} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 pb-6">
        {([[-1, 'Кислота', 'pH ниже', 'btn-danger'], [1, 'Щёлочь', 'pH выше', 'btn-secondary']] as const).map(([to, name, effect, look]) => (
          <button
            key={to}
            type="button"
            className={`btn ${look} h-24 touch-none flex-col rounded-2xl text-lg`}
            onPointerDown={() => act({ type: 'pour', to })}
            onPointerUp={stop}
            onPointerLeave={stop}
            onPointerCancel={stop}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => { if (isPressKey(e) && !e.repeat) act({ type: 'pour', to }); }}
            onKeyUp={(e) => { if (isPressKey(e)) stop(); }}
            onBlur={stop}
          >
            <span className="block">{name}</span>
            <span className="block text-xs font-normal">{effect}</span>
          </button>
        ))}
      </div>
    </GameFrame>
  );
};
