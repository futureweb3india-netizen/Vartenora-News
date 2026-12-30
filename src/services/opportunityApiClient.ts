import { auth as firebaseAuth, isFirebaseConfigured } from '../config/firebase';
import {
  clearPerformanceSessionToken,
  ensurePerformanceSessionToken,
} from './performance/pointsApiClient';
import type { UserRole } from '../types/user';

export interface OpportunityActor {
  uid: string;
  role: UserRole;
  displayName?: string;
}

const getToken = async (actor: OpportunityActor): Promise<string> => {
  if (isFirebaseConfigured && firebaseAuth.currentUser && firebaseAuth.currentUser.uid === actor.uid) {
    try {
      return await firebaseAuth.currentUser.getIdToken();
    } catch {
      // Fallback to preview HMAC session token in local dev preview
    }
  }
  return ensurePerformanceSessionToken(actor.uid, actor.role);
};

async function oppFetch<T>(
  path: string,
  options: RequestInit = {},
  actor?: OpportunityActor | null,
  isRetry = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (actor) {
    const token = await getToken(actor);
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api/opportunities${path}`, { ...options, headers });
  if (res.status === 401 && actor && !isRetry) {
    clearPerformanceSessionToken();
    return oppFetch<T>(path, options, actor, true);
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Request failed (${res.status})`);
  }
  return payload as T;
}

export const opportunityApi = {
  getRecommendations: (actor: OpportunityActor, stateId?: string, includeDismissed = false) => {
    const qs = new URLSearchParams();
    if (stateId) qs.set('stateId', stateId);
    if (includeDismissed) qs.set('includeDismissed', 'true');
    const q = qs.toString();
    return oppFetch<any>(`/recommendations${q ? `?${q}` : ''}`, {}, actor);
  },
  sendFeedback: (actor: OpportunityActor, itemKey: string, action: 'save' | 'unsave' | 'dismiss' | 'restore') =>
    oppFetch<any>('/feedback', { method: 'POST', body: JSON.stringify({ itemKey, action }) }, actor),
  getRegionalGaps: (stateId?: string) =>
    oppFetch<any>(`/gaps${stateId ? `?stateId=${encodeURIComponent(stateId)}` : ''}`),
};

export type IntelligenceGeoLevel = 'national' | 'state' | 'district' | 'block' | 'village_ward';

const intelGetCache = new Map<string, { data: unknown; expiresAt: number }>();
const intelInflight = new Map<string, Promise<unknown>>();
const INTEL_CACHE_TTL_MS = 20_000;

export const clearIntelligenceClientCache = () => {
  intelGetCache.clear();
  intelInflight.clear();
};

async function intelFetch<T>(
  path: string,
  options: RequestInit = {},
  actor?: OpportunityActor | null,
  isRetry = false,
  bypassCache = false
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const cacheKey = `${actor?.uid || 'public'}:${actor?.role || 'guest'}:${path}`;

  if (method === 'GET' && !bypassCache) {
    const cached = intelGetCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const existing = intelInflight.get(cacheKey);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const run = (async (): Promise<T> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    if (actor) {
      try {
        const token = await getToken(actor);
        headers.Authorization = `Bearer ${token}`;
      } catch {
        // Proceed publicly if token cannot be resolved
      }
    }

    const res = await fetch(`/api/intelligence${path}`, { ...options, headers });
    if (res.status === 401 && actor && !isRetry) {
      clearPerformanceSessionToken();
      return intelFetch<T>(path, options, actor, true, true);
    }
    if (res.status === 429) {
      throw new Error('बहुत अधिक अनुरोध भेजे गए (Rate limit)। कृपया कुछ सेकंड रुककर पुनः प्रयास करें।');
    }
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.message || payload.error || `Request failed (${res.status})`);
    }
    if (method === 'GET') {
      intelGetCache.set(cacheKey, { data: payload, expiresAt: Date.now() + INTEL_CACHE_TTL_MS });
    }
    return payload as T;
  })();

  if (method === 'GET' && !bypassCache) {
    intelInflight.set(cacheKey, run);
  }
  try {
    return await run;
  } finally {
    if (method === 'GET') {
      intelInflight.delete(cacheKey);
    }
  }
}

export const intelligenceApi = {
  clearCache: clearIntelligenceClientCache,
  getDashboard: (
    params: {
      level?: IntelligenceGeoLevel;
      stateId?: string;
      districtName?: string;
      blockName?: string;
      category?: string;
      periodId?: string;
      include?: string;
    },
    actor?: OpportunityActor | null,
    bypassCache = false
  ) => {
    const qs = new URLSearchParams();
    if (params.level) qs.set('level', params.level);
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.districtName) qs.set('districtName', params.districtName);
    if (params.blockName) qs.set('blockName', params.blockName);
    if (params.category) qs.set('category', params.category);
    if (params.periodId) qs.set('periodId', params.periodId);
    if (params.include) qs.set('include', params.include);
    const q = qs.toString();
    return intelFetch<any>(`/dashboard${q ? `?${q}` : ''}`, {}, actor, false, bypassCache);
  },
  getScenarios: (stateId?: string) =>
    intelFetch<any>(`/scenarios${stateId ? `?stateId=${encodeURIComponent(stateId)}` : ''}`),
  getGrowthReport: (stateId?: string) =>
    intelFetch<any>(`/growth-report${stateId ? `?stateId=${encodeURIComponent(stateId)}` : ''}`),
  getGrowthReportCsvUrl: (stateId?: string) =>
    `/api/intelligence/growth-report?format=csv${stateId ? `&stateId=${encodeURIComponent(stateId)}` : ''}`,
  listSnapshots: () => intelFetch<any>('/snapshots'),
  recomputeSnapshot: async (actor: OpportunityActor, periodId?: string) => {
    const res = await intelFetch<any>(
      '/recompute',
      { method: 'POST', body: JSON.stringify(periodId ? { periodId } : {}) },
      actor,
      false,
      true
    );
    clearIntelligenceClientCache();
    return res;
  },
};
