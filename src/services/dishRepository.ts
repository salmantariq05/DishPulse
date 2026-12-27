import {
  BRANCH_SUMMARIES,
  BRANCH_LIST,
  INITIAL_DISHES,
  INITIAL_PULSE_EVENTS,
  type BranchName,
  type BranchSummary,
  type DishRecord,
  type PulseEvent,
} from '../data/dishes';
import { log } from '../utils/logger';

export interface StructuredExperienceInput {
  dishId: string;
  branch: BranchName;
  overallScore: number;
  temperatureScore: number;
  executionScore: number;
  focusLayer: string;
  tastingNote: string;
  dinerHandle?: string;
}

export interface SubmittedExperience extends StructuredExperienceInput {
  id: string;
  createdAtIso: string;
  timestampLabel: string;
  source: 'USER_LOCAL_SESSION';
}

export interface DishPulseRepository {
  readonly mode: 'DEMO_LOCAL' | 'SERVER_API';
  listDishes(): Promise<DishRecord[]>;
  getDishById(id: string): Promise<DishRecord | undefined>;
  listBranchSummaries(): Promise<BranchSummary[]>;
  listPulseEvents(): Promise<PulseEvent[]>;
  listSubmittedExperiences(dishId?: string): Promise<SubmittedExperience[]>;
  submitExperience(input: StructuredExperienceInput): Promise<SubmittedExperience>;
}

const STORAGE_KEY = 'dishpulse.submitted_experiences.v1';

function readStoredExperiences(): SubmittedExperience[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validDishIds = new Set(INITIAL_DISHES.map((dish) => dish.id));
    return parsed.filter((item): item is SubmittedExperience =>
      Boolean(item && validDishIds.has(item.dishId) && BRANCH_LIST.includes(item.branch))
    );
  } catch {
    return [];
  }
}

function writeStoredExperiences(items: SubmittedExperience[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    log('error', 'experience.save_failed', { error });
    throw new Error('Your browser could not save this check-in. Storage may be full or turned off.');
  }
}

function roundToOne(val: number): number {
  return Math.round(val * 10) / 10;
}

export class DemoLocalDishRepository implements DishPulseRepository {
  readonly mode = 'DEMO_LOCAL' as const;

  async listDishes(): Promise<DishRecord[]> {
    const submissions = readStoredExperiences();
    return INITIAL_DISHES.map((dish) => {
      const dishSubs = submissions.filter((s) => s.dishId === dish.id);
      if (dishSubs.length === 0) return dish;

      const addedCount = dishSubs.length;
      const totalLiveN = dish.liveN + addedCount;
      const sumLive =
        dish.live2h * dish.liveN + dishSubs.reduce((acc, item) => acc + item.overallScore, 0);
      const updatedLive2h = roundToOne(sumLive / totalLiveN);

      const updatedBenchmarks = dish.branchBenchmarks.map((b) => {
        const bSubs = dishSubs.filter((s) => s.branch === b.branch);
        if (bSubs.length === 0) return b;
        const bCount = b.liveN + bSubs.length;
        const bSum = b.live2h * b.liveN + bSubs.reduce((acc, item) => acc + item.overallScore, 0);
        return {
          ...b,
          liveN: bCount,
          live2h: roundToOne(bSum / bCount),
        };
      });

      return {
        ...dish,
        live2h: updatedLive2h,
        liveN: totalLiveN,
        branchBenchmarks: updatedBenchmarks,
      };
    });
  }

  async getDishById(id: string): Promise<DishRecord | undefined> {
    const all = await this.listDishes();
    return all.find((d) => d.id === id);
  }

  async listBranchSummaries(): Promise<BranchSummary[]> {
    return BRANCH_SUMMARIES;
  }

  async listPulseEvents(): Promise<PulseEvent[]> {
    const submissions = readStoredExperiences();
    const mappedSubmissions: PulseEvent[] = submissions.map((s) => {
      const dish = INITIAL_DISHES.find((d) => d.id === s.dishId);
      return {
        id: s.id,
        timestamp: 'Just submitted',
        branch: s.branch,
        restaurant: dish?.restaurant ?? 'Partner Kitchen',
        dishId: s.dishId,
        dishName: dish?.name ?? s.dishId,
        score: s.overallScore,
        passMinutes: dish?.passMinutes ?? 7.5,
        signalNote: `[Your Check-In · ${s.focusLayer}] ${s.tastingNote}`,
        status: s.overallScore >= 4.7 ? 'above' : s.overallScore >= 4.4 ? 'baseline' : 'watch',
      };
    });
    return [...mappedSubmissions, ...INITIAL_PULSE_EVENTS];
  }

  async listSubmittedExperiences(dishId?: string): Promise<SubmittedExperience[]> {
    const all = readStoredExperiences();
    return dishId ? all.filter((item) => item.dishId === dishId) : all;
  }

  async submitExperience(input: StructuredExperienceInput): Promise<SubmittedExperience> {
    const existing = readStoredExperiences();
    const record: SubmittedExperience = {
      ...input,
      id: `exp-${Date.now()}`,
      createdAtIso: new Date().toISOString(),
      timestampLabel: 'Submitted just now',
      source: 'USER_LOCAL_SESSION',
    };
    writeStoredExperiences([record, ...existing]);
    return record;
  }
}

const API_TIMEOUT_MS = 8000;

/** `fetch` that gives up after a set time instead of leaving the visitor waiting forever. */
async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(API_TIMEOUT_MS) });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    log('error', timedOut ? 'api.timeout' : 'api.network_error', { url, error });
    throw new Error(
      timedOut
        ? 'The server took too long to answer. Please try again.'
        : 'Could not reach the server. Check your connection and try again.'
    );
  }
}

/**
 * Supabase-ready server-proxy adapter (no client-side credentials).
 * Enable once backend `/api/*` routes are configured with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 */
export class ServerApiDishRepository implements DishPulseRepository {
  readonly mode = 'SERVER_API' as const;

  constructor(private readonly baseUrl = '/api') {}

  async listDishes(): Promise<DishRecord[]> {
    const res = await fetchWithTimeout(`${this.baseUrl}/dishes`);
    if (!res.ok) throw new Error(`Failed to fetch dishes (${res.status})`);
    return res.json();
  }

  async getDishById(id: string): Promise<DishRecord | undefined> {
    const res = await fetchWithTimeout(`${this.baseUrl}/dishes/${encodeURIComponent(id)}`);
    if (res.status === 404) return undefined;
    if (!res.ok) throw new Error(`Failed to fetch dish (${res.status})`);
    return res.json();
  }

  async listBranchSummaries(): Promise<BranchSummary[]> {
    const res = await fetchWithTimeout(`${this.baseUrl}/branches`);
    if (!res.ok) throw new Error(`Failed to fetch branches (${res.status})`);
    return res.json();
  }

  async listPulseEvents(): Promise<PulseEvent[]> {
    const res = await fetchWithTimeout(`${this.baseUrl}/pulse`);
    if (!res.ok) throw new Error(`Failed to fetch pulse events (${res.status})`);
    return res.json();
  }

  async listSubmittedExperiences(dishId?: string): Promise<SubmittedExperience[]> {
    const query = dishId ? `?dishId=${encodeURIComponent(dishId)}` : '';
    const res = await fetchWithTimeout(`${this.baseUrl}/experiences${query}`);
    if (!res.ok) throw new Error(`Failed to fetch experiences (${res.status})`);
    return res.json();
  }

  async submitExperience(input: StructuredExperienceInput): Promise<SubmittedExperience> {
    const res = await fetchWithTimeout(`${this.baseUrl}/experiences`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(`Failed to submit experience (${res.status})`);
    return res.json();
  }
}

export const dishRepository: DishPulseRepository = new DemoLocalDishRepository();
