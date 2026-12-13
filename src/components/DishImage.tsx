import { useState } from 'react';

interface DishImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
}

export function DishImage({ src, alt, title, className = '' }: DishImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-surface-container-lowest text-on-surface-variant p-6 text-center ${className}`}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(255, 107, 26, 0.16) 0%, rgba(229, 169, 60, 0.06) 45%, #0D0D0F 100%)',
        }}
      >
        <span className="material-symbols-outlined text-3xl text-primary mb-2" aria-hidden="true">
          restaurant
        </span>
        <span className="font-headline text-title-md text-on-surface">{title || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
