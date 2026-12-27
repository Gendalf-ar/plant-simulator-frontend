import { useState } from 'react';
import type { ReactNode } from 'react';
import { useGameStore } from '../../store/gameStore';
import { Button } from '../UI/Button';
import { Icon } from '../UI/Icon';

/** Спрашивает о возрасте один раз. Пока ответа «Да» нет, сад не открывается */
export const AgeGate = ({ children }: { children: ReactNode }) => {
  const isAdult = useGameStore((s) => s.isAdult);
  const confirmAdult = useGameStore((s) => s.confirmAdult);
  // Отказ не сохраняем: на кнопку могли нажать случайно
  const [isRefused, setIsRefused] = useState(false);
  if (isAdult) return children;

  return (
    <main className="min-h-screen bg-gradient-green flex flex-col items-center justify-center gap-3 p-6 text-center">
      <Icon name="nav.garden" size="xl" />
      {isRefused ? (
        <>
          <h1 className="page-title">Сад пока закрыт</h1>
          <p className="max-w-xs text-surface-600 dark:text-surface-300">В эту игру можно играть с 18 лет.</p>
          <Button variant="outline" className="mt-3" onClick={() => setIsRefused(false)}>Изменить ответ</Button>
        </>
      ) : (
        <>
          <h1 className="page-title">Вам есть 18 лет?</h1>
          <p className="max-w-xs text-surface-600 dark:text-surface-300">Игра для взрослых: в ней выращивают коноплю и бывает реклама.</p>
          <div className="mt-3 w-full max-w-xs space-y-2">
            <Button size="lg" className="w-full" onClick={confirmAdult}>Да, мне есть 18</Button>
            <Button size="lg" variant="outline" className="w-full" onClick={() => setIsRefused(true)}>Нет</Button>
          </div>
        </>
      )}
    </main>
  );
};
