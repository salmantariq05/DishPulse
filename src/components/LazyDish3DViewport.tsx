import { lazy, Suspense, type ComponentProps } from 'react';
import type { Dish3DViewport as Dish3DViewportType } from './Dish3DViewport';
import { DishImage } from './DishImage';
import { ErrorBoundary } from './ErrorBoundary';

type Props = ComponentProps<typeof Dish3DViewportType>;

// Three.js is most of the app's code, so it downloads separately, after the page is readable.
const Dish3DViewport = lazy(() =>
  import('./Dish3DViewport').then((m) => ({ default: m.Dish3DViewport }))
);

/** Same rows and heights as the real viewport, so nothing jumps when it arrives. */
function ViewportPlaceholder({ props, failed = false }: { props: Props; failed?: boolean }) {
  const pulse = failed ? '' : 'animate-pulse';
  return (
    <div className="flex flex-col gap-5" aria-busy={!failed}>
      <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-outline-variant">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-mono-sm text-primary uppercase py-[3px]">
            {failed ? '3D preview could not load' : 'Loading 3D preview'}
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">{props.dishTitle}</h2>
        </div>
        <div className={`h-9 w-[290px] max-w-full rounded-full bg-surface-container ${pulse}`} />
      </div>
      <div className="h-[440px] lg:h-[500px] rounded-xl overflow-hidden border border-outline-variant/70 bg-surface-container-lowest">
        {failed ? (
          <DishImage
            src={props.fallbackImageUrl}
            alt={props.fallbackImageAlt}
            title={props.dishTitle}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-surface-container-low animate-pulse" />
        )}
      </div>
      <div className="flex flex-col gap-5 pt-2">
        <div className={`h-4 rounded bg-surface-container ${pulse}`} />
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-outline-variant">
          {props.layers.map((layer, idx) => (
            <div
              key={layer.shortLabel}
              className={`py-3 px-3 border-b border-outline-variant ${
                props.layers.length === 7 && idx === 6 ? 'sm:col-span-2' : ''
              }`}
            >
              <span className="block font-label text-label-sm text-on-surface">{layer.shortLabel}</span>
              <span className="block font-mono text-mono-sm text-on-surface-variant">
                {layer.metricSummary}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LazyDish3DViewport(props: Props) {
  return (
    <ErrorBoundary area="dish-3d" fallback={<ViewportPlaceholder props={props} failed />}>
      <Suspense fallback={<ViewportPlaceholder props={props} />}>
        <Dish3DViewport {...props} />
      </Suspense>
    </ErrorBoundary>
  );
}
