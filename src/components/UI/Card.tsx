// src/components/UI/Card.tsx

import type { ReactNode, MouseEventHandler } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: MouseEventHandler<HTMLDivElement>; // добавлено
}

export const Card = ({ children, className = '', onClick }: CardProps) => {
  return (
    <div
      className={`bg-white rounded-xl shadow-card p-4 ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
};