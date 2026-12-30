/** Пока окно сада загружается. Надпись появляется с задержкой: обычно окно открывается сразу */
export const WindowLoading = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center" role="status">
    <p className="window-loading rounded-2xl bg-white px-5 py-3 font-medium text-surface-800 shadow-2xl dark:bg-surface-800 dark:text-surface-100">Открываем…</p>
  </div>
);
