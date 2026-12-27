import { useNavigate } from 'react-router-dom';
import { getRewardAnchor } from '../../hooks/useReadyRewards';
import type { ReadyReward } from '../../hooks/useReadyRewards';

/** Прокручиваем, когда новая вкладка уже появилась */
const TAB_CHANGE_MS = 350;

/** Список наград, которые ждут игрока. Нажатие ведёт прямо к нужной */
export const ReadyRewards = ({ rewards, onTab }: { rewards: ReadyReward[]; onTab: (tab: ReadyReward['tab']) => void }) => {
  const navigate = useNavigate();
  if (rewards.length === 0) return null;

  const handleOpen = ({ id, tab, page }: ReadyReward) => {
    if (page) {
      navigate(page);
      return;
    }
    onTab(tab);
    setTimeout(() => document.getElementById(getRewardAnchor(id))?.scrollIntoView({ behavior: 'smooth', block: 'center' }), TAB_CHANGE_MS);
  };

  return (
    <section aria-label="Можно забрать" className="mb-4 rounded-xl border-2 border-amber-300 bg-amber-50 p-3 dark:border-amber-500 dark:bg-surface-800">
      <h2 className="text-sm font-bold text-surface-800 dark:text-surface-100">Можно забрать</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {rewards.map((reward) => (
          <button key={reward.id} type="button" className="btn btn-success rounded-xl px-3 py-2 text-xs" onClick={() => handleOpen(reward)}>
            {reward.label}{reward.count > 1 && `: ${reward.count}`}
          </button>
        ))}
      </div>
    </section>
  );
};
