import type { ReactNode } from 'react';
import { resolveConflict } from '../../services/cloudSave';
import { useCloudStore } from '../../store/cloudStore';
import type { ProgressSummary } from '../../store/cloudStore';
import { formatSavedAt } from '../../utils/formatSavedAt';
import { Button } from '../UI/Button';
import { Icon } from '../UI/Icon';

const ProgressOption = ({ title, summary, onChoose }: { title: string; summary: ProgressSummary; onChoose: () => void }) => (
  <div className="rounded-xl border border-surface-200 dark:border-surface-600 p-3">
    <p className="font-semibold text-surface-800 dark:text-surface-100">{title}</p>
    <p className="text-xs text-surface-500 dark:text-surface-400">
      {summary.savedAt ? `Сохранено ${formatSavedAt(summary.savedAt)}` : 'Ещё не сохранено на сервере'}
    </p>
    <dl className="grid grid-cols-2 gap-x-4 my-2 text-sm text-surface-700 dark:text-surface-200">
      {([['Уровень', summary.level], ['Монет', summary.coins], ['Урожаев', summary.harvests], ['Растений', summary.plants]] as const).map(([label, value]) => (
        <div key={label} className="flex justify-between">
          <dt>{label}</dt>
          <dd className="font-bold">{value}</dd>
        </div>
      ))}
    </dl>
    <Button className="w-full" onClick={onChoose}>Играть с этим</Button>
  </div>
);

/** Ждёт сохранение с сервера и спрашивает, что оставить, если играли на двух устройствах сразу */
export const CloudGate = ({ children }: { children: ReactNode }) => {
  const ready = useCloudStore((s) => s.ready);
  const conflict = useCloudStore((s) => s.conflict);
  const isDeleted = useCloudStore((s) => s.status === 'deleted');

  if (isDeleted) {
    return (
      <div className="min-h-screen bg-gradient-green flex flex-col items-center justify-center gap-3 p-6 text-center" role="status">
        <Icon name="nav.garden" size="xl" />
        <h1 className="page-title">Данные удалены</h1>
        <p className="text-surface-600 dark:text-surface-300">Спасибо, что играли! Чтобы начать новый сад, закройте игру и откройте её снова.</p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-gradient-green flex flex-col items-center justify-center gap-3" role="status">
        <Icon name="nav.garden" size="xl" className="animate-pulse" />
        <p className="text-surface-600 dark:text-surface-300">Загружаем ваш сад…</p>
      </div>
    );
  }

  return (
    <>
      {children}
      {conflict && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="conflict-title">
          <div className="w-full max-w-sm bg-white dark:bg-surface-800 rounded-2xl p-4 space-y-3 shadow-xl">
            <h2 id="conflict-title" className="text-lg font-bold text-surface-800 dark:text-surface-100">Какой сад оставить?</h2>
            <p className="text-sm text-surface-600 dark:text-surface-300">
              Вы играли на двух устройствах, и прогресс разошёлся. Второй вариант будет удалён.
            </p>
            <ProgressOption title="На этом устройстве" summary={conflict.local} onChoose={() => resolveConflict('local')} />
            <ProgressOption title="На сервере" summary={conflict.server} onChoose={() => resolveConflict('server')} />
          </div>
        </div>
      )}
    </>
  );
};
