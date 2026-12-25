// src/components/UI/Icon.tsx

import React from 'react';
import { ICONS, EMOJI_FALLBACK, type IconName } from '../../config/icons';

interface IconProps {
  name: IconName;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  forceEmoji?: boolean; // если true – всегда показывает эмодзи
}

const sizeMap = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
};

export const Icon: React.FC<IconProps> = ({
  name,
  className = '',
  size = 'md',
  forceEmoji = false,
}) => {
  const imagePath = ICONS[name];
  const fallbackEmoji = EMOJI_FALLBACK[name] || '❓';

  if (!forceEmoji && imagePath) {
    return (
      <img
        src={imagePath}
        alt=""
        className={`inline-block shrink-0 align-middle ${sizeMap[size]} ${className} object-contain`}
        onError={(e) => {
          // Если картинка не загрузилась – заменяем на эмодзи
          e.currentTarget.style.display = 'none';
          const parent = e.currentTarget.parentNode;
          if (parent) {
            const span = document.createElement('span');
            span.className = `inline-flex items-center justify-center ${sizeMap[size]} ${className}`;
            span.textContent = fallbackEmoji;
            parent.appendChild(span);
          }
        }}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center ${sizeMap[size]} ${className}`}
      role="img"
      aria-label={name}
    >
      {fallbackEmoji}
    </span>
  );
};

export type { IconName };