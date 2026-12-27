import type { ReactNode } from 'react';
import { HintCard } from '../UI/HintCard';

export const MainLayout = ({ children }: { children: ReactNode }) => {
  return (
    <div className="min-h-screen bg-gradient-green">
      <div className="max-w-md mx-auto px-4 py-4">
        <HintCard />
        {children}
      </div>
    </div>
  );
};