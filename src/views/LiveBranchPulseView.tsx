import { useMemo, useState } from 'react';
import {
  BRANCH_LIST,
  type BranchName,
  type BranchSummary,
  type PulseEvent,
} from '../data/dishes';

interface LiveBranchPulseViewProps {
  branches: BranchSummary[];
  events: PulseEvent[];
  onOpenDish: (dishId: string) => void;
}

export function LiveBranchPulseView({
  branches,
  events,
  onOpenDish,
}: LiveBranchPulseViewProps) {
  const [selectedBranch, setSelectedBranch] = useState<BranchName | 'all'>('all');
  const [windowFilter, setWindowFilter] = useState<'all' | 'above' | 'watch'>('all');
  const [livePaused, setLivePaused] = useState(false);

  const visibleBranches = useMemo(() => {
    return selectedBranch === 'all'
      ? branches
      : branches.filter((b) => b.branch === selectedBranch);
  }, [branches, selectedBranch]);

  const filteredEvents = useMemo(() => {
    return events.filter((evt) => {
      if (selectedBranch !== 'all' && evt.branch !== selectedBranch) return false;
      if (windowFilter === 'above' && evt.status !== 'above') return false;
      if (windowFilter === 'watch' && evt.status !== 'watch') return false;
      return true;
    });
  }, [events, selectedBranch, windowFilter]);

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-12 lg:py-16 flex flex-col gap-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-outline-variant">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-mono-sm text-tertiary uppercase">
              Branch Feedback • Waiting for real visits
            </span>
          </div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Real experiences, organized by branch
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-2xl">
            This page will show branch-level patterns after customers submit genuine dish experiences. No sample ratings are being presented as real data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedBranch('all')}
            className={`px-3.5 py-2 rounded-lg font-label text-label-sm transition-colors whitespace-nowrap ${
              selectedBranch === 'all'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface'
            }`}
          >
            All Branches
          </button>
          {BRANCH_LIST.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setSelectedBranch(b)}
              className={`px-3.5 py-2 rounded-lg font-label text-label-sm transition-colors whitespace-nowrap ${
                selectedBranch === b
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>


      {visibleBranches.length === 0 && (
        <div className="rounded-xl border border-outline-variant bg-surface-container-low p-8 text-center">
          <h2 className="font-headline text-headline-md text-on-surface">No verified branch data yet</h2>
          <p className="mt-2 font-body text-body-md text-on-surface-variant">The demo catalogue is ready, but branch averages and historical trends will stay empty until genuine customer check-ins are collected.</p>
        </div>
      )}

      {/* Branch Execution Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleBranches.map((b) => {
          const delta = b.live2hAvg - b.hist90dAvg;
          const deltaLabel = `${delta >= 0 ? '+' : ''}${delta.toFixed(2)} vs 90d`;
          const isPositive = delta >= 0;
          const livePct = Math.min(100, Math.max(0, (b.live2hAvg / 5) * 100));
          const recentPct = Math.min(100, Math.max(0, (b.recent7dAvg / 5) * 100));
          const histPct = Math.min(100, Math.max(0, (b.hist90dAvg / 5) * 100));

          return (
            <div
              key={b.branch}
              className="bg-surface-container-low border border-outline-variant rounded-xl p-6 flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    {b.flagshipRestaurant} · {b.activeStations} active stations
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface mt-1">
                    {b.branch} Branch
                  </h2>
                </div>
                <span
                  className={`px-3 py-1 rounded-full border font-mono text-mono-sm tabular-nums whitespace-nowrap ${
                    isPositive
                      ? 'border-tertiary/50 text-tertiary bg-surface-container'
                      : 'border-warning/50 text-warning bg-surface-container'
                  }`}
                >
                  {deltaLabel}
                </span>
              </div>

              <p className="font-body text-body-md text-on-surface-variant">{b.kitchenNote}</p>

              {/* Separated Service Window Bars */}
              <div className="space-y-3 pt-2 border-t border-outline-variant">
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-mono-sm tabular-nums">
                    <span className="text-tertiary">Live 2h Window (n = {b.liveSamples})</span>
                    <span className="text-tertiary">{b.live2hAvg.toFixed(2)} / 5.00</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-tertiary rounded-full transition-all duration-surface-enter"
                      style={{ width: `${livePct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-mono-sm tabular-nums">
                    <span className="text-primary">Recent 7d Rolling</span>
                    <span className="text-primary">{b.recent7dAvg.toFixed(2)} / 5.00</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-surface-enter"
                      style={{ width: `${recentPct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-mono-sm tabular-nums">
                    <span className="text-secondary">Historical 90d Baseline</span>
                    <span className="text-secondary">{b.hist90dAvg.toFixed(2)} / 5.00</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full transition-all duration-surface-enter"
                      style={{ width: `${histPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-outline-variant font-mono text-mono-sm text-on-surface-variant tabular-nums">
                <span>Avg Pass Time: {b.avgPassMinutes.toFixed(1)} min</span>
                <span>Sample Window: Tonight</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Check-In Feed (DEMO DATA + Local User Submissions) */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant">
          <div>
            <span className="font-mono text-mono-sm text-primary uppercase">
              Service Feed • Customer Check-Ins
            </span>
            <h2 className="font-headline text-headline-md text-on-surface mt-1">
              Recent dish experiences
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWindowFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-label text-label-sm ${
                windowFilter === 'all'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              All Signals
            </button>
            <button
              type="button"
              onClick={() => setWindowFilter('above')}
              className={`px-3 py-1.5 rounded-lg font-label text-label-sm ${
                windowFilter === 'above'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Above Baseline
            </button>
            <button
              type="button"
              onClick={() => setWindowFilter('watch')}
              className={`px-3 py-1.5 rounded-lg font-label text-label-sm ${
                windowFilter === 'watch'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Drift Watch
            </button>
            <button
              type="button"
              aria-pressed={livePaused}
              onClick={() => setLivePaused((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container font-label text-label-sm text-on-surface hover:border-primary"
            >
              {livePaused ? 'Resume Feed' : 'Freeze Snapshot'}
            </button>
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="py-10 text-center text-on-surface-variant font-body text-body-md">
            No kitchen pass events match the selected branch and signal filter.
          </div>
        ) : (
          <div className="divide-y divide-outline-variant">
            {filteredEvents.map((evt) => {
              const statusColor =
                evt.status === 'above'
                  ? 'text-tertiary'
                  : evt.status === 'watch'
                    ? 'text-warning'
                    : 'text-secondary';
              const statusText =
                evt.status === 'above'
                  ? 'Above 90d'
                  : evt.status === 'watch'
                    ? 'Drift Watch'
                    : 'On Baseline';

              return (
                <div
                  key={evt.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      <span className={statusColor}>{statusText}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {evt.restaurant} — {evt.branch}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{evt.timestamp}</span>
                      <span aria-hidden="true">·</span>
                      <span>Pass {evt.passMinutes.toFixed(1)}m</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenDish(evt.dishId)}
                      className="text-left font-title text-title-md text-on-surface hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                    >
                      {evt.dishName}
                    </button>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {evt.signalNote}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <span className={`block font-mono text-title-lg tabular-nums ${statusColor}`}>
                        {evt.score.toFixed(1)}
                      </span>
                      <span className="block font-mono text-mono-sm text-on-surface-variant">
                        / 5.0
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenDish(evt.dishId)}
                      className="px-3.5 py-2 rounded-lg bg-surface-container border border-outline-variant font-label text-label-sm text-on-surface hover:border-primary transition-colors whitespace-nowrap"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
