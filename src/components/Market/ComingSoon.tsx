import { useEffect } from 'react';
import { Button, Icon } from '../UI';

/** Пока барахолка закрыта */
export const ComingSoon = ({ onClose }: { onClose: () => void }) => {
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="coming-soon" onClick={onClose}>
      <div className="w-full max-w-xs rounded-2xl bg-white p-6 text-center text-surface-800 shadow-2xl dark:bg-surface-800 dark:text-surface-100" onClick={(e) => e.stopPropagation()}>
        <span className="tile relative mx-auto h-24 w-24">
          <img src="/icons/ui/market.svg" alt="" className="h-16 w-16" />
          <Icon name="status.lock" size="lg" className="absolute -bottom-2 -right-2" />
        </span>
        <h2 id="coming-soon" className="mt-5 text-2xl font-bold">Coming soon</h2>
        <p className="mt-2 text-sm text-surface-600 dark:text-surface-300">Скоро здесь откроется барахолка: можно будет продавать лишнее оборудование другим игрокам за игровые монеты.</p>
        <Button className="mt-5 w-full" onClick={onClose}>Понятно</Button>
      </div>
    </div>
  );
};
