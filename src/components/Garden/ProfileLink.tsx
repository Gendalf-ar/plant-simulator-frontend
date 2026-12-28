import { Link } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { Icon } from '../UI';

const HINT = 'profile-moved';

/** Вход в профиль поверх сада. Раньше он был на нижней панели, поэтому один раз показываем, куда он переехал */
export const ProfileLink = ({ canHint }: { canHint: boolean }) => {
  const isSeen = useGameStore((s) => s.seenHints.includes(HINT));
  const closeHint = useGameStore((s) => s.closeHint);
  const isHinting = canHint && !isSeen;
  return (
    <div className="pointer-events-auto relative ml-2 mr-auto">
      <Link to="/profile" aria-label="Профиль" title="Профиль" onClick={() => closeHint(HINT)} className={`tile h-10 w-10 shadow-card ${isHinting ? 'tutorial-target' : ''}`}><Icon name="nav.profile" size="md" /></Link>
      {isHinting && (
        <section aria-label="Подсказка" className="absolute -left-12 top-[3.25rem] z-30 w-64 rounded-xl border-2 border-amber-300 bg-amber-50 p-3 shadow-card dark:border-amber-500 dark:bg-surface-800">
          <span aria-hidden="true" className="absolute -top-[9px] left-[3.6rem] h-4 w-4 rotate-45 border-l-2 border-t-2 border-amber-300 bg-amber-50 dark:border-amber-500 dark:bg-surface-800" />
          <h2 className="font-semibold text-surface-800 dark:text-surface-100">Профиль теперь здесь</h2>
          <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Он переехал с нижней панели. Нажмите на садовника, чтобы открыть.</p>
          <button type="button" className="btn mt-2 rounded-xl px-4 py-2 text-xs" onClick={() => closeHint(HINT)}>Понятно</button>
        </section>
      )}
    </div>
  );
};
