import { auth as firebaseAuth, isFirebaseConfigured } from '../config/firebase';
import {
  clearPerformanceSessionToken,
  ensurePerformanceSessionToken,
} from './performance/pointsApiClient';
import type { UserRole } from '../types/user';

export interface EcosystemActor {
  uid: string;
  role: UserRole;
  displayName?: string;
}

const getToken = async (actor: EcosystemActor): Promise<string> => {
  if (isFirebaseConfigured && firebaseAuth.currentUser && firebaseAuth.currentUser.uid === actor.uid) {
    try {
      return await firebaseAuth.currentUser.getIdToken();
    } catch {
      // Fallback to preview HMAC session token in local/dev preview
    }
  }
  return ensurePerformanceSessionToken(actor.uid, actor.role);
};

async function ecoFetch<T>(
  path: string,
  options: RequestInit = {},
  actor?: EcosystemActor | null,
  isRetry = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (actor) {
    const token = await getToken(actor);
    headers.Authorization = `Bearer ${token}`;
    if (actor.displayName) {
      headers['x-actor-name'] = actor.displayName.slice(0, 120);
    }
  }

  const res = await fetch(`/api/ecosystem${path}`, { ...options, headers });

  if (res.status === 401 && actor && !isRetry) {
    clearPerformanceSessionToken();
    return ecoFetch<T>(path, options, actor, true);
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Request failed (${res.status})`);
  }
  return payload as T;
}

export const ecosystemApi = {
  // Unified search
  search: (params: { q?: string; type?: string; stateId?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.type) qs.set('type', params.type);
    if (params.stateId) qs.set('stateId', params.stateId);
    qs.set('page', String(params.page || 1));
    qs.set('limit', String(params.limit || 20));
    return ecoFetch<any>(`/search?${qs.toString()}`);
  },

  // Businesses
  listBusinesses: (params: { q?: string; stateId?: string; verifiedOnly?: boolean } = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.verifiedOnly) qs.set('verifiedOnly', 'true');
    return ecoFetch<any>(`/businesses?${qs.toString()}`);
  },
  createBusiness: (actor: EcosystemActor, data: Record<string, unknown>) =>
    ecoFetch<any>('/businesses', { method: 'POST', body: JSON.stringify(data) }, actor),
  addProduct: (actor: EcosystemActor, bizId: string, data: Record<string, unknown>) =>
    ecoFetch<any>(`/businesses/${encodeURIComponent(bizId)}/products`, { method: 'POST', body: JSON.stringify(data) }, actor),
  verifyBusiness: (actor: EcosystemActor, bizId: string, status: 'pending' | 'verified' | 'unverified') =>
    ecoFetch<any>(`/businesses/${encodeURIComponent(bizId)}/verification`, { method: 'POST', body: JSON.stringify({ status }) }, actor),
  sendInquiry: (actor: EcosystemActor, targetType: 'business' | 'farm_product', targetId: string, message: string) =>
    ecoFetch<any>('/inquiries', { method: 'POST', body: JSON.stringify({ targetType, targetId, message }) }, actor),
  reviewBusiness: (actor: EcosystemActor, bizId: string, rating: number, comment: string) =>
    ecoFetch<any>(`/businesses/${encodeURIComponent(bizId)}/reviews`, { method: 'POST', body: JSON.stringify({ rating, comment }) }, actor),

  // Farmers & Mandi
  listFarmerProducts: (params: { q?: string; stateId?: string; category?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.category) qs.set('category', params.category);
    return ecoFetch<any>(`/farmers/products?${qs.toString()}`);
  },
  createFarmerProduct: (actor: EcosystemActor, data: Record<string, unknown>) =>
    ecoFetch<any>('/farmers/products', { method: 'POST', body: JSON.stringify(data) }, actor),
  createAgriServiceRequest: (actor: EcosystemActor, data: Record<string, unknown>) =>
    ecoFetch<any>('/farmers/service-requests', { method: 'POST', body: JSON.stringify(data) }, actor),
  getMarketPrices: () => ecoFetch<any>('/farmers/market-prices'),

  // Skills & Certificates
  listCourses: (actor?: EcosystemActor | null) => ecoFetch<any>('/courses', {}, actor),
  enrollCourse: (actor: EcosystemActor, courseId: string) =>
    ecoFetch<any>(`/courses/${encodeURIComponent(courseId)}/enroll`, { method: 'POST' }, actor),
  completeModule: (actor: EcosystemActor, courseId: string, moduleId: string) =>
    ecoFetch<any>(`/courses/${encodeURIComponent(courseId)}/modules/${encodeURIComponent(moduleId)}/complete`, { method: 'POST' }, actor),
  verifyCertificate: (code: string) =>
    ecoFetch<any>(`/certificates/verify/${encodeURIComponent(code)}`),

  // Opportunity Intelligence
  getIntelligence: (stateId?: string) =>
    ecoFetch<any>(`/intelligence${stateId ? `?stateId=${encodeURIComponent(stateId)}` : ''}`),

  // Verified Reputation Passport
  getMyPassport: (actor: EcosystemActor) => ecoFetch<any>('/passport/me', {}, actor),
  saveMyPassport: (actor: EcosystemActor, data: Record<string, unknown>) =>
    ecoFetch<any>('/passport/me', { method: 'PUT', body: JSON.stringify(data) }, actor),
  getPublicPassport: (handle: string) => ecoFetch<any>(`/passport/${encodeURIComponent(handle)}`),

  // Disputes
  listDisputes: (actor: EcosystemActor) => ecoFetch<any>('/disputes', {}, actor),
  openDispute: (actor: EcosystemActor, data: Record<string, unknown>) =>
    ecoFetch<any>('/disputes', { method: 'POST', body: JSON.stringify(data) }, actor),
  decideDispute: (actor: EcosystemActor, ticketId: string, nextStatus: 'UNDER_REVIEW' | 'DECISION_ISSUED' | 'CLOSED', decisionNote: string) =>
    ecoFetch<any>(`/disputes/${encodeURIComponent(ticketId)}/decision`, { method: 'POST', body: JSON.stringify({ nextStatus, decisionNote }) }, actor),
  appealDispute: (actor: EcosystemActor, ticketId: string, appealNote: string) =>
    ecoFetch<any>(`/disputes/${encodeURIComponent(ticketId)}/appeal`, { method: 'POST', body: JSON.stringify({ appealNote }) }, actor),

  // Editorial Newsroom Assist
  newsroomAssist: (actor: EcosystemActor, title: string, body: string, existingTitles: string[] = []) =>
    ecoFetch<any>('/newsroom-assist', { method: 'POST', body: JSON.stringify({ title, body, existingTitles }) }, actor),
};
