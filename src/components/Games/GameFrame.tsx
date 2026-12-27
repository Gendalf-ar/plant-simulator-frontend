import type { ReactNode } from 'react';

interface GameFrameProps {
  title: string;
  /** Что уже сделано, например «2 из 5» */
  progress: string;
  seconds: number;
  limit: number;
  onQuit: () => void;
  children: ReactNode;
}

/** Поле мини-игры во весь экран: часы, счёт и выход */
export const GameFrame = ({ title, progress, seconds, limit, onQuit, children }: GameFrameProps) => (
  <div role="dialog" aria-label={title} className="fixed inset-0 z-50 overflow-y-auto bg-gradient-green text-surface-800 dark:text-surface-100">
    <div className="mx-auto flex min-h-full max-w-md select-none flex-col px-4 py-5">
      <div className="flex items-center gap-3">
        <h1 className="flex-1 text-xl font-bold">{title}</h1>
        <span className="font-bold tabular-nums">{progress}</span>
        <button type="button" onClick={onQuit} aria-label="Выйти из игры" className="tile h-10 w-10 text-lg">✕</button>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="meter h-2 flex-1"><div className="bg-primary-500" style={{ width: `${(1 - seconds / limit) * 100}%` }} /></div>
        <span className="w-12 text-right text-sm tabular-nums">{Math.ceil(limit - seconds)} с</span>
      </div>
      {children}
    </div>
  </div>
);
