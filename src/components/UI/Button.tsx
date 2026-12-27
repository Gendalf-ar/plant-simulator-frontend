// src/components/UI/Button.tsx

import type { ReactNode, MouseEventHandler } from 'react';

interface ButtonProps {
  children: ReactNode;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'success' | 'reward';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  /** Подпись для кнопок, на которых только значок */
  ariaLabel?: string;
}

export const Button = ({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
  type = 'button',
  ariaLabel,
}: ButtonProps) => {
  // Внешний вид кнопок задан в styles/theme.css
  const variants = {
    primary: '',
    secondary: 'btn-secondary',
    danger: 'btn-danger',
    outline: 'btn-outline',
    success: 'btn-success',
    // Награда, которую можно забрать: кнопка мигает
    reward: 'btn-success reward-ready',
  };
  const sizes = {
    sm: 'text-xs px-3 py-2 rounded-xl',
    md: 'text-sm px-4 py-2.5 rounded-2xl',
    lg: 'text-base px-6 py-3.5 rounded-2xl',
  };

  return (
    <button
      type={type}
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      className={`btn ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
};