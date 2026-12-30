import { auth as firebaseAuth, isFirebaseConfigured } from '../config/firebase';
import {
  clearPerformanceSessionToken,
  ensurePerformanceSessionToken,
} from './performance/pointsApiClient';
import type { UserRole } from '../types/user';

export interface NewsroomClientActor {
  uid: string;
  role: UserRole;
  displayName?: string;
}

export type NewsroomDeskId = 'national' | 'regional' | 'business' | 'sports' | 'fact_check';
export type EditorialStage =
  | 'submission'
  | 'ai_assist'
  | 'editor_review'
  | 'fact_check'
  | 'revision'
  | 'approved'
  | 'published';

export type NewsroomTask =
  | 'full_review'
  | 'headlines'
  | 'summary'
  | 'translate'
  | 'grammar'
  | 'script'
  | 'social_captions'
  | 'video_description'
  | 'source_verify'
  | 'fact_check'
  | 'categorize';

const getToken = async (actor: NewsroomClientActor): Promise<string> => {
  if (isFirebaseConfigured && firebaseAuth.currentUser && firebaseAuth.currentUser.uid === actor.uid) {
    try {
      return await firebaseAuth.currentUser.getIdToken();
    } catch {
      // Dev preview HMAC fallback
    }
  }
  return ensurePerformanceSessionToken(actor.uid, actor.role);
};

async function nrFetch<T>(
  path: string,
  options: RequestInit = {},
  actor: NewsroomClientActor,
  isRetry = false
): Promise<T> {
  const token = await getToken(actor);
  const res = await fetch(`/api/newsroom${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(actor.displayName ? { 'x-actor-name': actor.displayName.slice(0, 100) } : {}),
      ...((options.headers as Record<string, string>) || {}),
    },
  });
  if (res.status === 401 && !isRetry) {
    clearPerformanceSessionToken();
    return nrFetch<T>(path, options, actor, true);
  }
  if (res.status === 429) {
    throw new Error('बहुत अधिक अनुरोध भेजे गए (Rate limit)। कृपया कुछ सेकंड रुककर पुनः प्रयास करें।');
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Request failed (${res.status})`);
  }
  return payload as T;
}

export const newsroomApi = {
  getDesk: (actor: NewsroomClientActor) => nrFetch<any>('/desk', {}, actor),
  createStory: (actor: NewsroomClientActor, data: Record<string, unknown>) =>
    nrFetch<any>('/stories', { method: 'POST', body: JSON.stringify(data) }, actor),
  transitionStory: (actor: NewsroomClientActor, storyId: string, data: Record<string, unknown>) =>
    nrFetch<any>(`/stories/${encodeURIComponent(storyId)}/transition`, { method: 'POST', body: JSON.stringify(data) }, actor),
  addCorrection: (actor: NewsroomClientActor, storyId: string, correctionText: string, reason: string) =>
    nrFetch<any>(
      `/stories/${encodeURIComponent(storyId)}/correction`,
      { method: 'POST', body: JSON.stringify({ correctionText, reason }) },
      actor
    ),
  runAssist: (actor: NewsroomClientActor, data: {
    task: NewsroomTask;
    title: string;
    body: string;
    targetLanguage?: string;
    sources?: string[];
    excludeStoryId?: string;
    extraArchiveItems?: Array<{ id?: string; title: string; category?: string }>;
  }) => nrFetch<any>('/assist', { method: 'POST', body: JSON.stringify(data) }, actor),
  transcribeMedia: (actor: NewsroomClientActor, data: {
    base64Data: string;
    mimeType: string;
    mode: 'audio' | 'video' | 'interview';
    languageHint?: string;
  }) => nrFetch<any>('/transcribe', { method: 'POST', body: JSON.stringify(data) }, actor),
  checkDuplicates: (actor: NewsroomClientActor, data: {
    title: string;
    body: string;
    excludeStoryId?: string;
    extraArchiveItems?: Array<{ id?: string; title: string; category?: string }>;
  }) => nrFetch<any>('/duplicates', { method: 'POST', body: JSON.stringify(data) }, actor),
  searchArchive: (actor: NewsroomClientActor, params: {
    q?: string;
    deskId?: string;
    stage?: string;
    language?: string;
    sponsoredOnly?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.deskId) qs.set('deskId', params.deskId);
    if (params.stage) qs.set('stage', params.stage);
    if (params.language) qs.set('language', params.language);
    if (params.sponsoredOnly) qs.set('sponsoredOnly', 'true');
    return nrFetch<any>(`/archive?${qs.toString()}`, {}, actor);
  },
};
