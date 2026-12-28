import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { HintCard } from '../UI/HintCard';

export const MainLayout = ({ children }: { children: ReactNode }) => {
  // В саду подсказка стоит под картинкой: сад начинается с самого верха экрана
  const isGarden = useLocation().pathname === '/';
  return (
    <div className="min-h-screen bg-gradient-green">
      <div className="max-w-md mx-auto px-4 py-4">
        {!isGarden && <HintCard />}
        {children}
      </div>
    </div>
  );
};