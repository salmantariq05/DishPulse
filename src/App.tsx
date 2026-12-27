import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_DISHES,
  type BranchName,
  type BranchSummary,
  type DishRecord,
  type PulseEvent,
} from './data/dishes';
import {
  dishRepository,
  type StructuredExperienceInput,
  type SubmittedExperience,
} from './services/dishRepository';
import { Navbar, type AppRoute } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingView } from './views/LandingView';
import { DishExplorerView } from './views/DishExplorerView';
import { LiveBranchPulseView } from './views/LiveBranchPulseView';
import { DishDetailView } from './views/DishDetailView';
import { CompareDishesView } from './views/CompareDishesView';
import { log } from './utils/logger';

function parseHashRoute(): { route: AppRoute; dishId?: string } {
  if (typeof window === 'undefined') return { route: 'overview' };
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === 'overview') return { route: 'overview' };
  if (raw === 'explorer') return { route: 'explorer' };
  if (raw === 'pulse') return { route: 'pulse' };
  if (raw === 'compare') return { route: 'compare' };
  if (raw === 'detail') return { route: 'detail' };
  if (raw.startsWith('detail/')) {
    return { route: 'detail', dishId: decodeURIComponent(raw.slice('detail/'.length)) };
  }
  return { route: 'overview' };
}

export default function App() {
  const initialHash = parseHashRoute();
  const [route, setRoute] = useState<AppRoute>(initialHash.route);
  const [activeDishId, setActiveDishId] = useState<string>(
    initialHash.dishId || INITIAL_DISHES[0].id
  );
  const [explorerQuery, setExplorerQuery] = useState<string>('');
  const [explorerBranch, setExplorerBranch] = useState<BranchName | 'all'>('all');
  const [compareIds, setCompareIds] = useState<string[]>([
    INITIAL_DISHES[0].id,
    INITIAL_DISHES[1].id,
    INITIAL_DISHES[2].id,
  ]);

  const [dishes, setDishes] = useState<DishRecord[]>(INITIAL_DISHES);
  const [branches, setBranches] = useState<BranchSummary[]>([]);
  const [pulseEvents, setPulseEvents] = useState<PulseEvent[]>([]);
  const [submittedExperiences, setSubmittedExperiences] = useState<SubmittedExperience[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // `silent` refreshes the numbers without flashing the loading skeletons
  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [dishList, branchList, eventsList, subsList] = await Promise.all([
        dishRepository.listDishes(),
        dishRepository.listBranchSummaries(),
        dishRepository.listPulseEvents(),
        dishRepository.listSubmittedExperiences(),
      ]);
      setDishes(dishList);
      setBranches(branchList);
      setPulseEvents(eventsList);
      setSubmittedExperiences(subsList);
    } catch (err) {
      log('error', 'data.load_failed', { error: err });
      setError(err instanceof Error ? err.message : 'Unable to load DishPulse data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      if (parsed.dishId) setActiveDishId(parsed.dishId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, dishId?: string) => {
    setRoute(nextRoute);
    if (dishId) setActiveDishId(dishId);
    const hash =
      nextRoute === 'detail' && dishId
        ? `#detail/${encodeURIComponent(dishId)}`
        : `#${nextRoute}`;
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenDish = useCallback(
    (dishId: string) => {
      navigate('detail', dishId);
    },
    [navigate]
  );

  const handleHeroSearch = useCallback(
    (query: string, branch: BranchName | 'all') => {
      setExplorerQuery(query);
      setExplorerBranch(branch);
      navigate('explorer');
    },
    [navigate]
  );

  const handleToggleCompare = useCallback((dishId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(dishId)) {
        return prev.filter((id) => id !== dishId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), dishId];
      }
      return [...prev, dishId];
    });
  }, []);

  const handleChangeCompareSlot = useCallback((slotIndex: number, dishId: string) => {
    setCompareIds((prev) => {
      const next = [...prev];
      next[slotIndex] = dishId;
      return next;
    });
  }, []);

  const handleSubmitExperience = useCallback(
    async (input: StructuredExperienceInput) => {
      // Optimistic UI: show the check-in immediately, then undo it if saving fails
      const pending: SubmittedExperience = {
        ...input,
        id: `pending-${crypto.randomUUID()}`,
        createdAtIso: new Date().toISOString(),
        timestampLabel: 'Saving…',
        source: 'USER_LOCAL_SESSION',
      };
      setSubmittedExperiences((prev) => [pending, ...prev]);
      try {
        await dishRepository.submitExperience(input);
      } catch (err) {
        setSubmittedExperiences((prev) => prev.filter((item) => item.id !== pending.id));
        throw err;
      }
      await loadData(true);
    },
    [loadData]
  );

  const activeDish = dishes.find((d) => d.id === activeDishId) ?? dishes[0];

  return (
    <div className="min-h-screen flex flex-col grain-overlay bg-surface text-on-surface">
      <Navbar
        currentRoute={route}
        compareCount={compareIds.length}
        onNavigate={(r) => navigate(r)}
      />

      <main key={route} className="flex-1 page-enter">
        {route === 'overview' && (
          <LandingView
            dishes={dishes}
            onNavigate={(r) => navigate(r)}
            onSearchSubmit={handleHeroSearch}
            onOpenDish={handleOpenDish}
          />
        )}

        {route === 'explorer' && (
          <DishExplorerView
            dishes={dishes}
            loading={loading}
            error={error}
            initialQuery={explorerQuery}
            initialBranch={explorerBranch}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            onOpenDish={handleOpenDish}
            onOpenCompare={() => navigate('compare')}
            onRetryLoad={() => void loadData()}
          />
        )}

        {route === 'pulse' && (
          <LiveBranchPulseView
            branches={branches}
            events={pulseEvents}
            onOpenDish={handleOpenDish}
          />
        )}

        {route === 'detail' && activeDish && (
          <DishDetailView
            dish={activeDish}
            allDishes={dishes}
            submittedExperiences={submittedExperiences}
            inCompare={compareIds.includes(activeDish.id)}
            onSelectDish={handleOpenDish}
            onBackToExplorer={() => navigate('explorer')}
            onToggleCompare={handleToggleCompare}
            onSubmitExperience={handleSubmitExperience}
          />
        )}

        {route === 'compare' && (
          <CompareDishesView
            dishes={dishes}
            selectedIds={compareIds}
            onChangeSlot={handleChangeCompareSlot}
            onRemoveSlot={handleToggleCompare}
            onOpenDish={handleOpenDish}
            onOpenExplorer={() => navigate('explorer')}
          />
        )}
      </main>

      <Footer onNavigate={(r) => navigate(r)} />
    </div>
  );
}
