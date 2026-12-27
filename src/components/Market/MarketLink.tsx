import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMarketStore } from '../../store/marketStore';
import { Button, Icon } from '../UI';

const ComingSoon = ({ onClose }: { onClose: () => void }) => {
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

const CARD = 'flex w-full items-center gap-3 rounded-xl bg-white p-3 text-left text-sm text-surface-700 shadow-card dark:bg-surface-800 dark:text-surface-200';

/** Вход на барахолку. Пока она закрыта, на значке замочек */
export const MarketLink = ({ className = '' }: { className?: string }) => {
  const isOpen = useMarketStore((s) => s.info?.isOpen === true);
  const isTest = useMarketStore((s) => s.info?.isOpen === true && s.info.isTest);
  const refresh = useMarketStore((s) => s.refresh);
  const [showSoon, setShowSoon] = useState(false);
  useEffect(() => {
    if (!useMarketStore.getState().info) void refresh();
  }, [refresh]);

  const content = (
    <>
      <span className={`tile relative h-12 w-12 ${isOpen ? '' : 'opacity-90'}`}>
        <Icon name="ui.market" size="lg" className={isOpen ? '' : 'grayscale'} />
        {!isOpen && <Icon name="status.lock" size="sm" className="absolute -bottom-1 -right-1 !h-5 !w-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">Барахолка</span>
        <span className="block text-xs text-surface-500 dark:text-surface-400">{!isOpen ? 'Скоро откроется' : isTest ? 'Видите только вы и проверяющие' : 'Оборудование от других игроков'}</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </>
  );
  return (
    <div className={className}>
      {isOpen ? <Link to="/market" className={CARD}>{content}</Link> : <button type="button" onClick={() => setShowSoon(true)} className={CARD}>{content}</button>}
      {showSoon && <ComingSoon onClose={() => setShowSoon(false)} />}
    </div>
  );
};
