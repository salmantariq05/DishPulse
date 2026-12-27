import { useState, type FormEvent } from 'react';
import { BRANCH_LIST, type BranchName, type DishRecord } from '../data/dishes';
import type {
  StructuredExperienceInput,
  SubmittedExperience,
} from '../services/dishRepository';
import { LazyDish3DViewport } from '../components/LazyDish3DViewport';
import { DishImage } from '../components/DishImage';

interface DishDetailViewProps {
  dish: DishRecord;
  allDishes: DishRecord[];
  submittedExperiences: SubmittedExperience[];
  inCompare: boolean;
  onSelectDish: (dishId: string) => void;
  onBackToExplorer: () => void;
  onToggleCompare: (dishId: string) => void;
  onSubmitExperience: (input: StructuredExperienceInput) => Promise<void>;
}

interface FormErrors {
  overallScore?: string;
  tastingNote?: string;
}

export function DishDetailView({
  dish,
  allDishes,
  submittedExperiences,
  inCompare,
  onSelectDish,
  onBackToExplorer,
  onToggleCompare,
  onSubmitExperience,
}: DishDetailViewProps) {
  const [branch, setBranch] = useState<BranchName>(dish.branch);
  const [overallScore, setOverallScore] = useState<string>('4.8');
  const [temperatureScore, setTemperatureScore] = useState<number>(5);
  const [executionScore, setExecutionScore] = useState<number>(5);
  const [focusLayer, setFocusLayer] = useState<string>(dish.layers[0]?.name ?? 'Overall Balance');
  const [tastingNote, setTastingNote] = useState<string>('');
  const [dinerHandle, setDinerHandle] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  // Sync default branch & layer when switching dishes
  const [trackedDishId, setTrackedDishId] = useState(dish.id);
  if (trackedDishId !== dish.id) {
    setTrackedDishId(dish.id);
    setBranch(dish.branch);
    setFocusLayer(dish.layers[0]?.name ?? 'Overall Balance');
    setSubmitSuccess(null);
    setSubmitError(null);
    setErrors({});
  }

  const dishSubmissions = submittedExperiences.filter((s) => s.dishId === dish.id);
  const delta = dish.live2h - dish.hist90d;

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const num = Number(overallScore);
    if (Number.isNaN(num) || num < 1 || num > 5) {
      nextErrors.overallScore = 'Enter an overall score between 1.0 and 5.0.';
    }
    const trimmed = tastingNote.trim();
    if (trimmed.length < 12) {
      nextErrors.tastingNote = 'Describe texture, seasoning, or temperature (at least 12 characters).';
    } else if (trimmed.length > 400) {
      nextErrors.tastingNote = 'Keep tasting notes under 400 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitSuccess(null);
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await onSubmitExperience({
        dishId: dish.id,
        branch,
        overallScore: Math.round(Number(overallScore) * 10) / 10,
        temperatureScore,
        executionScore,
        focusLayer,
        tastingNote: tastingNote.trim(),
        dinerHandle: dinerHandle.trim() || undefined,
      });
      setTastingNote('');
      setSubmitSuccess(
        `Experience logged for ${dish.name} (${branch}). Your local demo feedback has been saved.`
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save structured experience.');
    } finally {
      setSubmitting(false);
    }
  };

  const exploreLabel =
    dish.rigKind === 'pizza'
      ? 'Explore Pizza'
      : dish.rigKind === 'burger'
        ? 'Explore Burger'
        : 'Explore Ramen';

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-10 lg:py-14 flex flex-col gap-12">
      {/* Top Breadcrumb & Quick Dish Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-outline-variant">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToExplorer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container border border-outline-variant font-label text-label-sm text-on-surface hover:border-primary transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>All Dishes</span>
          </button>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {dish.restaurant} · {dish.branch} · {dish.station}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
          <label htmlFor="dish-switcher" className="font-mono text-mono-sm text-on-surface-variant">
            Inspect Dish:
          </label>
          <select
            id="dish-switcher"
            value={dish.id}
            onChange={(e) => onSelectDish(e.target.value)}
            className="min-w-0 max-w-full px-3 py-2 rounded-lg bg-surface-container border border-outline-variant text-on-surface font-label text-label-sm focus:outline-none focus:border-primary"
          >
            {allDishes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.restaurant} — {d.branch})
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-pressed={inCompare}
            onClick={() => onToggleCompare(dish.id)}
            className={`px-4 py-2 rounded-lg border font-label text-label-sm transition-colors whitespace-nowrap ${
              inCompare
                ? 'bg-primary-container/60 border-primary text-primary'
                : 'bg-surface-container border-outline-variant text-on-surface hover:border-primary'
            }`}
          >
            {inCompare ? 'In Compare ✓' : '+ Add to Compare'}
          </button>
        </div>
      </div>

      {/* Main Split: Editorial Intelligence + 3D/2D Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Dish Thesis & Separated Windows */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-primary uppercase">
              {dish.category} • {dish.price ? `PKR ${dish.price.toLocaleString()}` : 'Price not verified'} · SAMPLE MENU
            </span>
            <h1 className="font-headline text-display-lg text-on-surface text-balance">
              {dish.name}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant">{dish.tastingThesis}</p>
          </div>

          {/* Separated Live vs Recent vs Historical */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-mono-sm text-on-surface-variant uppercase">
                Time-Window Separation
              </span>
              <span
                className={`font-mono text-mono-sm tabular-nums ${
                  delta >= 0 ? 'text-tertiary' : 'text-warning'
                }`}
              >
                {delta >= 0 ? '+' : ''}
                {delta.toFixed(1)} vs 90d baseline
              </span>
            </div>

            <div className="grid grid-cols-3 pt-3 border-t border-outline-variant divide-x divide-outline-variant">
              <div className="pr-3">
                <span className="block font-mono text-title-lg text-tertiary tabular-nums">
                  {dish.live2h.toFixed(1)}
                </span>
                <span className="block font-label text-label-sm text-on-surface-variant tabular-nums">
                  Live 2h · n={dish.liveN}
                </span>
              </div>
              <div className="px-3">
                <span className="block font-mono text-title-lg text-on-surface tabular-nums">
                  {dish.recent7d.toFixed(1)}
                </span>
                <span className="block font-label text-label-sm text-on-surface-variant tabular-nums">
                  Recent 7d · n={dish.recentN}
                </span>
              </div>
              <div className="pl-3">
                <span className="block font-mono text-title-lg text-secondary tabular-nums">
                  {dish.hist90d.toFixed(1)}
                </span>
                <span className="block font-label text-label-sm text-on-surface-variant tabular-nums">
                  Hist 90d · n={dish.histN.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Layer-by-Layer Culinary Breakdown */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-title text-title-md text-on-surface">
                Culinary Layer Execution ({dish.layers.length})
              </h2>
              <span className="font-mono text-mono-sm text-on-surface-variant">DEMO DATA</span>
            </div>
            <div className="divide-y divide-outline-variant">
              {dish.layers.map((layer) => (
                <div key={layer.shortLabel} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-on-surface">
                      {layer.indexLabel}. {layer.name}
                    </span>
                    <span className="font-mono text-mono-sm text-tertiary tabular-nums">
                      {layer.consistencyPct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${layer.consistencyPct}%` }}
                    />
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant">{layer.notes}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Showcase: Dedicated 3D WebGL OR Layered 2D Placeholder */}
        <div className="lg:col-span-7">
          {dish.hasDedicated3D ? (
            <LazyDish3DViewport
              dishTitle={`${dish.name} — ${dish.branch}`}
              rigKind={dish.rigKind}
              layers={dish.layers}
              fallbackImageUrl={dish.imageUrl}
              fallbackImageAlt={dish.imageAlt}
              exploreActionLabel={exploreLabel}
            />
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-outline-variant">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-mono-sm text-primary uppercase">
                      2D Layered Anatomy • Placeholder for Custom 3D Asset
                    </span>
                  </div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    {dish.name} — {dish.branch}
                  </h2>
                </div>
                <span className="px-3 py-1 rounded bg-surface-container-high border border-outline-variant font-mono text-mono-sm text-secondary">
                  NO GLB SUPPLIED · LAYERED FALLBACK
                </span>
              </div>

              <div className="relative rounded-xl overflow-hidden border border-outline-variant bg-surface-container-lowest">
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <DishImage
                    src={dish.imageUrl}
                    alt={dish.imageAlt}
                    title={dish.name}
                    sizes="(min-width: 1024px) 700px, 100vw"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 bg-surface-container-low border-t border-outline-variant grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {dish.layers.map((layer) => (
                    <div
                      key={layer.shortLabel}
                      className="p-3.5 rounded-lg bg-surface-container border border-outline-variant flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-sm text-primary">
                          {layer.shortLabel}
                        </span>
                        <span className="font-mono text-mono-sm text-tertiary tabular-nums">
                          {layer.consistencyPct}%
                        </span>
                      </div>
                      <span className="font-body text-body-md text-on-surface-variant">
                        {layer.notes}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Branch Benchmarks + Structured Food Experience Submission */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8 border-t border-outline-variant">
        {/* Branch Comparison Table & Local Check-ins */}
        <div className="lg:col-span-7 flex flex-col gap-8">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                Branch Execution Comparison
              </h2>
              <span className="font-mono text-mono-sm text-on-surface-variant">DEMO DATA</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant font-mono text-mono-sm text-on-surface-variant">
                    <th className="py-2.5 pr-4 font-medium">Branch</th>
                    <th className="py-2.5 px-3 font-medium">Live 2h</th>
                    <th className="py-2.5 px-3 font-medium">Recent 7d</th>
                    <th className="py-2.5 px-3 font-medium">Hist 90d</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Avg Pass</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-mono text-mono-sm tabular-nums">
                  {dish.branchBenchmarks.map((b) => (
                    <tr key={b.branch} className="hover:bg-surface-container/60 transition-colors">
                      <td className="py-3 pr-4 font-body text-body-md text-on-surface">
                        {b.branch}
                        <span className="block font-mono text-mono-sm text-on-surface-variant">
                          {b.restaurant}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-tertiary">
                        {b.live2h.toFixed(1)}{' '}
                        <span className="text-on-surface-variant">(n={b.liveN})</span>
                      </td>
                      <td className="py-3 px-3 text-on-surface">
                        {b.recent7d.toFixed(1)}{' '}
                        <span className="text-on-surface-variant">(n={b.recentN})</span>
                      </td>
                      <td className="py-3 px-3 text-secondary">
                        {b.hist90d.toFixed(1)}{' '}
                        <span className="text-on-surface-variant">(n={b.histN.toLocaleString()})</span>
                      </td>
                      <td className="py-3 pl-3 text-right text-on-surface">
                        {b.avgPassMinutes.toFixed(1)}m
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Local Submitted Structured Experiences */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                Your Logged Tasting Experiences
              </h2>
              <span className="font-mono text-mono-sm text-tertiary">
                LOCAL SESSION ({dishSubmissions.length})
              </span>
            </div>

            {dishSubmissions.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant py-4">
                No structured experiences logged for this dish yet. Use the form to record your tasting check-in.
              </p>
            ) : (
              <div className="divide-y divide-outline-variant">
                {dishSubmissions.map((sub) => (
                  <div key={sub.id} className="py-4 first:pt-0 last:pb-0 flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-mono-sm tabular-nums">
                      <span className="text-tertiary">
                        {sub.branch} · {sub.focusLayer} · {sub.timestampLabel}
                      </span>
                      <span className="text-primary">
                        Overall {sub.overallScore.toFixed(1)}/5 · Temp {sub.temperatureScore}/5 · Exec{' '}
                        {sub.executionScore}/5
                      </span>
                    </div>
                    <p className="font-body text-body-md text-on-surface">{sub.tastingNote}</p>
                    {sub.dinerHandle && (
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        Logged by {sub.dinerHandle}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Structured Food Experience Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-surface-container-low border border-outline-variant rounded-xl p-6 flex flex-col gap-5"
          >
            <div>
              <span className="font-mono text-mono-sm text-primary uppercase">
                Structured Food Experience
              </span>
              <h2 className="font-headline text-headline-md text-on-surface mt-1">
                Log Tonight’s Tasting Check-In
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Submissions persist in your browser session and immediately update the live 2-hour window.
              </p>
            </div>

            {submitSuccess && (
              <div
                role="status"
                className="p-3.5 rounded-lg bg-surface-container border border-tertiary/50 text-tertiary font-body text-body-md"
              >
                {submitSuccess}
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-surface-container border border-error/50 text-error font-body text-body-md"
              >
                {submitError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="exp-branch" className="font-label text-label-sm text-on-surface">
                  Branch Visited
                </label>
                <select
                  id="exp-branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value as BranchName)}
                  className="px-3 py-2.5 rounded-lg bg-surface-container border border-outline-variant text-on-surface font-body text-body-md focus:outline-none focus:border-primary"
                >
                  {BRANCH_LIST.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="exp-score" className="font-label text-label-sm text-on-surface">
                  Overall Score (1.0–5.0)
                </label>
                <input
                  id="exp-score"
                  type="number"
                  min={1}
                  max={5}
                  step={0.1}
                  value={overallScore}
                  aria-invalid={Boolean(errors.overallScore)}
                  aria-describedby={errors.overallScore ? 'exp-score-err' : undefined}
                  onChange={(e) => setOverallScore(e.target.value)}
                  className="px-3 py-2.5 rounded-lg bg-surface-container border border-outline-variant text-on-surface font-mono text-mono-md tabular-nums focus:outline-none focus:border-primary"
                />
                {errors.overallScore && (
                  <span id="exp-score-err" className="font-body text-label-sm text-error">
                    {errors.overallScore}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="exp-temp" className="font-label text-label-sm text-on-surface">
                  Pass Temp ({temperatureScore}/5)
                </label>
                <input
                  id="exp-temp"
                  type="range"
                  min={1}
                  max={5}
                  value={temperatureScore}
                  onChange={(e) => setTemperatureScore(Number(e.target.value))}
                  className="accent-primary cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="exp-exec" className="font-label text-label-sm text-on-surface">
                  Layer Execution ({executionScore}/5)
                </label>
                <input
                  id="exp-exec"
                  type="range"
                  min={1}
                  max={5}
                  value={executionScore}
                  onChange={(e) => setExecutionScore(Number(e.target.value))}
                  className="accent-primary cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="exp-layer" className="font-label text-label-sm text-on-surface">
                Standout Culinary Layer
              </label>
              <select
                id="exp-layer"
                value={focusLayer}
                onChange={(e) => setFocusLayer(e.target.value)}
                className="px-3 py-2.5 rounded-lg bg-surface-container border border-outline-variant text-on-surface font-body text-body-md focus:outline-none focus:border-primary"
              >
                {dish.layers.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.indexLabel}. {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="exp-note" className="font-label text-label-sm text-on-surface">
                  Structured Tasting Note
                </label>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {tastingNote.trim().length}/400
                </span>
              </div>
              <textarea
                id="exp-note"
                rows={3}
                value={tastingNote}
                aria-invalid={Boolean(errors.tastingNote)}
                aria-describedby={errors.tastingNote ? 'exp-note-err' : undefined}
                onChange={(e) => setTastingNote(e.target.value)}
                placeholder="Describe what you actually experienced: taste, freshness, temperature, portion or value..."
                className="px-3 py-2.5 rounded-lg bg-surface-container border border-outline-variant text-on-surface placeholder-outline font-body text-body-md focus:outline-none focus:border-primary"
              />
              {errors.tastingNote && (
                <span id="exp-note-err" className="font-body text-label-sm text-error">
                  {errors.tastingNote}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="exp-handle" className="font-label text-label-sm text-on-surface">
                Your Name or Handle (Optional)
              </label>
              <input
                id="exp-handle"
                type="text"
                value={dinerHandle}
                onChange={(e) => setDinerHandle(e.target.value)}
                placeholder="Optional display name"
                className="px-3 py-2.5 rounded-lg bg-surface-container border border-outline-variant text-on-surface placeholder-outline font-body text-body-md focus:outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-5 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {submitting ? 'Logging Experience...' : 'Submit Food Experience'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
