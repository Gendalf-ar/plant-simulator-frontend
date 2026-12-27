import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMarketStore } from '../../store/marketStore';
import { Icon } from '../UI';
import { ComingSoon } from './ComingSoon';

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
