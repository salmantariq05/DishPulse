import { useState } from 'react';

interface DishImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  /** How wide the image is shown, so phones can download a smaller file. */
  sizes?: string;
}

const WIDTHS = [400, 640, 1000];

/** Unsplash resizes by URL and, through `auto=format`, serves WebP or AVIF when the browser supports it. */
function buildSrcSet(src: string): string | undefined {
  if (!src.startsWith('https://images.unsplash.com/')) return undefined;
  return WIDTHS.map((width) => {
    const url = new URL(src);
    url.searchParams.set('w', String(width));
    url.searchParams.set('q', '75');
    return `${url} ${width}w`;
  }).join(', ');
}

export function DishImage({
  src,
  alt,
  title,
  className = '',
  sizes = '(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw',
}: DishImageProps) {
  // Remember which URL loaded or failed, so switching dishes starts fresh.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  if (failedSrc === src || !src) {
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
      loading="lazy"
      decoding="async"
      sizes={sizes}
      srcSet={buildSrcSet(src)}
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onLoad={() => setLoadedSrc(src)}
      onError={() => setFailedSrc(src)}
      className={`${className} ${loadedSrc === src ? '' : 'bg-surface-container animate-pulse'}`}
    />
  );
}
