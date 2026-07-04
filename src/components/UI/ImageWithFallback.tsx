import { useState } from 'react';

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallback: React.ReactNode;
}

export const ImageWithFallback = ({ src, fallback, className, alt, ...props }: ImageWithFallbackProps) => {
  const [error, setError] = useState(false);

  if (error || !src) {
    return <>{fallback}</>;
  }

  return (
    <img
      {...props}
      src={src}
      alt={alt || ''}
      className={className}
      onError={() => setError(true)}
    />
  );
};