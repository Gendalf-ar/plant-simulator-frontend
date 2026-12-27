import { TabBar } from '../UI/TabBar';

/** Пустая страница, пока раздел загружается. Меню уже на месте */
export const PageLoading = () => (
  <div className="min-h-screen pb-28" role="status" aria-label="Загружаем раздел">
    <TabBar />
  </div>
);
