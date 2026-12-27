import { useMemo, useState } from 'react';
import {
  BRANCH_LIST,
  type BranchName,
  type DishCategory,
  type DishRecord,
} from '../data/dishes';
import { DishImage } from '../components/DishImage';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

interface DishExplorerViewProps {
  dishes: DishRecord[];
  loading: boolean;
  error: string | null;
  initialQuery: string;
  initialBranch: BranchName | 'all';
  compareIds: string[];
  onToggleCompare: (dishId: string) => void;
  onOpenDish: (dishId: string) => void;
  onOpenCompare: () => void;
  onRetryLoad: () => void;
}

type SortKey = 'live2h' | 'recent7d' | 'hist90d' | 'delta' | 'samples';

const PAGE_SIZE = 9;

const CATEGORIES: (DishCategory | 'All')[] = [
  'All',
  'Pizza',
  'Burgers',
  'BBQ',
  'Karahi',
  'Sides',
  'Drinks',
  'Desserts',
  'Rolls & Shawarma',
];

export function DishExplorerView({
  dishes,
  loading,
  error,
  initialQuery,
  initialBranch,
  compareIds,
  onToggleCompare,
  onOpenDish,
  onOpenCompare,
  onRetryLoad,
}: DishExplorerViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const debouncedQuery = useDebouncedValue(query);
  const [branchFilter, setBranchFilter] = useState<BranchName | 'all'>(initialBranch);
  const [restaurantFilter, setRestaurantFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<DishCategory | 'All'>('All');
  const [minLiveScore, setMinLiveScore] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortKey>('live2h');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Any change to the search or filters starts again from the first page
  const filterKey = [debouncedQuery, branchFilter, restaurantFilter, categoryFilter, minLiveScore, sortBy].join('|');
  const [trackedFilterKey, setTrackedFilterKey] = useState(filterKey);
  if (trackedFilterKey !== filterKey) {
    setTrackedFilterKey(filterKey);
    setVisibleCount(PAGE_SIZE);
  }

  const restaurants = useMemo(() => {
    const unique = Array.from(new Set(dishes.map((d) => d.restaurant)));
    return unique.sort();
  }, [dishes]);

  const filteredDishes = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return dishes
      .filter((d) => {
        if (branchFilter !== 'all') {
          const servedAtBranch =
            d.branch === branchFilter || d.branchBenchmarks.some((b) => b.branch === branchFilter);
          if (!servedAtBranch) return false;
        }
        if (restaurantFilter !== 'all' && d.restaurant !== restaurantFilter) return false;
        if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
        if (d.live2h < minLiveScore) return false;
        if (q) {
          const hay = `${d.name} ${d.restaurant} ${d.branch} ${d.category} ${d.station} ${d.tastingThesis}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'live2h') return b.live2h - a.live2h;
        if (sortBy === 'recent7d') return b.recent7d - a.recent7d;
        if (sortBy === 'hist90d') return b.hist90d - a.hist90d;
        if (sortBy === 'samples') return b.liveN - a.liveN;
        return b.live2h - b.hist90d - (a.live2h - a.hist90d);
      });
  }, [dishes, debouncedQuery, branchFilter, restaurantFilter, categoryFilter, minLiveScore, sortBy]);

  const pagedDishes = filteredDishes.slice(0, visibleCount);

  const resetFilters = () => {
    setQuery('');
    setBranchFilter('all');
    setRestaurantFilter('all');
    setCategoryFilter('All');
    setMinLiveScore(0);
    setSortBy('live2h');
  };

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-12 lg:py-16 flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-outline-variant">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-mono-sm text-primary uppercase">
            Pakistani Food Catalogue • Sample Menu
          </span>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Inspect Dishes Across Branches &amp; Service Windows
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-2xl">
            Browse familiar Pakistani dishes. Ratings appear only after real customers submit experiences; this catalogue currently contains sample menu entries, not verified restaurant menus.
          </p>
        </div>

        {compareIds.length > 0 && (
          <button
            type="button"
            onClick={onOpenCompare}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              compare_arrows
            </span>
            <span>Compare Selected ({compareIds.length}/3)</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative flex items-center">
            <span
              className="material-symbols-outlined absolute left-3 text-outline text-title-md"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search dishes, restaurants, or stations"
              placeholder="Search dish, restaurant, station..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-surface-container border border-outline-variant text-on-surface placeholder-outline font-body text-body-md focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by restaurant"
              value={restaurantFilter}
              onChange={(e) => setRestaurantFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-surface-container border border-outline-variant text-on-surface font-label text-label-sm focus:outline-none focus:border-primary"
            >
              <option value="all">All Restaurants</option>
              {restaurants.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value as BranchName | 'all')}
              className="w-full px-3 py-2.5 rounded-lg bg-surface-container border border-outline-variant text-on-surface font-label text-label-sm focus:outline-none focus:border-primary"
            >
              <option value="all">All Branches</option>
              {BRANCH_LIST.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Sort dishes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full px-3 py-2.5 rounded-lg bg-surface-container border border-outline-variant text-on-surface font-label text-label-sm focus:outline-none focus:border-primary"
            >
              <option value="live2h">Sort: Live 2h Score</option>
              <option value="delta">Sort: Positive Tonight Delta</option>
              <option value="recent7d">Sort: Recent 7d Score</option>
              <option value="hist90d">Sort: 90d Baseline</option>
              <option value="samples">Sort: Live Sample Count (n)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant/60">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg font-label text-label-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="min-live-select" className="font-mono text-mono-sm text-on-surface-variant">
              Min Live 2h:
            </label>
            <select
              id="min-live-select"
              value={minLiveScore}
              onChange={(e) => setMinLiveScore(Number(e.target.value))}
              className="px-2.5 py-1 rounded-lg bg-surface-container border border-outline-variant text-on-surface font-mono text-mono-sm focus:outline-none focus:border-primary"
            >
              <option value={0}>Any</option>
              <option value={4.6}>4.6+</option>
              <option value={4.8}>4.8+</option>
              <option value={4.9}>4.9+</option>
            </select>

            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {pagedDishes.length} of {filteredDishes.length} shown
            </span>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden h-[420px] animate-pulse"
            >
              <div className="h-52 bg-surface-container" />
              <div className="p-6 space-y-3">
                <div className="h-5 bg-surface-container rounded w-2/3" />
                <div className="h-4 bg-surface-container rounded w-1/2" />
                <div className="h-16 bg-surface-container rounded w-full mt-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="bg-surface-container-low border border-error/40 rounded-xl p-8 text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-4xl text-error" aria-hidden="true">
            error_outline
          </span>
          <div className="space-y-1">
            <h2 className="font-title text-title-lg text-on-surface">Unable to load dishes</h2>
            <p className="font-body text-body-md text-on-surface-variant">{error}</p>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container transition-colors"
          >
            Retry Loading
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredDishes.length === 0 && (
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-10 text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-4xl text-outline" aria-hidden="true">
            search_off
          </span>
          <div className="space-y-1">
            <h2 className="font-title text-title-lg text-on-surface">No dishes match those filters</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Adjust your search term, branch filter, or minimum live score threshold.
            </p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container transition-colors"
          >
            Reset All Filters
          </button>
        </div>
      )}

      {/* Dish Cards Grid */}
      {!loading && !error && filteredDishes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pagedDishes.map((dish) => {
            const delta = dish.live2h - dish.hist90d;
            const inCompare = compareIds.includes(dish.id);
            const deltaStr = `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} vs 90d`;
            return (
              <article
                key={dish.id}
                className="group bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden flex flex-col justify-between transition-colors duration-state-change hover:border-primary"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenDish(dish.id)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-surface-container-lowest block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <DishImage
                      src={dish.imageUrl}
                      alt={dish.imageAlt}
                      title={dish.name}
                      className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-[1.03]"
                    />
                    <span
                      className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/90 border font-mono text-mono-sm tabular-nums ${
                        delta >= 0
                          ? 'border-tertiary/50 text-tertiary'
                          : 'border-warning/50 text-warning'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          delta >= 0 ? 'bg-tertiary' : 'bg-warning'
                        }`}
                        aria-hidden="true"
                      />
                      No verified ratings yet
                    </span>
                    {dish.hasDedicated3D && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded bg-surface/90 border border-outline-variant font-mono text-mono-sm text-primary">
                        3D Anatomy
                      </span>
                    )}
                  </button>

                  <div className="p-5 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 font-mono text-mono-sm text-on-surface-variant">
                      <span>
                        {dish.category} · {dish.price ? `PKR ${dish.price.toLocaleString()}` : 'Price not verified'}
                      </span>
                      <span className="tabular-nums">Demo menu</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenDish(dish.id)}
                      className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                    >
                      <h2 className="font-headline text-title-lg text-on-surface group-hover:text-primary transition-colors">
                        {dish.name}
                      </h2>
                      <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                        {dish.restaurant} — {dish.branch} · {dish.station}
                      </p>
                    </button>

                    <p className="font-body text-body-md text-on-surface-variant line-clamp-2">
                      {dish.tastingThesis}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 flex flex-col gap-4">
                  <div className="grid grid-cols-3 pt-3 border-t border-outline-variant divide-x divide-outline-variant text-left">
                    <div className="pr-2">
                      <span className="block font-mono text-mono-sm text-tertiary tabular-nums">
                        2h: {dish.live2h.toFixed(1)}
                      </span>
                      <span className="block font-mono text-mono-sm text-on-surface-variant tabular-nums">
                        n = {dish.liveN}
                      </span>
                    </div>
                    <div className="px-2">
                      <span className="block font-mono text-mono-sm text-on-surface tabular-nums">
                        7d: {dish.recent7d.toFixed(1)}
                      </span>
                      <span className="block font-mono text-mono-sm text-on-surface-variant tabular-nums">
                        n = {dish.recentN}
                      </span>
                    </div>
                    <div className="pl-2">
                      <span className="block font-mono text-mono-sm text-secondary tabular-nums">
                        90d: {dish.hist90d.toFixed(1)}
                      </span>
                      <span className="block font-mono text-mono-sm text-on-surface-variant tabular-nums">
                        n = {dish.histN.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDish(dish.id)}
                      className="flex-1 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Inspect Dish
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleCompare(dish.id)}
                      aria-pressed={inCompare}
                      className={`px-3.5 py-2 rounded-lg border font-label text-label-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        inCompare
                          ? 'bg-primary-container/60 border-primary text-primary'
                          : 'bg-surface-container border-outline-variant text-on-surface hover:border-outline'
                      }`}
                    >
                      {inCompare ? 'Added ✓' : '+ Compare'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && !error && pagedDishes.length < filteredDishes.length && (
        <button
          type="button"
          onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
          className="self-center px-6 py-3 rounded-full bg-surface-container-high text-on-surface border border-outline-variant font-label text-label-lg transition-colors duration-state-change hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Show {Math.min(PAGE_SIZE, filteredDishes.length - pagedDishes.length)} more dishes
        </button>
      )}
    </section>
  );
}
