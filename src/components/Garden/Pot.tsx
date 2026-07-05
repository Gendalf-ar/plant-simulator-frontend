// src/components/Garden/Pot.tsx

import type { ReactNode } from 'react';

interface PotProps {
  children?: ReactNode;
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

export const Pot = ({ children, size = 'medium', className = '' }: PotProps) => {
  const sizeMap = {
    small: 'w-20 h-24',
    medium: 'w-24 h-28',
    large: 'w-32 h-36',
  };

  return (
    <div className={`relative flex flex-col items-center ${sizeMap[size]} ${className}`}>
      <div className="absolute bottom-0 w-full h-3/4 bg-amber-800 rounded-b-2xl rounded-t-sm shadow-inner" />
      <div className="absolute bottom-0 w-full h-3/4 bg-gradient-to-b from-amber-700/50 to-amber-900/50 rounded-b-2xl rounded-t-sm" />
      <div className="absolute top-1/4 w-[105%] h-6 bg-amber-700 rounded-full shadow-md -translate-y-1/2 border border-amber-600" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[85%] h-1/2 bg-amber-900/30 rounded-b-lg rounded-t-sm overflow-hidden">
        {children}
      </div>
    </div>
  );
};