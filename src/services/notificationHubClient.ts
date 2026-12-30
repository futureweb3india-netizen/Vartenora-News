import { auth as firebaseAuth, isFirebaseConfigured } from '../config/firebase';
import {
  clearPerformanceSessionToken,
  ensurePerformanceSessionToken,
} from './performance/pointsApiClient';
import type { UserRole } from '../types/user';

export interface NotificationActor {
  uid: string;
  role: UserRole;
}

export type NotificationModuleKey =
  | 'news'
  | 'marketplace'
  | 'vigyapan'
  | 'earnings'
  | 'ecosystem'
  | 'roles'
  | 'disputes';

export interface HubNotificationItem {
  id: string;
  recipientUid: string;
  module: NotificationModuleKey;
  titleHi: string;
  titleEn: string;
  bodyHi: string;
  bodyEn: string;
  actionView?: string;
  actionTab?: string;
  read: boolean;
  createdAt: string;
}

export interface HubNotificationPreferences {
  preferredLanguage: 'hi' | 'en';
  emailDigest: boolean;
  mutedModules: NotificationModuleKey[];
  updatedAt: string;
}

const getToken = async (actor: NotificationActor): Promise<string> => {
  if (isFirebaseConfigured && firebaseAuth.currentUser && firebaseAuth.currentUser.uid === actor.uid) {
    try {
      return await firebaseAuth.currentUser.getIdToken();
    } catch {
      // Fallback to preview HMAC session token in local dev preview
    }
  }
  return ensurePerformanceSessionToken(actor.uid, actor.role);
};

const notifListCache = new Map<string, { data: unknown; expiresAt: number }>();
const notifListInflight = new Map<string, Promise<unknown>>();
const NOTIF_CACHE_TTL_MS = 30_000;

const clearNotifCache = (uid?: string) => {
  if (!uid) {
    notifListCache.clear();
    notifListInflight.clear();
    return;
  }
  for (const key of [...notifListCache.keys()]) {
    if (key.startsWith(`${uid}:`)) notifListCache.delete(key);
  }
  for (const key of [...notifListInflight.keys()]) {
    if (key.startsWith(`${uid}:`)) notifListInflight.delete(key);
  }
};

async function hubFetch<T>(
  path: string,
  options: RequestInit = {},
  actor: NotificationActor,
  isRetry = false
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const cacheKey = `${actor.uid}:${actor.role}:${path}`;

  if (method === 'GET' && !isRetry) {
    const cached = notifListCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const existing = notifListInflight.get(cacheKey);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const run = (async (): Promise<T> => {
    const token = await getToken(actor);
    const res = await fetch(`/api/notifications${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...((options.headers as Record<string, string>) || {}),
      },
    });
    if (res.status === 401 && !isRetry) {
      clearPerformanceSessionToken();
      return hubFetch<T>(path, options, actor, true);
    }
    if (res.status === 429) {
      throw new Error('बहुत अधिक अनुरोध भेजे गए (Rate limit)। कृपया थोड़ी देर बाद प्रयास करें।');
    }
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.message || payload.error || `Request failed (${res.status})`);
    }
    if (method === 'GET') {
      notifListCache.set(cacheKey, { data: payload, expiresAt: Date.now() + NOTIF_CACHE_TTL_MS });
    } else {
      clearNotifCache(actor.uid);
    }
    return payload as T;
  })();

  if (method === 'GET' && !isRetry) {
    notifListInflight.set(cacheKey, run);
  }
  try {
    return await run;
  } finally {
    if (method === 'GET') {
      notifListInflight.delete(cacheKey);
    }
  }
}

export const notificationHubApi = {
  list: (actor: NotificationActor, module: string = 'all', unreadOnly = false) =>
    hubFetch<{ items: HubNotificationItem[]; unreadCount: number; preferences: HubNotificationPreferences }>(
      `?module=${encodeURIComponent(module)}&unreadOnly=${unreadOnly ? 'true' : 'false'}`,
      {},
      actor
    ),
  markRead: (actor: NotificationActor, id: string) =>
    hubFetch<{ item: HubNotificationItem }>(`/${encodeURIComponent(id)}/read`, { method: 'POST' }, actor),
  markAllRead: (actor: NotificationActor) =>
    hubFetch<{ updatedCount: number }>('/read-all', { method: 'POST' }, actor),
  savePreferences: (
    actor: NotificationActor,
    patch: Partial<Pick<HubNotificationPreferences, 'preferredLanguage' | 'emailDigest' | 'mutedModules'>>
  ) =>
    hubFetch<{ preferences: HubNotificationPreferences }>(
      '/preferences',
      { method: 'PUT', body: JSON.stringify(patch) },
      actor
    ),
};
