import type { ReactNode } from 'react';

export const MainLayout = ({ children }: { children: ReactNode }) => {
  return (
    <div className="min-h-screen bg-gradient-green">
      <div className="max-w-md mx-auto px-4 py-4">
        {children}
      </div>
    </div>
  );
};