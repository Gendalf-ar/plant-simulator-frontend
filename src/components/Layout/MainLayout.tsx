import React from 'react';
import { Header } from '../UI/Header';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout = ({ children }: MainLayoutProps) => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-green-100 pb-16">
      <div className="container mx-auto px-4 py-8 max-w-md">
        <Header />
        {children}
      </div>
    </div>
  );
};

export default MainLayout;