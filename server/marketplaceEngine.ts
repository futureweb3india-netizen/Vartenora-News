/**
 * Authoritative Freelance Work Marketplace Engine
 *
 * Enforces strictly on the server:
 *  - Full lifecycle: DRAFT -> PUBLISHED -> APPLICATIONS_OPEN -> ASSIGNED -> IN_PROGRESS
 *    -> SUBMITTED -> REVISION_REQUESTED / ACCEPTED -> COMPLETED -> PAYMENT_PROCESSING
 *    -> PAID / DISPUTED
 *  - One application per user per job (deterministic ID `${workId}_${applicantUid}`)
 *  - Private client/applicant data isolation (public listings strip emails/phones & applicants)
 *  - Users cannot accept or review their own submitted work
 *  - Agreed payment amount is LOCKED once ASSIGNED (requires mutual documented agreement)
 *  - File MIME & size validation on deliverables (max 15 MB, strict allowlist)
 *  - NO real payment transfers — simulated status transitions only
 */

import crypto from 'node:crypto';
import {
  ALLOWED_DELIVERABLE_MIME_TYPES,
  DeliverableFileMeta,
  MAX_DELIVERABLE_FILE_BYTES,
  PublicWorkSummary,
  WORK_CATEGORY_MAP,
  WorkApplication,
  WorkCategoryId,
  WorkDeliverable,
  WorkDispute,
  WorkFeedback,
  WorkLifecycleStatus,
  WorkMode,
  WorkPost,
} from '../src/types/marketplace';

export interface MarketplaceActor {
  uid: string;
  role: 'super_admin' | 'admin' | 'editor' | 'correspondent' | 'reporter' | 'user';
  displayName?: string;
}

export interface MarketplaceStoreState {
  works: Record<string, WorkPost>;
  applications: Record<string, WorkApplication>; // key: `${workId}_${applicantUid}`
  deliverables: Record<string, WorkDeliverable>;
  disputes: Record<string, WorkDispute>;
  feedbacks: Record<string, WorkFeedback>; // key: `${workId}_${reviewerUid}`
}

const isAdmin = (actor: MarketplaceActor) => actor.role === 'admin' || actor.role === 'super_admin';
const nowIso = () => new Date().toISOString();
const shortId = (prefix: string) => `${prefix}_${crypto.randomBytes(5).toString('hex')}`;
const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const safeHttpUrl = (raw: unknown): string | undefined => {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  const trimmed = raw.trim();
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
      throw new Error('INVALID_URL: Only http and https links are allowed.');
    }
    return trimmed.slice(0, 500);
  } catch {
    throw new Error('INVALID_URL: Invalid URL format.');
  }
};

const toPublicSummary = (w: WorkPost): PublicWorkSummary => {
  const { history, agreedAmountHistory: _ah, ...rest } = w;
  return { ...rest, historyCount: history.length };
};

const pushHistory = (
  w: WorkPost,
  actor: MarketplaceActor,
  action: string,
  toStatus?: WorkLifecycleStatus,
  note?: string
) => {
  const fromStatus = w.status;
  if (toStatus) w.status = toStatus;
  w.updatedAt = nowIso();
  w.history.push({
    id: shortId('hist'),
    at: w.updatedAt,
    actorUid: actor.uid,
    actorLabel: actor.displayName || actor.uid,
    action,
    fromStatus: toStatus ? fromStatus : undefined,
    toStatus,
    note: note ? note.slice(0, 500) : undefined,
  });
};

export function createSeededMarketplaceStore(): MarketplaceStoreState {
  const base = '2026-12-20T09:00:00.000Z';
  const worksList: WorkPost[] = [
    {
      id: 'work_seed_01',
      clientUid: 'demo_client_mp',
      clientDisplayName: 'Vartenora Editorial Desk (Test)',
      title: 'Bhopal Civic Infrastructure Ground Report & Photo Package',
      description: 'Need verified on-ground reporting covering municipal drainage upgrades in two Bhopal wards with 8 high-resolution original photographs and factual quotes.',
      category: 'news_reporting',
      workMode: 'field',
      stateId: 'madhya-pradesh',
      districtName: 'Bhopal',
      skillsRequired: ['Hindi reporting', 'Field photography', 'Fact verification'],
      budgetMinPaise: 250000,
      budgetMaxPaise: 400000,
      agreedAmountPaise: null,
      agreedAmountHistory: [],
      deadlineDate: '2027-01-12',
      status: 'APPLICATIONS_OPEN',
      assignedFreelancerUid: null,
      assignedFreelancerName: null,
      assignedApplicationId: null,
      applicationsCount: 0,
      deliverablesCount: 0,
      history: [{ id: 'h1', at: base, actorUid: 'demo_client_mp', actorLabel: 'Vartenora Editorial Desk (Test)', action: 'Work post opened for applications', toStatus: 'APPLICATIONS_OPEN' }],
      isTestData: true,
      createdAt: base,
      updatedAt: base,
    },
    {
      id: 'work_seed_02',
      clientUid: 'demo_client_biz',
      clientDisplayName: 'Malwa Agro Mart (Test)',
      title: 'Product Photography for 25 Organic Spice & Grain Packs',
      description: 'Clean studio-style natural light photos of packaged spices and grains for local e-commerce catalog and WhatsApp business profile.',
      category: 'product_photography',
      workMode: 'onsite',
      stateId: 'madhya-pradesh',
      districtName: 'Indore',
      skillsRequired: ['Product photography', 'Color correction', 'White background'],
      budgetMinPaise: 350000,
      budgetMaxPaise: 550000,
      agreedAmountPaise: null,
      agreedAmountHistory: [],
      deadlineDate: '2027-01-18',
      status: 'APPLICATIONS_OPEN',
      assignedFreelancerUid: null,
      assignedFreelancerName: null,
      assignedApplicationId: null,
      applicationsCount: 0,
      deliverablesCount: 0,
      history: [{ id: 'h2', at: base, actorUid: 'demo_client_biz', actorLabel: 'Malwa Agro Mart (Test)', action: 'Work post opened for applications', toStatus: 'APPLICATIONS_OPEN' }],
      isTestData: true,
      createdAt: base,
      updatedAt: base,
    },
    {
      id: 'work_seed_03',
      clientUid: 'demo_client_media',
      clientDisplayName: 'Vartenora Video Studio (Test)',
      title: 'Short Documentary Video Editing (Hindi Subtitles)',
      description: 'Edit a 6-minute rural entrepreneurship feature from provided 4K clips with clean pacing, lower thirds, and accurate Hindi subtitles.',
      category: 'video_editing',
      workMode: 'remote',
      stateId: 'uttar-pradesh',
      districtName: 'Lucknow',
      skillsRequired: ['Premiere Pro / DaVinci', 'Hindi subtitles', 'Audio cleanup'],
      budgetMinPaise: 400000,
      budgetMaxPaise: 650000,
      agreedAmountPaise: null,
      agreedAmountHistory: [],
      deadlineDate: '2027-01-20',
      status: 'APPLICATIONS_OPEN',
      assignedFreelancerUid: null,
      assignedFreelancerName: null,
      assignedApplicationId: null,
      applicationsCount: 0,
      deliverablesCount: 0,
      history: [{ id: 'h3', at: base, actorUid: 'demo_client_media', actorLabel: 'Vartenora Video Studio (Test)', action: 'Work post opened for applications', toStatus: 'APPLICATIONS_OPEN' }],
      isTestData: true,
      createdAt: base,
      updatedAt: base,
    },
    {
      id: 'work_seed_04',
      clientUid: 'demo_client_edu',
      clientDisplayName: 'Jaipur Skill Foundation (Test)',
      title: 'English to Hindi Course Material Translation (4,000 Words)',
      description: 'Translate beginner digital marketing training guides into clear, natural Hindi suitable for first-time district entrepreneurs.',
      category: 'translation',
      workMode: 'remote',
      stateId: 'rajasthan',
      districtName: 'Jaipur',
      skillsRequired: ['English-Hindi translation', 'Proofreading', 'Digital literacy'],
      budgetMinPaise: 200000,
      budgetMaxPaise: 320000,
      agreedAmountPaise: null,
      agreedAmountHistory: [],
      deadlineDate: '2027-01-15',
      status: 'APPLICATIONS_OPEN',
      assignedFreelancerUid: null,
      assignedFreelancerName: null,
      assignedApplicationId: null,
      applicationsCount: 0,
      deliverablesCount: 0,
      history: [{ id: 'h4', at: base, actorUid: 'demo_client_edu', actorLabel: 'Jaipur Skill Foundation (Test)', action: 'Work post opened for applications', toStatus: 'APPLICATIONS_OPEN' }],
      isTestData: true,
      createdAt: base,
      updatedAt: base,
    },
    {
      id: 'work_seed_05',
      clientUid: 'demo_client_agri',
      clientDisplayName: 'Kisan Sahyog FPO (Test)',
      title: 'Soil Health Advisory Campaign Graphics & Social Reels',
      description: 'Design 10 bilingual informational posters and 3 short vertical reels promoting organic composting and timely crop advisory.',
      category: 'agriculture_services',
      workMode: 'hybrid',
      stateId: 'maharashtra',
      districtName: 'Pune',
      skillsRequired: ['Graphic design', 'Agriculture knowledge', 'Marathi/Hindi copy'],
      budgetMinPaise: 300000,
      budgetMaxPaise: 480000,
      agreedAmountPaise: null,
      agreedAmountHistory: [],
      deadlineDate: '2027-01-25',
      status: 'APPLICATIONS_OPEN',
      assignedFreelancerUid: null,
      assignedFreelancerName: null,
      assignedApplicationId: null,
      applicationsCount: 0,
      deliverablesCount: 0,
      history: [{ id: 'h5', at: base, actorUid: 'demo_client_agri', actorLabel: 'Kisan Sahyog FPO (Test)', action: 'Work post opened for applications', toStatus: 'APPLICATIONS_OPEN' }],
      isTestData: true,
      createdAt: base,
      updatedAt: base,
    },
    {
      id: 'work_seed_06',
      clientUid: 'demo_client_biz',
      clientDisplayName: 'Patna Heritage Expo (Test)',
      title: 'Two-Day Local Trade Expo Event Coverage & Highlight Clip',
      description: 'Cover vendor stalls, panel sessions, and attendee interviews across 2 days; deliver 40 edited photos and a 2-minute highlight video.',
      category: 'event_coverage',
      workMode: 'onsite',
      stateId: 'bihar',
      districtName: 'Patna',
      skillsRequired: ['Event videography', 'Photography', 'Quick turnaround'],
      budgetMinPaise: 600000,
      budgetMaxPaise: 900000,
      agreedAmountPaise: null,
      agreedAmountHistory: [],
      deadlineDate: '2027-02-02',
      status: 'APPLICATIONS_OPEN',
      assignedFreelancerUid: null,
      assignedFreelancerName: null,
      assignedApplicationId: null,
      applicationsCount: 0,
      deliverablesCount: 0,
      history: [{ id: 'h6', at: base, actorUid: 'demo_client_biz', actorLabel: 'Patna Heritage Expo (Test)', action: 'Work post opened for applications', toStatus: 'APPLICATIONS_OPEN' }],
      isTestData: true,
      createdAt: base,
      updatedAt: base,
    },
  ];

  const works: Record<string, WorkPost> = {};
  for (const w of worksList) works[w.id] = w;
  return { works, applications: {}, deliverables: {}, disputes: {}, feedbacks: {} };
}

export function createWorkPost(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  input: {
    title: string;
    description: string;
    category: WorkCategoryId;
    workMode: WorkMode;
    stateId: string;
    districtName: string;
    skillsRequired?: string[];
    budgetMinPaise: number;
    budgetMaxPaise: number;
    deadlineDate: string;
    initialStatus?: 'DRAFT' | 'PUBLISHED' | 'APPLICATIONS_OPEN';
  }
): WorkPost {
  const title = cleanText(input.title, 200);
  const description = cleanText(input.description, 4000);
  if (title.length < 5) throw new Error('INVALID_TITLE: Title must be at least 5 characters.');
  if (description.length < 20) throw new Error('INVALID_DESCRIPTION: Description must be at least 20 characters.');
  if (!WORK_CATEGORY_MAP[input.category]) throw new Error('INVALID_CATEGORY: Unsupported work category.');
  if (!['remote', 'onsite', 'hybrid', 'field'].includes(input.workMode)) {
    throw new Error('INVALID_WORK_MODE: Invalid work mode.');
  }

  const minP = Math.round(Number(input.budgetMinPaise));
  const maxP = Math.round(Number(input.budgetMaxPaise));
  if (!Number.isFinite(minP) || !Number.isFinite(maxP) || minP < 10000 || maxP < minP) {
    throw new Error('INVALID_BUDGET: Minimum budget must be at least ₹100 and max >= min.');
  }

  const initialStatus = input.initialStatus || 'DRAFT';
  if (!['DRAFT', 'PUBLISHED', 'APPLICATIONS_OPEN'].includes(initialStatus)) {
    throw new Error('INVALID_INITIAL_STATUS: Allowed values are DRAFT, PUBLISHED, or APPLICATIONS_OPEN.');
  }

  const ts = nowIso();
  const id = shortId('work');
  const skills = Array.isArray(input.skillsRequired)
    ? input.skillsRequired.map((s) => cleanText(s, 40)).filter(Boolean).slice(0, 12)
    : [];

  const post: WorkPost = {
    id,
    clientUid: actor.uid,
    clientDisplayName: cleanText(actor.displayName || 'Verified Client', 120) || 'Verified Client',
    title,
    description,
    category: input.category,
    workMode: input.workMode,
    stateId: cleanText(input.stateId, 80) || 'all_india',
    districtName: cleanText(input.districtName, 100) || 'Remote / Pan-India',
    skillsRequired: skills,
    budgetMinPaise: minP,
    budgetMaxPaise: maxP,
    agreedAmountPaise: null,
    agreedAmountHistory: [],
    deadlineDate: cleanText(input.deadlineDate, 32) || '2027-02-01',
    status: initialStatus,
    assignedFreelancerUid: null,
    assignedFreelancerName: null,
    assignedApplicationId: null,
    applicationsCount: 0,
    deliverablesCount: 0,
    history: [
      {
        id: shortId('hist'),
        at: ts,
        actorUid: actor.uid,
        actorLabel: actor.displayName || actor.uid,
        action: `Work post created (${initialStatus})`,
        toStatus: initialStatus,
      },
    ],
    createdAt: ts,
    updatedAt: ts,
  };

  store.works[id] = post;
  return post;
}

export function transitionWorkPostPublishStatus(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  nextStatus: 'PUBLISHED' | 'APPLICATIONS_OPEN'
): WorkPost {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (work.clientUid !== actor.uid && !isAdmin(actor)) {
    throw new Error('FORBIDDEN: Only the post owner or administrator may publish this work.');
  }
  if (nextStatus === 'PUBLISHED' && work.status !== 'DRAFT') {
    throw new Error('INVALID_TRANSITION: Only DRAFT work can transition to PUBLISHED.');
  }
  if (nextStatus === 'APPLICATIONS_OPEN' && !['DRAFT', 'PUBLISHED'].includes(work.status)) {
    throw new Error('INVALID_TRANSITION: Only DRAFT or PUBLISHED work can open applications.');
  }
  pushHistory(work, actor, `Status updated to ${nextStatus}`, nextStatus);
  return work;
}

export function listPublicWorks(
  store: MarketplaceStoreState,
  params: {
    search?: string;
    category?: string;
    stateId?: string;
    workMode?: string;
    minBudgetPaise?: number;
    maxBudgetPaise?: number;
    page?: number;
    limit?: number;
    includeStatus?: string;
  }
): { items: PublicWorkSummary[]; total: number; page: number; limit: number; totalPages: number } {
  const q = (params.search || '').trim().toLowerCase();
  const page = Math.max(1, Math.round(Number(params.page) || 1));
  const limit = Math.max(1, Math.min(24, Math.round(Number(params.limit) || 6)));

  const allowedPublic = new Set<WorkLifecycleStatus>(['PUBLISHED', 'APPLICATIONS_OPEN', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'PAID']);

  const filtered = Object.values(store.works)
    .filter((w) => {
      if (params.includeStatus && params.includeStatus !== 'all') {
        if (w.status !== params.includeStatus) return false;
      } else if (!allowedPublic.has(w.status)) {
        return false;
      }
      if (params.category && params.category !== 'all' && w.category !== params.category) return false;
      if (params.stateId && params.stateId !== 'all') {
        const norm = (s: string) => s.toLowerCase().replace(/[-_]/g, '');
        if (norm(w.stateId) !== norm(params.stateId)) return false;
      }
      if (params.workMode && params.workMode !== 'all' && w.workMode !== params.workMode) return false;
      if (params.minBudgetPaise && w.budgetMaxPaise < params.minBudgetPaise) return false;
      if (params.maxBudgetPaise && w.budgetMinPaise > params.maxBudgetPaise) return false;
      if (q) {
        const hay = `${w.title} ${w.description} ${w.districtName} ${w.skillsRequired.join(' ')} ${WORK_CATEGORY_MAP[w.category]?.labelEn || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  return {
    items: filtered.slice(start, start + limit).map(toPublicSummary),
    total,
    page: Math.min(page, totalPages),
    limit,
    totalPages,
  };
}

export function applyForWork(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  input: { coverLetter: string; quotedAmountPaise: number; estimatedDays: number; portfolioUrl?: string }
): WorkApplication {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (work.status !== 'APPLICATIONS_OPEN') {
    throw new Error('APPLICATIONS_CLOSED: This work post is not currently accepting applications.');
  }
  if (work.clientUid === actor.uid) {
    throw new Error('FORBIDDEN: Clients cannot apply to their own work post.');
  }

  // Duplicate application prevention (1 application per user per job)
  const appId = `${workId}_${actor.uid}`;
  if (store.applications[appId] && store.applications[appId].status !== 'withdrawn') {
    throw new Error('DUPLICATE_APPLICATION: You have already applied to this work post.');
  }

  const coverLetter = cleanText(input.coverLetter, 2500);
  if (coverLetter.length < 15) {
    throw new Error('INVALID_COVER_LETTER: Please write at least 15 characters describing your approach.');
  }
  const quotedAmountPaise = Math.round(Number(input.quotedAmountPaise));
  const estimatedDays = Math.round(Number(input.estimatedDays));
  if (!Number.isFinite(quotedAmountPaise) || quotedAmountPaise < 10000) {
    throw new Error('INVALID_QUOTE: Quote must be at least ₹100.');
  }
  if (!Number.isFinite(estimatedDays) || estimatedDays < 1 || estimatedDays > 365) {
    throw new Error('INVALID_DAYS: Estimated days must be between 1 and 365.');
  }

  const portfolioUrl = safeHttpUrl(input.portfolioUrl);
  const ts = nowIso();
  const isNew = !store.applications[appId];
  const app: WorkApplication = {
    id: appId,
    workId,
    clientUid: work.clientUid,
    applicantUid: actor.uid,
    applicantName: cleanText(actor.displayName || actor.uid, 120),
    coverLetter,
    quotedAmountPaise,
    estimatedDays,
    portfolioUrl,
    status: 'submitted',
    createdAt: ts,
    updatedAt: ts,
  };
  store.applications[appId] = app;
  if (isNew) {
    work.applicationsCount += 1;
    work.updatedAt = ts;
  }
  return app;
}

export function shortlistApplicant(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  applicationId: string,
  clientNote?: string
): WorkApplication {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (work.clientUid !== actor.uid && !isAdmin(actor)) {
    throw new Error('FORBIDDEN: Only the client or administrator can shortlist applicants.');
  }
  const app = store.applications[applicationId];
  if (!app || app.workId !== workId) throw new Error('NOT_FOUND: Application not found.');
  if (!['submitted', 'shortlisted'].includes(app.status)) {
    throw new Error('INVALID_TRANSITION: Only submitted applications can be shortlisted.');
  }
  app.status = 'shortlisted';
  if (clientNote !== undefined) app.clientNote = cleanText(clientNote, 500);
  app.updatedAt = nowIso();
  pushHistory(work, actor, `Shortlisted applicant ${app.applicantName}`);
  return app;
}

export function assignFreelancer(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  applicationId: string,
  agreedAmountPaiseOverride?: number
): WorkPost {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (work.clientUid !== actor.uid && !isAdmin(actor)) {
    throw new Error('FORBIDDEN: Only the client or administrator can assign a freelancer.');
  }
  if (work.status !== 'APPLICATIONS_OPEN') {
    throw new Error('INVALID_TRANSITION: Freelancer can only be assigned when work is APPLICATIONS_OPEN.');
  }
  const app = store.applications[applicationId];
  if (!app || app.workId !== workId) throw new Error('NOT_FOUND: Application not found.');
  if (!['submitted', 'shortlisted'].includes(app.status)) {
    throw new Error('INVALID_TRANSITION: Application is not eligible for assignment.');
  }

  const finalAgreedPaise =
    agreedAmountPaiseOverride !== undefined
      ? Math.round(Number(agreedAmountPaiseOverride))
      : app.quotedAmountPaise;
  if (!Number.isFinite(finalAgreedPaise) || finalAgreedPaise < 10000) {
    throw new Error('INVALID_AGREED_AMOUNT: Agreed amount must be at least ₹100.');
  }

  // Atomic batch equivalent: assign chosen applicant, reject other open apps, lock agreed payment!
  app.status = 'assigned';
  app.updatedAt = nowIso();
  for (const other of Object.values(store.applications)) {
    if (other.workId === workId && other.id !== app.id && ['submitted', 'shortlisted'].includes(other.status)) {
      other.status = 'rejected';
      other.updatedAt = nowIso();
    }
  }

  work.assignedFreelancerUid = app.applicantUid;
  work.assignedFreelancerName = app.applicantName;
  work.assignedApplicationId = app.id;
  work.agreedAmountPaise = finalAgreedPaise;
  pushHistory(
    work,
    actor,
    `Assigned to ${app.applicantName}; agreed payment locked at ₹${(finalAgreedPaise / 100).toFixed(0)}`,
    'ASSIGNED'
  );
  return work;
}

export function startAssignedWork(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string
): WorkPost {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (work.assignedFreelancerUid !== actor.uid && !isAdmin(actor)) {
    throw new Error('FORBIDDEN: Only the assigned freelancer can start this work.');
  }
  if (work.status !== 'ASSIGNED') {
    throw new Error('INVALID_TRANSITION: Work must be in ASSIGNED status to start.');
  }
  pushHistory(work, actor, 'Freelancer started work', 'IN_PROGRESS');
  return work;
}

export function validateDeliverableFiles(files: unknown): DeliverableFileMeta[] {
  if (!Array.isArray(files)) return [];
  if (files.length > 5) throw new Error('TOO_MANY_FILES: Maximum 5 deliverable files allowed per submission.');
  const validated: DeliverableFileMeta[] = [];
  for (const f of files) {
    if (!f || typeof f !== 'object') throw new Error('INVALID_FILE: Malformed file entry.');
    const rec = f as Record<string, unknown>;
    const name = cleanText(rec.name, 160);
    const mimeType = cleanText(rec.mimeType, 120).toLowerCase();
    const sizeBytes = Number(rec.sizeBytes);
    if (!name) throw new Error('INVALID_FILE_NAME: File name is required.');
    if (!ALLOWED_DELIVERABLE_MIME_TYPES.includes(mimeType)) {
      throw new Error(`INVALID_FILE_TYPE: File type '${mimeType}' is not allowed.`);
    }
    if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_DELIVERABLE_FILE_BYTES) {
      throw new Error('INVALID_FILE_SIZE: Each file must be between 1 byte and 15 MB.');
    }
    validated.push({
      name,
      mimeType,
      sizeBytes: Math.round(sizeBytes),
      storagePath: rec.storagePath ? cleanText(rec.storagePath, 300) : undefined,
    });
  }
  return validated;
}

export function submitDeliverable(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  input: { summary: string; externalUrl?: string; files?: unknown }
): { work: WorkPost; deliverable: WorkDeliverable } {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (work.assignedFreelancerUid !== actor.uid) {
    throw new Error('FORBIDDEN: Only the assigned freelancer may submit deliverables.');
  }
  if (!['ASSIGNED', 'IN_PROGRESS', 'REVISION_REQUESTED'].includes(work.status)) {
    throw new Error('INVALID_TRANSITION: Deliverables cannot be submitted in the current status.');
  }

  const summary = cleanText(input.summary, 2500);
  if (summary.length < 10) {
    throw new Error('INVALID_SUMMARY: Deliverable summary must be at least 10 characters.');
  }
  const externalUrl = safeHttpUrl(input.externalUrl);
  const files = validateDeliverableFiles(input.files || []);
  const ts = nowIso();
  const version = work.deliverablesCount + 1;
  const id = shortId('del');

  const deliverable: WorkDeliverable = {
    id,
    workId,
    version,
    submittedByUid: actor.uid,
    submittedByName: actor.displayName || actor.uid,
    summary,
    externalUrl,
    files: files.map((f) => ({
      ...f,
      storagePath: f.storagePath || `/private/contracts/${workId}/${id}_${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
    })),
    status: 'submitted',
    submittedAt: ts,
  };
  store.deliverables[id] = deliverable;
  work.deliverablesCount = version;
  pushHistory(work, actor, `Deliverable v${version} submitted`, 'SUBMITTED', summary);
  return { work, deliverable };
}

export function requestRevision(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  note: string
): WorkPost {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (work.assignedFreelancerUid === actor.uid) {
    throw new Error('FORBIDDEN: Freelancer cannot review their own deliverable.');
  }
  if (work.clientUid !== actor.uid && !isAdmin(actor)) {
    throw new Error('FORBIDDEN: Only the client or administrator can request revisions.');
  }
  if (work.status !== 'SUBMITTED') {
    throw new Error('INVALID_TRANSITION: Revisions can only be requested for SUBMITTED work.');
  }
  const cleanNote = cleanText(note, 1500);
  if (cleanNote.length < 5) throw new Error('INVALID_NOTE: Please explain what revision is required.');

  const latest = Object.values(store.deliverables)
    .filter((d) => d.workId === workId)
    .sort((a, b) => b.version - a.version)[0];
  if (latest) {
    latest.status = 'revision_requested';
    latest.reviewerNote = cleanNote;
    latest.reviewedByUid = actor.uid;
    latest.reviewedAt = nowIso();
  }
  pushHistory(work, actor, 'Revision requested', 'REVISION_REQUESTED', cleanNote);
  return work;
}

export function acceptOrRejectWork(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  decision: 'accept' | 'reject',
  note?: string
): WorkPost {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  // HARD INVARIANT: Never allow a user to accept or reject their own work!
  if (work.assignedFreelancerUid === actor.uid) {
    throw new Error('FORBIDDEN_SELF_ACCEPT: Users cannot accept or reject their own submitted work.');
  }
  if (work.clientUid !== actor.uid && !isAdmin(actor)) {
    throw new Error('FORBIDDEN: Only the client or administrator can accept or reject work.');
  }
  if (work.status !== 'SUBMITTED') {
    throw new Error('INVALID_TRANSITION: Only SUBMITTED work can be accepted or rejected.');
  }

  const latest = Object.values(store.deliverables)
    .filter((d) => d.workId === workId)
    .sort((a, b) => b.version - a.version)[0];

  if (decision === 'accept') {
    if (latest) {
      latest.status = 'accepted';
      latest.reviewerNote = cleanText(note, 1000);
      latest.reviewedByUid = actor.uid;
      latest.reviewedAt = nowIso();
    }
    pushHistory(work, actor, 'Deliverable accepted', 'ACCEPTED', note);
  } else {
    const cleanNote = cleanText(note, 1000);
    if (cleanNote.length < 5) throw new Error('INVALID_NOTE: Rejection requires a written reason.');
    if (latest) {
      latest.status = 'rejected';
      latest.reviewerNote = cleanNote;
      latest.reviewedByUid = actor.uid;
      latest.reviewedAt = nowIso();
    }
    pushHistory(work, actor, 'Deliverable rejected (revision required)', 'REVISION_REQUESTED', cleanNote);
  }
  return work;
}

/**
 * Transitions: ACCEPTED -> COMPLETED -> PAYMENT_PROCESSING -> PAID (simulated ledger ONLY!)
 * Zero real money is transferred in this phase.
 */
export function advanceCompletionAndSimulatedPayment(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  targetStatus: 'COMPLETED' | 'PAYMENT_PROCESSING' | 'PAID'
): WorkPost {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');

  if (targetStatus === 'COMPLETED') {
    if (work.clientUid !== actor.uid && !isAdmin(actor)) {
      throw new Error('FORBIDDEN: Only client or admin can mark work COMPLETED.');
    }
    if (work.status !== 'ACCEPTED') throw new Error('INVALID_TRANSITION: Work must be ACCEPTED before COMPLETED.');
    pushHistory(work, actor, 'Work marked completed', 'COMPLETED');
    return work;
  }

  if (targetStatus === 'PAYMENT_PROCESSING') {
    if (work.clientUid !== actor.uid && !isAdmin(actor)) {
      throw new Error('FORBIDDEN: Only client or admin can initiate payment processing.');
    }
    if (work.status !== 'COMPLETED') {
      throw new Error('INVALID_TRANSITION: Work must be COMPLETED before PAYMENT_PROCESSING.');
    }
    pushHistory(work, actor, 'Simulated payment processing initiated (no real transfer)', 'PAYMENT_PROCESSING');
    return work;
  }

  // PAID requires Admin confirmation (simulated ledger settlement)
  if (!isAdmin(actor)) {
    throw new Error('FORBIDDEN: Only administrators can mark simulated settlement PAID.');
  }
  if (work.status !== 'PAYMENT_PROCESSING') {
    throw new Error('INVALID_TRANSITION: Work must be in PAYMENT_PROCESSING before PAID.');
  }
  pushHistory(work, actor, 'Marked PAID (simulated ledger — no real transfer executed)', 'PAID');
  return work;
}

/** Documented mutual agreement required to change locked agreedAmountPaise */
export function requestAgreedAmountChange(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  proposedAmountPaise: number,
  reason: string
): WorkPost {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (work.agreedAmountPaise === null) {
    throw new Error('INVALID_STATE: No agreed payment amount is locked yet.');
  }
  if (work.clientUid !== actor.uid && work.assignedFreelancerUid !== actor.uid) {
    throw new Error('FORBIDDEN: Only contract parties can request a payment revision.');
  }
  if (['PAID', 'DISPUTED'].includes(work.status)) {
    throw new Error('PAYMENT_LOCKED: Payment amount cannot be changed in PAID or DISPUTED state.');
  }
  const proposed = Math.round(Number(proposedAmountPaise));
  if (!Number.isFinite(proposed) || proposed < 10000) {
    throw new Error('INVALID_AMOUNT: Proposed amount must be at least ₹100.');
  }
  const cleanReason = cleanText(reason, 1000);
  if (cleanReason.length < 10) {
    throw new Error('INVALID_REASON: Documented agreement reason must be at least 10 characters.');
  }

  work.agreedAmountHistory.push({
    id: shortId('rev'),
    requestedByUid: actor.uid,
    previousAmountPaise: work.agreedAmountPaise,
    proposedAmountPaise: proposed,
    reason: cleanReason,
    status: 'pending',
    createdAt: nowIso(),
  });
  pushHistory(work, actor, `Payment revision proposed: ₹${(proposed / 100).toFixed(0)} (awaiting mutual agreement)`);
  return work;
}

export function respondToAgreedAmountChange(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  revisionId: string,
  decision: 'accept' | 'reject'
): WorkPost {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  const rev = work.agreedAmountHistory.find((r) => r.id === revisionId);
  if (!rev || rev.status !== 'pending') throw new Error('NOT_FOUND: Pending payment revision not found.');
  if (rev.requestedByUid === actor.uid) {
    throw new Error('FORBIDDEN: The requester cannot unilaterally approve their own payment change.');
  }
  if (work.clientUid !== actor.uid && work.assignedFreelancerUid !== actor.uid) {
    throw new Error('FORBIDDEN: Only the counterparty can approve or reject the payment revision.');
  }

  rev.status = decision === 'accept' ? 'accepted' : 'rejected';
  rev.respondedByUid = actor.uid;
  rev.respondedAt = nowIso();
  if (decision === 'accept') {
    work.agreedAmountPaise = rev.proposedAmountPaise;
    pushHistory(work, actor, `Mutual agreement accepted: locked amount updated to ₹${(rev.proposedAmountPaise / 100).toFixed(0)}`);
  } else {
    pushHistory(work, actor, 'Proposed payment revision rejected; original agreed amount remains locked');
  }
  return work;
}

export function raiseDispute(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  reason: string,
  evidenceUrl?: string
): { work: WorkPost; dispute: WorkDispute } {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (work.clientUid !== actor.uid && work.assignedFreelancerUid !== actor.uid) {
    throw new Error('FORBIDDEN: Only the client or assigned freelancer can raise a dispute.');
  }
  if (!['ASSIGNED', 'IN_PROGRESS', 'SUBMITTED', 'REVISION_REQUESTED', 'ACCEPTED', 'COMPLETED', 'PAYMENT_PROCESSING'].includes(work.status)) {
    throw new Error('INVALID_STATE: Cannot open a dispute for this work status.');
  }
  const cleanReason = cleanText(reason, 2000);
  if (cleanReason.length < 15) throw new Error('INVALID_REASON: Please provide at least 15 characters describing the dispute.');

  const id = shortId('dsp');
  const dispute: WorkDispute = {
    id,
    workId,
    workTitle: work.title,
    raisedByUid: actor.uid,
    raisedByName: actor.displayName || actor.uid,
    respondentUid: actor.uid === work.clientUid ? work.assignedFreelancerUid || '' : work.clientUid,
    reason: cleanReason,
    evidenceUrl: safeHttpUrl(evidenceUrl),
    status: 'open',
    previousWorkStatus: work.status,
    createdAt: nowIso(),
  };
  store.disputes[id] = dispute;
  pushHistory(work, actor, 'Dispute opened', 'DISPUTED', cleanReason);
  return { work, dispute };
}

export function resolveDispute(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  disputeId: string,
  outcome: 'resolved_client' | 'resolved_freelancer' | 'resolved_split',
  resolutionNote: string
): { work: WorkPost; dispute: WorkDispute } {
  if (!isAdmin(actor)) {
    throw new Error('FORBIDDEN: Only administrators can resolve disputes.');
  }
  const dispute = store.disputes[disputeId];
  if (!dispute) throw new Error('NOT_FOUND: Dispute not found.');
  const work = store.works[dispute.workId];
  if (!work) throw new Error('NOT_FOUND: Associated work post not found.');
  const note = cleanText(resolutionNote, 1500);
  if (note.length < 10) throw new Error('INVALID_NOTE: Written resolution summary is required.');

  dispute.status = outcome;
  dispute.resolutionNote = note;
  dispute.resolvedByUid = actor.uid;
  dispute.resolvedAt = nowIso();

  const nextStatus: WorkLifecycleStatus =
    outcome === 'resolved_freelancer' ? 'PAYMENT_PROCESSING' : 'COMPLETED';
  pushHistory(work, actor, `Dispute resolved (${outcome})`, nextStatus, note);
  return { work, dispute };
}

export function submitWorkFeedback(
  store: MarketplaceStoreState,
  actor: MarketplaceActor,
  workId: string,
  rating: number,
  comment: string
): WorkFeedback {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');
  if (!['COMPLETED', 'PAYMENT_PROCESSING', 'PAID'].includes(work.status)) {
    throw new Error('INVALID_STATE: Feedback can only be submitted after work is COMPLETED.');
  }
  if (work.clientUid !== actor.uid && work.assignedFreelancerUid !== actor.uid) {
    throw new Error('FORBIDDEN: Only contract parties can leave feedback.');
  }
  const intRating = Math.round(Number(rating));
  if (!Number.isFinite(intRating) || intRating < 1 || intRating > 5) {
    throw new Error('INVALID_RATING: Rating must be an integer between 1 and 5.');
  }
  const cleanComment = cleanText(comment, 1500);
  if (cleanComment.length < 5) throw new Error('INVALID_COMMENT: Please include brief feedback text.');

  const id = `${workId}_${actor.uid}`;
  const revieweeUid = actor.uid === work.clientUid ? work.assignedFreelancerUid || '' : work.clientUid;
  const fb: WorkFeedback = {
    id,
    workId,
    reviewerUid: actor.uid,
    reviewerName: actor.displayName || actor.uid,
    revieweeUid,
    rating: intRating,
    comment: cleanComment,
    createdAt: nowIso(),
  };
  store.feedbacks[id] = fb;
  pushHistory(work, actor, `Feedback submitted (${intRating}/5)`);
  return fb;
}

/** Privacy-safe detail resolver */
export function getWorkDetailForActor(
  store: MarketplaceStoreState,
  workId: string,
  actor?: MarketplaceActor | null
) {
  const work = store.works[workId];
  if (!work) throw new Error('NOT_FOUND: Work post not found.');

  const isClient = Boolean(actor && actor.uid === work.clientUid);
  const isFreelancer = Boolean(actor && actor.uid === work.assignedFreelancerUid);
  const admin = Boolean(actor && isAdmin(actor));
  const isPartyOrAdmin = isClient || isFreelancer || admin;

  const applications = Object.values(store.applications)
    .filter((a) => a.workId === workId)
    .filter((a) => isClient || admin || (actor && a.applicantUid === actor.uid));

  const deliverables = isPartyOrAdmin
    ? Object.values(store.deliverables)
        .filter((d) => d.workId === workId)
        .sort((a, b) => b.version - a.version)
    : [];

  const disputes = isPartyOrAdmin
    ? Object.values(store.disputes).filter((d) => d.workId === workId)
    : [];

  const feedbacks = Object.values(store.feedbacks).filter((f) => f.workId === workId);

  return {
    work: isPartyOrAdmin ? work : toPublicSummary(work),
    applications,
    deliverables,
    disputes,
    feedbacks,
    permissions: { isClient, isFreelancer, isAdmin: admin },
  };
}
