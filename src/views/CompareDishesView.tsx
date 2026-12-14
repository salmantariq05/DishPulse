import type { DishRecord } from '../data/dishes';
import { DishImage } from '../components/DishImage';

interface CompareDishesViewProps {
  dishes: DishRecord[];
  selectedIds: string[];
  onChangeSlot: (slotIndex: number, dishId: string) => void;
  onRemoveSlot: (dishId: string) => void;
  onOpenDish: (dishId: string) => void;
  onOpenExplorer: () => void;
}

export function CompareDishesView({
  dishes,
  selectedIds,
  onChangeSlot,
  onRemoveSlot,
  onOpenDish,
  onOpenExplorer,
}: CompareDishesViewProps) {
  const compared = selectedIds
    .map((id) => dishes.find((d) => d.id === id))
    .filter((d): d is DishRecord => Boolean(d));

  const bestLive = compared.reduce((max, d) => Math.max(max, d.live2h), 0);
  const fastestPass = compared.reduce((min, d) => Math.min(min, d.passMinutes), Infinity);

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-12 lg:py-16 flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-outline-variant">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-mono-sm text-primary uppercase">
            Side-by-Side Dish Intelligence • DEMO DATA
          </span>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Compare Dishes Across Service Windows
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-2xl">
            Evaluate up to three dishes side by side across live 2-hour execution, 7-day consistency, 90-day baselines, and pass speed.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenExplorer}
          className="px-4 py-2 rounded-lg bg-surface-container border border-outline-variant font-label text-label-sm text-on-surface hover:border-primary transition-colors whitespace-nowrap"
        >
          Browse Dish Explorer
        </button>
      </div>

      {compared.length === 0 ? (
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-12 text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-4xl text-outline" aria-hidden="true">
            compare_arrows
          </span>
          <div className="space-y-1">
            <h2 className="font-title text-title-lg text-on-surface">No dishes selected to compare</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Add up to 3 dishes from Dish Explorer or Dish Detail to inspect them side by side.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenExplorer}
            className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container transition-colors"
          >
            Open Dish Explorer
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {compared.map((dish, slotIdx) => {
            const delta = dish.live2h - dish.hist90d;
            const isTopLive = dish.live2h === bestLive;
            const isFastest = dish.passMinutes === fastestPass;
            const topLayer = dish.layers.reduce((best, l) =>
              l.consistencyPct > best.consistencyPct ? l : best
            );

            return (
              <div
                key={`${dish.id}-${slotIdx}`}
                className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="p-3 bg-surface-container border-b border-outline-variant flex items-center justify-between gap-2">
                    <select
                      aria-label={`Select dish for slot ${slotIdx + 1}`}
                      value={dish.id}
                      onChange={(e) => onChangeSlot(slotIdx, e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-sm focus:outline-none focus:border-primary"
                    >
                      {dishes.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} ({opt.branch})
                        </option>
                      ))}
                    </select>
                    {compared.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${dish.name} from comparison`}
                        onClick={() => onRemoveSlot(dish.id)}
                        className="w-8 h-8 inline-flex items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:text-error hover:border-error/60 transition-colors shrink-0"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          close
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="aspect-[16/10] w-full overflow-hidden bg-surface-container-lowest relative">
                    <DishImage
                      src={dish.imageUrl}
                      alt={dish.imageAlt}
                      title={dish.name}
                      className="w-full h-full object-cover"
                    />
                    {isTopLive && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-surface/90 border border-tertiary/50 font-mono text-mono-sm text-tertiary">
                        No verified ratings
                      </span>
                    )}
                  </div>

                  <div className="p-5 flex flex-col gap-4">
                    <div>
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        {dish.restaurant} — {dish.branch} · {dish.price ? `PKR ${dish.price.toLocaleString()}` : 'Price not verified'}
                      </span>
                      <h2 className="font-headline text-headline-md text-on-surface mt-1">
                        {dish.name}
                      </h2>
                    </div>

                    <div className="divide-y divide-outline-variant border-t border-b border-outline-variant font-mono text-mono-sm tabular-nums">
                      <div className="py-2.5 flex justify-between">
                        <span className="text-on-surface-variant">Live 2h Window</span>
                        <span className="text-tertiary">
                          {dish.live2h.toFixed(1)} (n={dish.liveN})
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span className="text-on-surface-variant">Recent 7d</span>
                        <span className="text-on-surface">
                          {dish.recent7d.toFixed(1)} (n={dish.recentN})
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span className="text-on-surface-variant">Historical 90d</span>
                        <span className="text-secondary">
                          {dish.hist90d.toFixed(1)} (n={dish.histN.toLocaleString()})
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span className="text-on-surface-variant">Tonight Delta</span>
                        <span className={delta >= 0 ? 'text-tertiary' : 'text-warning'}>
                          {delta >= 0 ? '+' : ''}
                          {delta.toFixed(1)}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span className="text-on-surface-variant">Avg Pass Time</span>
                        <span className={isFastest ? 'text-tertiary' : 'text-on-surface'}>
                          {dish.passMinutes.toFixed(1)} min {isFastest ? '(Fastest)' : ''}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-3">
                        <span className="text-on-surface-variant shrink-0">Top Layer</span>
                        <span className="text-primary text-right truncate">
                          {topLayer.name} ({topLayer.consistencyPct}%)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onOpenDish(dish.id)}
                    className="w-full px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container transition-colors"
                  >
                    Inspect Full Dish &amp; Layers
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
