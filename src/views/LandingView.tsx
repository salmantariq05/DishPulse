import { useState, type FormEvent } from 'react';
import type { BranchName, DishRecord } from '../data/dishes';
import { BRANCH_LIST } from '../data/dishes';
import { Dish3DViewport } from '../components/Dish3DViewport';
import { DishImage } from '../components/DishImage';
import type { AppRoute } from '../components/Navbar';

interface LandingViewProps {
  dishes: DishRecord[];
  onNavigate: (route: AppRoute) => void;
  onSearchSubmit: (query: string, branch: BranchName | 'all') => void;
  onOpenDish: (dishId: string) => void;
}

export function LandingView({
  dishes,
  onNavigate,
  onSearchSubmit,
  onOpenDish,
}: LandingViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState<BranchName | 'all'>('all');

  const pizzaDish = dishes.find((d) => d.id === 'wood-fired-artisan-pizza') ?? dishes[0];
  const wagyuDish = dishes.find((d) => d.id === 'dry-aged-wagyu-smash') ?? dishes[1] ?? dishes[0];
  const octopusDish = dishes.find((d) => d.id === 'charred-octopus-nduja') ?? dishes[2] ?? dishes[0];
  const ramenDish = dishes.find((d) => d.id === 'smoked-bone-marrow-ramen') ?? dishes[3] ?? dishes[0];

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchQuery.trim(), selectedBranch);
  };

  return (
    <div>
      {/* Hero Section with 3D Exploded Pizza Showcase */}
      <section className="max-w-7xl mx-auto px-page-margin py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left Editorial Copy */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant">
            <span className="w-2 h-2 rounded-full bg-tertiary" aria-hidden="true" />
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              DEMO DATA • 18 BRANCHES SIMULATED
            </span>
          </div>

          <h1 className="font-headline text-display-lg text-on-surface text-balance">
            Every dish, measured in real time.
          </h1>

          <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-prose">
            DISHPULSE separates tonight’s kitchen execution from last year’s hype. Inspect individual dishes by branch, compare live service windows against 90-day baselines, and explore every culinary layer before you order.
          </p>

          {/* Quick Restaurant & Branch Search */}
          <form
            onSubmit={handleFormSubmit}
            className="bg-surface-container-low border border-outline-variant rounded-xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="relative flex-1 flex items-center">
              <span
                className="material-symbols-outlined absolute left-3 text-outline text-title-md"
                aria-hidden="true"
              >
                search
              </span>
              <input
                name="q"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search restaurant or dish"
                placeholder="Search restaurant (e.g. Ember & Rye)..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-transparent border-0 text-on-surface placeholder-outline font-body text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <select
              name="branch"
              aria-label="Select branch"
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value as BranchName | 'all')}
              className="pl-3 pr-8 py-2 rounded-lg bg-surface-container border border-outline-variant text-on-surface font-label text-label-sm focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary"
            >
              <option value="all">All Branches</option>
              {BRANCH_LIST.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap"
            >
              <span>Open Dish Explorer</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-surface-container-high text-on-surface border border-outline-variant font-label text-label-lg transition-colors duration-state-change hover:bg-surface-bright hover:border-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap"
            >
              <span>Compare Dishes</span>
            </button>
          </div>

          {/* Sample Transparency Metric Row */}
          <div className="grid grid-cols-3 pt-6 border-t border-outline-variant divide-x divide-outline-variant">
            <div className="flex flex-col gap-1 pr-4">
              <span className="font-mono text-mono-md text-tertiary tabular-nums">
                {pizzaDish.live2h.toFixed(1)} / 5.0
              </span>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                Live 2h • n = {pizzaDish.liveN}
              </span>
            </div>
            <div className="flex flex-col gap-1 px-4">
              <span className="font-mono text-mono-md text-primary tabular-nums">
                {pizzaDish.recent7d.toFixed(1)} / 5.0
              </span>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                Recent 7d • n = {pizzaDish.recentN}
              </span>
            </div>
            <div className="flex flex-col gap-1 pl-4">
              <span className="font-mono text-mono-md text-secondary tabular-nums">
                {pizzaDish.hist90d.toFixed(1)} / 5.0
              </span>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                Hist 90d • n = {pizzaDish.histN.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Right Interactive 3D Exploded Pizza Composition */}
        <div className="lg:col-span-7">
          <Dish3DViewport
            dishTitle={`${pizzaDish.name} — ${pizzaDish.branch}`}
            rigKind="pizza"
            layers={pizzaDish.layers}
            fallbackImageUrl={pizzaDish.imageUrl}
            fallbackImageAlt={pizzaDish.imageAlt}
            exploreActionLabel="Explore Pizza"
          />
        </div>
      </section>

      {/* Featured Dish Intelligence Strip */}
      <section className="max-w-7xl mx-auto px-page-margin py-16 border-t border-outline-variant">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-primary uppercase">
              Branch-Verified Dishes • DEMO DATA
            </span>
            <h2 className="font-headline text-headline-lg text-on-surface">
              Tonight’s Highest-Signal Plates
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('explorer')}
            className="font-label text-label-lg text-primary hover:text-on-primary-container inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            <span>View all tracked dishes</span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Lead Feature (7 cols) */}
          <button
            type="button"
            onClick={() => onOpenDish(wagyuDish.id)}
            className="lg:col-span-7 group bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden flex flex-col justify-between text-left transition-colors duration-state-change hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-container-lowest">
              <DishImage
                src={wagyuDish.imageUrl}
                alt={wagyuDish.imageAlt}
                title={wagyuDish.name}
                className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-[1.02]"
              />
              <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/90 border border-tertiary/40 font-label text-label-sm text-tertiary tabular-nums">
                <span className="w-2 h-2 rounded-full bg-tertiary" aria-hidden="true" />
                Live 2h: {wagyuDish.live2h.toFixed(1)} (n = {wagyuDish.liveN})
              </span>
            </div>

            <div className="p-6 lg:p-8 flex flex-col gap-5 w-full">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h3 className="font-headline text-headline-md text-on-surface group-hover:text-primary transition-colors">
                    {wagyuDish.name}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {wagyuDish.restaurant} — {wagyuDish.branch} Branch
                  </p>
                </div>
                <span className="font-label text-label-sm text-primary inline-flex items-center gap-1">
                  <span>Inspect Dish &amp; 3D Layers</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-3 pt-4 border-t border-outline-variant divide-x divide-outline-variant">
                <div className="pr-4">
                  <span className="block font-mono text-mono-sm text-tertiary tabular-nums">
                    Live 2h: {wagyuDish.live2h.toFixed(1)}
                  </span>
                  <span className="block font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    n = {wagyuDish.liveN}
                  </span>
                </div>
                <div className="px-4">
                  <span className="block font-mono text-mono-sm text-on-surface tabular-nums">
                    Recent 7d: {wagyuDish.recent7d.toFixed(1)}
                  </span>
                  <span className="block font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    n = {wagyuDish.recentN}
                  </span>
                </div>
                <div className="pl-4">
                  <span className="block font-mono text-mono-sm text-secondary tabular-nums">
                    Hist 90d: {wagyuDish.hist90d.toFixed(1)}
                  </span>
                  <span className="block font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    n = {wagyuDish.histN.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </button>

          {/* Right Editorial Stack (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            {/* Secondary Feature 1 */}
            <button
              type="button"
              onClick={() => onOpenDish(octopusDish.id)}
              className="flex-1 group bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden flex flex-col sm:flex-row text-left transition-colors duration-state-change hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="sm:w-44 h-48 sm:h-auto shrink-0 overflow-hidden bg-surface-container-lowest">
                <DishImage
                  src={octopusDish.imageUrl}
                  alt={octopusDish.imageAlt}
                  title={octopusDish.name}
                  className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex flex-col justify-between gap-4 flex-1 min-w-0">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="inline-flex items-center gap-1.5 self-start font-mono text-mono-sm text-tertiary tabular-nums">
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary" aria-hidden="true" />
                    Live 2h: {octopusDish.live2h.toFixed(1)} (n = {octopusDish.liveN})
                  </span>
                  <h3 className="font-title text-title-lg text-on-surface group-hover:text-primary transition-colors">
                    {octopusDish.name}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {octopusDish.restaurant} — {octopusDish.branch}
                  </p>
                </div>
                <div className="pt-3 border-t border-outline-variant flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    7d: {octopusDish.recent7d.toFixed(1)} ({octopusDish.recentN}) • 90d:{' '}
                    {octopusDish.hist90d.toFixed(1)} ({octopusDish.histN})
                  </span>
                  <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </div>
              </div>
            </button>

            {/* Secondary Feature 2 */}
            <button
              type="button"
              onClick={() => onOpenDish(ramenDish.id)}
              className="flex-1 group bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden flex flex-col sm:flex-row text-left transition-colors duration-state-change hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="sm:w-44 h-48 sm:h-auto shrink-0 overflow-hidden bg-surface-container-lowest">
                <DishImage
                  src={ramenDish.imageUrl}
                  alt={ramenDish.imageAlt}
                  title={ramenDish.name}
                  className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex flex-col justify-between gap-4 flex-1 min-w-0">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="inline-flex items-center gap-1.5 self-start font-mono text-mono-sm text-primary tabular-nums">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
                    Recent 7d: {ramenDish.recent7d.toFixed(1)} (n = {ramenDish.recentN})
                  </span>
                  <h3 className="font-title text-title-lg text-on-surface group-hover:text-primary transition-colors truncate">
                    {ramenDish.name}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {ramenDish.restaurant} — {ramenDish.branch}
                  </p>
                </div>
                <div className="pt-3 border-t border-outline-variant flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    2h: {ramenDish.live2h.toFixed(1)} ({ramenDish.liveN}) • 90d:{' '}
                    {ramenDish.hist90d.toFixed(1)} ({ramenDish.histN.toLocaleString()})
                  </span>
                  <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
