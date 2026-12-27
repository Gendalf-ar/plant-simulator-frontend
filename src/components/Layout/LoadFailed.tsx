import { Button } from '../UI/Button';

/** Раздел не загрузился. Сад при этом сохранён */
export const LoadFailed = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="alertdialog" aria-modal="true" aria-labelledby="load-failed">
    <div className="w-full max-w-xs rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-surface-800">
      <h2 id="load-failed" className="text-xl font-bold text-surface-800 dark:text-surface-100">Раздел не загрузился</h2>
      <p className="mt-2 text-sm text-surface-600 dark:text-surface-300">Проверьте интернет и попробуйте ещё раз. Ваш сад сохранён.</p>
      <Button className="mt-5 w-full" onClick={() => window.location.assign('/')}>Открыть сад</Button>
    </div>
  </div>
);
