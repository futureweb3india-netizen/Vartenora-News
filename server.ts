/**
 * Vartenora News — Authoritative Full-Stack Server
 *
 * Mounts Vite dev middleware in development and serves `dist/` in production.
 * Provides authoritative `/api/performance/*` endpoints so points are NEVER
 * calculated or awarded strictly by the frontend.
 */

import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { verifyFirebaseIdToken } from './server/firebaseAuthMiddleware';
import {
  approveRoleAssignment,
  buildCompactCustomClaims,
  createEmptyMultiRoleStore,
  getActiveRoleAssignments,
  getActiveRoles,
  getEffectivePermissions,
  listRoleAssignmentsForAdmin,
  MultiRoleStoreState,
  queryAuthAuditLogs,
  requestAdditionalRole,
  revokeRoleAssignment,
  setAccountStatus,
  syncOrRegisterUser,
  updateOwnProfile,
} from './server/authorizationEngine';
import {
  computeRegionalOpportunityGaps,
  computeUserRecommendations,
  loadOpportunityPrefs,
  recordOpportunityFeedback,
  saveOpportunityPrefs,
} from './server/opportunityGraphEngine';
import {
  computeGrowthReport,
  computeIntelligenceDashboard,
  computeIntelligenceScenarios,
  getCurrentPeriodId,
  growthReportToCsv,
  loadIntelligenceSnapshots,
  recomputeAndStoreSnapshot,
  saveIntelligenceSnapshots,
  type GeoLevel,
} from './server/opportunityIntelligenceEngine';
import {
  addPostPublicationCorrection,
  ALLOWED_EDITOR_APPROVAL_ROLES,
  createStorySubmission,
  detectDuplicatesAndSimilar,
  loadNewsroomStore,
  runAiNewsroomTask,
  saveNewsroomStore,
  searchEditorialArchive,
  SUPPORTED_INDIAN_LANGUAGES,
  transcribeNewsroomMedia,
  transitionStoryStage,
  type EditorialStage,
  type NewsroomTask,
} from './server/aiNewsroomEngine';
import {
  getNotificationPreferences,
  listNotificationsForUser,
  loadNotificationHubState,
  markAllNotificationsRead,
  markNotificationRead,
  pushUnifiedNotification,
  saveNotificationHubState,
  updateNotificationPreferences,
} from './server/notificationHubEngine';
import { MULTI_ROLE_DEFINITIONS, MultiRoleKey } from './src/types/multiRole';
import {
  addBusinessProduct,
  addBusinessReview,
  appealSupportDispute,
  completeCourseModule,
  computeOpportunityIntelligence,
  createAgriServiceRequest,
  createBusinessProfile,
  createFarmerProduct,
  createInquiry,
  decideSupportDispute,
  enrollInCourse,
  getPublicPassportByHandle,
  listBusinesses,
  listFarmerProducts,
  loadEcosystemState,
  openSupportDispute,
  runNewsroomAssist,
  saveEcosystemState,
  setBusinessVerification,
  unifiedEcosystemSearch,
  upsertPassport,
  verifySkillCertificate,
} from './server/ecosystemEngine';
import {
  applyAdminAdjustment,
  createDefaultAuthoritativeRules,
  createEmptyPointsStoreState,
  PointsEngineStoreState,
  processActivityEvent,
  processRefundOrCancellation,
  reviewDisputeAppeal,
  ScoringActor,
  submitDisputeAppeal,
  updatePointRule,
} from './src/services/performance/pointsEngine';
import {
  buildTrustDashboardView,
  createEmptyTrustStoreState,
  fileGrievanceComplaint,
  getPublicTrustBadge,
  MIN_VERIFIED_REPORTS_FOR_TRUST,
  recordVerifiedCorrection,
  resolveGrievanceCase,
  reviewTrustAppeal,
  startGrievanceInvestigation,
  submitEvidenceEvaluation,
  submitReporterGrievanceResponse,
  submitTrustAppeal,
  TRUST_ENGINE_WEIGHTS,
  TRUST_LEVEL_BANDS,
  TRUST_PILLAR_META,
  TrustScoreStoreState,
} from './src/services/performance/trustScoreEngine';
import {
  applyDocumentedPeriodCorrection,
  createEmptyLeaderboardStoreState,
  ensureMonthlyPeriod,
  finalizeMonthlyPeriod,
  LEADERBOARD_CATEGORIES,
  LeaderboardStoreState,
  queryLeaderboard,
  upsertParticipantProfile,
} from './src/services/performance/leaderboardEngine';
import type {
  LeaderboardCategoryId,
  LeaderboardGeoFilterLevel,
  LeaderboardRoleBucket,
  LeaderboardTimeframe,
} from './src/types/performance';
import {
  createEmptyRewardStoreState,
  createRewardProgramme,
  disqualifyWinnerAllocation,
  generateNomineesFromLeaderboard,
  generateRewardReport,
  getPublicRewardsShowcase,
  getUserRewardsDashboard,
  markRewardNotificationRead,
  recordRewardDisbursement,
  resolveDisqualificationAppeal,
  REWARD_CATEGORIES,
  REWARD_OPTIONS_META,
  RewardStoreState,
  reviewWinnerAllocation,
  setMonthlyRewardBudget,
  submitDisqualificationAppeal,
  updateRewardProgramme,
} from './src/services/performance/rewardsEngine';
import {
  CareerDepartment,
  CareerEmploymentType,
  CareerJobApplication,
  CareerJobOpening,
  CareersStoreState,
  CareerWorkMode,
  CAREER_DEPARTMENT_META,
  createEmptyCareersStore,
  DEFAULT_NOTIFICATION_EMAIL,
  JobApplicationStatus,
} from './src/services/careersEngine';
import {
  acceptOrRejectWork,
  advanceCompletionAndSimulatedPayment,
  applyForWork,
  assignFreelancer,
  createSeededMarketplaceStore,
  createWorkPost,
  getWorkDetailForActor,
  listPublicWorks,
  MarketplaceActor,
  MarketplaceStoreState,
  raiseDispute,
  requestAgreedAmountChange,
  requestRevision,
  resolveDispute,
  respondToAgreedAmountChange,
  shortlistApplicant,
  startAssignedWork,
  submitDeliverable,
  submitWorkFeedback,
  transitionWorkPostPublishStatus,
} from './server/marketplaceEngine';
import { WORK_CATEGORIES, WORK_STATUS_LABELS, WorkCategoryId, WorkMode } from './src/types/marketplace';
import {
  approveEarningsPayable,
  assertNoForbiddenPaymentCredentials,
  createEmptyEarningsStore,
  createEarningsRecord,
  EarningsActor,
  getEarningsRecordForActor,
  listEarningsForActor,
  markEarningsPaid,
  markEarningsProcessing,
  openEarningsDispute,
  recordEarningsAdjustment,
  recordEarningsRefund,
  resolveEarningsDispute,
} from './server/earningsLedgerEngine';
import { EarningsStoreState, NO_ESCROW_WALLET_NOTICE } from './src/types/earnings';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral HMAC key for dev preview bearer tokens (never hardcoded, never persisted)
const SERVER_SESSION_SECRET =
  process.env.PERFORMANCE_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Safe confined persistence file for authoritative server ledger when Firestore Admin is absent
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LEDGER_FILE = path.resolve(DATA_DIR, 'performance_ledger.json');

const loadLedgerState = (): PointsEngineStoreState => {
  try {
    if (LEDGER_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(LEDGER_FILE)) {
      const raw = fs.readFileSync(LEDGER_FILE, 'utf8');
      const parsed = JSON.parse(raw) as PointsEngineStoreState;
      if (parsed && typeof parsed === 'object' && parsed.rules && parsed.transactions) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load performance ledger file, initializing defaults.');
  }
  return createEmptyPointsStoreState(createDefaultAuthoritativeRules('system'));
};

const saveLedgerState = (state: PointsEngineStoreState): void => {
  try {
    if (!LEDGER_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${LEDGER_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, LEDGER_FILE);
  } catch (err) {
    console.warn('Could not persist performance ledger file:', err);
  }
};

const ledgerState: PointsEngineStoreState = loadLedgerState();

const TRUST_LEDGER_FILE = path.resolve(DATA_DIR, 'trust_ledger.json');

const loadTrustState = (): TrustScoreStoreState => {
  try {
    if (TRUST_LEDGER_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(TRUST_LEDGER_FILE)) {
      const raw = fs.readFileSync(TRUST_LEDGER_FILE, 'utf8');
      const parsed = JSON.parse(raw) as TrustScoreStoreState;
      if (parsed && typeof parsed === 'object' && parsed.records && parsed.history && parsed.grievances) {
        return parsed;
      }
    }
  } catch {
    console.warn('Could not load trust score ledger file, initializing defaults.');
  }
  return createEmptyTrustStoreState();
};

const saveTrustState = (state: TrustScoreStoreState): void => {
  try {
    if (!TRUST_LEDGER_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${TRUST_LEDGER_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, TRUST_LEDGER_FILE);
  } catch (err) {
    console.warn('Could not persist trust score ledger file:', err);
  }
};

const trustState: TrustScoreStoreState = loadTrustState();

const LEADERBOARD_LEDGER_FILE = path.resolve(DATA_DIR, 'leaderboard_ledger.json');

const loadLeaderboardState = (): LeaderboardStoreState => {
  try {
    if (LEADERBOARD_LEDGER_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(LEADERBOARD_LEDGER_FILE)) {
      const raw = fs.readFileSync(LEADERBOARD_LEDGER_FILE, 'utf8');
      const parsed = JSON.parse(raw) as LeaderboardStoreState;
      if (parsed && typeof parsed === 'object' && parsed.profiles && parsed.periods && parsed.snapshots) {
        ensureMonthlyPeriod(parsed);
        return parsed;
      }
    }
  } catch {
    console.warn('Could not load leaderboard ledger file, initializing defaults.');
  }
  const fresh = createEmptyLeaderboardStoreState();
  ensureMonthlyPeriod(fresh);
  return fresh;
};

const saveLeaderboardState = (state: LeaderboardStoreState): void => {
  try {
    if (!LEADERBOARD_LEDGER_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${LEADERBOARD_LEDGER_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, LEADERBOARD_LEDGER_FILE);
  } catch (err) {
    console.warn('Could not persist leaderboard ledger file:', err);
  }
};

const leaderboardState: LeaderboardStoreState = loadLeaderboardState();

const REWARDS_LEDGER_FILE = path.resolve(DATA_DIR, 'rewards_ledger.json');

const loadRewardsState = (): RewardStoreState => {
  try {
    if (REWARDS_LEDGER_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(REWARDS_LEDGER_FILE)) {
      const raw = fs.readFileSync(REWARDS_LEDGER_FILE, 'utf8');
      const parsed = JSON.parse(raw) as RewardStoreState;
      if (parsed && typeof parsed === 'object' && parsed.programmes && parsed.allocations && parsed.budgets) {
        return parsed;
      }
    }
  } catch {
    console.warn('Could not load rewards ledger file, initializing defaults.');
  }
  return createEmptyRewardStoreState();
};

const saveRewardsState = (state: RewardStoreState): void => {
  try {
    if (!REWARDS_LEDGER_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${REWARDS_LEDGER_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, REWARDS_LEDGER_FILE);
  } catch (err) {
    console.warn('Could not persist rewards ledger file:', err);
  }
};

const rewardsState: RewardStoreState = loadRewardsState();

const CAREERS_LEDGER_FILE = path.resolve(DATA_DIR, 'careers_ledger.json');
const DEFAULT_CAREER_EMAIL = (process.env.CAREERS_NOTIFY_EMAIL || DEFAULT_NOTIFICATION_EMAIL).trim();

const loadCareersState = (): CareersStoreState => {
  try {
    if (CAREERS_LEDGER_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(CAREERS_LEDGER_FILE)) {
      const raw = fs.readFileSync(CAREERS_LEDGER_FILE, 'utf8');
      const parsed = JSON.parse(raw) as CareersStoreState;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.jobs) && Array.isArray(parsed.applications)) {
        return {
          jobs: parsed.jobs,
          applications: parsed.applications,
          notificationEmail: parsed.notificationEmail || DEFAULT_CAREER_EMAIL,
        };
      }
    }
  } catch {
    console.warn('Could not load careers ledger file, initializing defaults.');
  }
  return createEmptyCareersStore(DEFAULT_CAREER_EMAIL);
};

const saveCareersState = (state: CareersStoreState): void => {
  try {
    if (!CAREERS_LEDGER_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${CAREERS_LEDGER_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, CAREERS_LEDGER_FILE);
  } catch (err) {
    console.warn('Could not persist careers ledger file:', err);
  }
};

const careersState: CareersStoreState = loadCareersState();

const AUTHZ_LEDGER_FILE = path.resolve(DATA_DIR, 'authz_ledger.json');

const loadAuthzState = (): MultiRoleStoreState => {
  try {
    if (AUTHZ_LEDGER_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(AUTHZ_LEDGER_FILE)) {
      const raw = fs.readFileSync(AUTHZ_LEDGER_FILE, 'utf8');
      const parsed = JSON.parse(raw) as MultiRoleStoreState;
      if (parsed && parsed.identities && parsed.profiles && parsed.roleAssignments && Array.isArray(parsed.auditLogs)) {
        return parsed;
      }
    }
  } catch {
    console.warn('Could not load authz ledger file, initializing defaults.');
  }
  return createEmptyMultiRoleStore();
};

const saveAuthzState = (state: MultiRoleStoreState): void => {
  try {
    if (!AUTHZ_LEDGER_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${AUTHZ_LEDGER_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, AUTHZ_LEDGER_FILE);
  } catch (err) {
    console.warn('Could not persist authz ledger file:', err);
  }
};

const authzState: MultiRoleStoreState = loadAuthzState();

const MARKETPLACE_LEDGER_FILE = path.resolve(DATA_DIR, 'marketplace_ledger.json');

const loadMarketplaceState = (): MarketplaceStoreState => {
  try {
    if (MARKETPLACE_LEDGER_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(MARKETPLACE_LEDGER_FILE)) {
      const raw = fs.readFileSync(MARKETPLACE_LEDGER_FILE, 'utf8');
      const parsed = JSON.parse(raw) as MarketplaceStoreState;
      if (parsed && typeof parsed === 'object' && parsed.works && parsed.applications && parsed.deliverables && parsed.disputes && parsed.feedbacks) {
        return parsed;
      }
    }
  } catch {
    console.warn('Could not load marketplace ledger file, initializing seeded test data.');
  }
  return createSeededMarketplaceStore();
};

const saveMarketplaceState = (state: MarketplaceStoreState): void => {
  try {
    if (!MARKETPLACE_LEDGER_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${MARKETPLACE_LEDGER_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, MARKETPLACE_LEDGER_FILE);
  } catch (err) {
    console.warn('Could not persist marketplace ledger file:', err);
  }
};

const marketplaceState: MarketplaceStoreState = loadMarketplaceState();

const EARNINGS_LEDGER_FILE = path.resolve(DATA_DIR, 'earnings_ledger.json');

const loadEarningsState = (): EarningsStoreState => {
  try {
    if (EARNINGS_LEDGER_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(EARNINGS_LEDGER_FILE)) {
      const raw = fs.readFileSync(EARNINGS_LEDGER_FILE, 'utf8');
      const parsed = JSON.parse(raw) as EarningsStoreState;
      if (
        parsed &&
        typeof parsed === 'object' &&
        parsed.records &&
        Array.isArray(parsed.transactions) &&
        parsed.disputes &&
        Array.isArray(parsed.auditLogs) &&
        parsed.idempotencyLocks &&
        parsed.txReferenceLocks
      ) {
        return parsed;
      }
    }
  } catch {
    console.warn('Could not load earnings ledger file, initializing empty append-only ledger.');
  }
  return createEmptyEarningsStore();
};

const saveEarningsState = (state: EarningsStoreState): void => {
  try {
    if (!EARNINGS_LEDGER_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${EARNINGS_LEDGER_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, EARNINGS_LEDGER_FILE);
  } catch (err) {
    console.warn('Could not persist earnings ledger file:', err);
  }
};

const earningsState: EarningsStoreState = loadEarningsState();

const mapEarningsErrorStatus = (msg: string): number => {
  if (msg.startsWith('FORBIDDEN_CREDENTIAL_FIELD')) return 400;
  if (msg.startsWith('FORBIDDEN')) return 403;
  if (msg.startsWith('NOT_FOUND')) return 404;
  if (msg.startsWith('DUPLICATE') || msg.startsWith('INVALID_STATE')) return 409;
  if (msg.startsWith('INVALID_')) return 400;
  return 500;
};

const mapMarketplaceErrorStatus = (msg: string): number => {
  if (msg.startsWith('FORBIDDEN')) return 403;
  if (msg.startsWith('NOT_FOUND')) return 404;
  if (
    msg.startsWith('DUPLICATE_APPLICATION') ||
    msg.startsWith('PAYMENT_LOCKED') ||
    msg.startsWith('APPLICATIONS_CLOSED') ||
    msg.startsWith('INVALID_TRANSITION') ||
    msg.startsWith('INVALID_STATE')
  ) {
    return 409;
  }
  if (msg.startsWith('INVALID_') || msg.startsWith('TOO_MANY_FILES')) return 400;
  return mapEngineErrorStatus(msg);
};

const isSafeExternalUrl = (value: string): boolean => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const sanitizeText = (value: unknown, maxLen: number): string => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
};

const sendCareerEmailIfConfigured = async (
  application: CareerJobApplication
): Promise<'smtp_sent' | 'logged_for_admin'> => {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress = process.env.CAREERS_FROM_EMAIL?.trim() || 'onboarding@resend.dev';
  if (!apiKey || !application.notificationTargetEmail) {
    return 'logged_for_admin';
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [application.notificationTargetEmail],
        subject: `New Career Application [${application.referenceNo}]: ${application.jobTitleEn} - ${application.applicantName}`,
        text: [
          `Reference: ${application.referenceNo}`,
          `Post: ${application.jobTitleHi} (${application.jobTitleEn}) [${application.jobCode}]`,
          `Applicant: ${application.applicantName}`,
          `Email: ${application.applicantEmail}`,
          `Phone: ${application.applicantPhone}`,
          `Location: ${[application.blockOrCity, application.district, application.state].filter(Boolean).join(', ')}`,
          `Experience: ${application.experienceYears || 'N/A'}`,
          `Current Role: ${application.currentRole || 'N/A'}`,
          `Expected Compensation: ${application.expectedCompensation || 'N/A'}`,
          `Languages: ${application.languages || 'N/A'}`,
          `Availability: ${application.availability || 'N/A'}`,
          `Portfolio/Resume: ${application.portfolioOrResumeUrl || 'N/A'}`,
          ``,
          `Cover Note:`,
          application.coverNote || '-',
        ].join('\n'),
      }),
    });
    return res.ok ? 'smtp_sent' : 'logged_for_admin';
  } catch {
    return 'logged_for_admin';
  }
};

// Simple in-memory HMAC bearer token helpers (for dev/preview when live Firebase is unset)
const ALLOWED_PREVIEW_ROLES: ReadonlySet<ScoringActor['role']> = new Set([
  'super_admin',
  'admin',
  'editor',
  'correspondent',
  'reporter',
  'user',
]);

const signPreviewToken = (actor: ScoringActor): string => {
  const payload = Buffer.from(
    JSON.stringify({ uid: actor.uid, role: actor.role, exp: Date.now() + 2 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SERVER_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `vpt.${payload}.${sig}`;
};

const verifyPreviewToken = (token: string): ScoringActor | null => {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'vpt') return null;
  const [, payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SERVER_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded || typeof decoded.uid !== 'string' || !ALLOWED_PREVIEW_ROLES.has(decoded.role)) {
      return null;
    }
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return { uid: decoded.uid, role: decoded.role };
  } catch {
    return null;
  }
};

const verifyInternalSecret = (headerVal: string | undefined): boolean => {
  const configured = process.env.PERFORMANCE_INTERNAL_SECRET;
  if (!configured || !headerVal) return false;
  const a = Buffer.from(headerVal);
  const b = Buffer.from(configured);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

interface AuthedRequest extends Request {
  actor?: ScoringActor;
}

const requireAuth = async (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> => {
  // 1. Trusted server-to-server internal secret
  const internalHeader = req.header('x-internal-secret');
  if (verifyInternalSecret(internalHeader)) {
    req.actor = { uid: 'system_webhook', role: 'super_admin' };
    next();
    return;
  }

  // 2. Bearer token verification: real Firebase ID token first (zero-IAM public cert check)
  const authHeader = req.header('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();

    if (token && !token.startsWith('vpt.')) {
      const verifiedFirebase = await verifyFirebaseIdToken(token);
      if (verifiedFirebase) {
        if (verifiedFirebase.status !== 'active') {
          res.status(403).json({
            error: 'ACCOUNT_INACTIVE',
            message: 'Account is suspended or inactive.',
          });
          return;
        }
        req.actor = { uid: verifiedFirebase.uid, role: verifiedFirebase.role };
        next();
        return;
      }
      res.status(401).json({
        error: 'INVALID_FIREBASE_TOKEN',
        message: 'Firebase ID token could not be verified.',
      });
      return;
    }

    // 3. Dev/preview HMAC fallback (strictly disabled in production unless ALLOW_PREVIEW_AUTH=true)
    const verified = verifyPreviewToken(token);
    if (verified && (!IS_PROD || process.env.ALLOW_PREVIEW_AUTH === 'true')) {
      req.actor = verified;
      next();
      return;
    }
  }

  res.status(401).json({
    error: 'UNAUTHORIZED',
    message: 'Valid server-verified authentication token is required.',
  });
};

const requireRoles = (roles: ScoringActor['role'][]) => {
  const allowed = new Set(roles);
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.actor || !allowed.has(req.actor.role)) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Insufficient role permissions for this performance operation.',
      });
      return;
    }
    next();
  };
};

const mapEngineErrorStatus = (msg: string): number => {
  if (msg.startsWith('FORBIDDEN')) return 403;
  if (msg.startsWith('NOT_FOUND')) return 404;
  if (msg.startsWith('DUPLICATE') || msg.startsWith('ALREADY_REVERSED')) return 409;
  if (
    msg.startsWith('INVALID') ||
    msg.startsWith('OUT_OF_BOUNDS') ||
    msg.startsWith('UNVERIFIED_EVIDENCE') ||
    msg.startsWith('INVESTIGATION_REQUIRED') ||
    msg.startsWith('REPORTER_RESPONSE_REQUIRED') ||
    msg.startsWith('PERIOD_ALREADY_FINALIZED') ||
    msg.startsWith('APPROVAL_REQUIRED') ||
    msg.startsWith('BUDGET_EXCEEDED')
  ) {
    return 400;
  }
  return 500;
};

const isSafeId = (val: unknown): val is string =>
  typeof val === 'string' && /^[a-zA-Z0-9_.:-]{2,160}$/.test(val);

const getParamString = (val: string | string[] | undefined): string =>
  typeof val === 'string' ? val : '';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  const defaultJsonParser = express.json({ limit: '100kb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/api/newsroom/transcribe') {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'vartenora-performance-engine' });
  });

  // Dev/preview signed session issuer (disabled in production unless explicitly enabled)
  app.post('/api/performance/session', (req: Request, res: Response) => {
    if (IS_PROD && process.env.ALLOW_PREVIEW_AUTH !== 'true') {
      res.status(403).json({
        error: 'PREVIEW_AUTH_DISABLED',
        message: 'Preview token issuance is disabled in production.',
      });
      return;
    }
    const { uid, role } = req.body || {};
    if (!isSafeId(uid) || !ALLOWED_PREVIEW_ROLES.has(role)) {
      res.status(400).json({ error: 'INVALID_SESSION_INPUT', message: 'Valid uid and role are required.' });
      return;
    }
    const token = signPreviewToken({ uid, role });
    res.json({ token, uid, role });
  });

  // ---------------------------------------------------------------------------
  // 1. Rules API (Admin-configurable scoring rules)
  // ---------------------------------------------------------------------------
  app.get('/api/performance/rules', (_req: Request, res: Response) => {
    const rules = Object.values(ledgerState.rules).sort((a, b) =>
      a.activity_category.localeCompare(b.activity_category) || a.activity_type.localeCompare(b.activity_type)
    );
    res.json({ rules });
  });

  app.put(
    '/api/performance/rules/:ruleId',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const ruleId = getParamString(req.params.ruleId);
        if (!isSafeId(ruleId)) {
          res.status(400).json({ error: 'INVALID_RULE_ID' });
          return;
        }
        const {
          points,
          maximum_daily_limit,
          maximum_monthly_limit,
          active,
          approval_required,
          story_point_cap,
          unit_amount_inr,
          min_retention_days,
          description,
        } = req.body || {};

        const parseFinite = (v: unknown, label: string): number => {
          const n = Number(v);
          if (!Number.isFinite(n)) {
            throw new Error(`INVALID_NUMERIC_FIELD: ${label} must be a finite number.`);
          }
          return n;
        };

        const updated = updatePointRule(ledgerState, req.actor!, ruleId, {
          ...(points !== undefined ? { points: parseFinite(points, 'points') } : {}),
          ...(maximum_daily_limit !== undefined ? { maximum_daily_limit: parseFinite(maximum_daily_limit, 'maximum_daily_limit') } : {}),
          ...(maximum_monthly_limit !== undefined ? { maximum_monthly_limit: parseFinite(maximum_monthly_limit, 'maximum_monthly_limit') } : {}),
          ...(typeof active === 'boolean' ? { active } : {}),
          ...(typeof approval_required === 'boolean' ? { approval_required } : {}),
          ...(story_point_cap !== undefined
            ? { story_point_cap: story_point_cap === null || story_point_cap === '' ? null : parseFinite(story_point_cap, 'story_point_cap') }
            : {}),
          ...(unit_amount_inr !== undefined
            ? { unit_amount_inr: unit_amount_inr === null || unit_amount_inr === '' ? null : parseFinite(unit_amount_inr, 'unit_amount_inr') }
            : {}),
          ...(min_retention_days !== undefined
            ? { min_retention_days: min_retention_days === null || min_retention_days === '' ? null : parseFinite(min_retention_days, 'min_retention_days') }
            : {}),
          ...(typeof description === 'string' ? { description: description.slice(0, 300) } : {}),
        });
        saveLedgerState(ledgerState);
        res.json({ rule: updated });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Rule update failed.' });
      }
    }
  );

  // ---------------------------------------------------------------------------
  // 2. Authoritative Scoring Events API (NO frontend-computed points accepted!)
  // ---------------------------------------------------------------------------
  app.post(
    '/api/performance/events',
    requireAuth,
    requireRoles(['editor', 'admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const body = req.body || {};
        if (!isSafeId(body.user_id) || !isSafeId(body.activity_id) || !isSafeId(body.activity_type) || !isSafeId(body.transaction_reference)) {
          res.status(400).json({ error: 'INVALID_EVENT_PAYLOAD', message: 'Missing or invalid identifiers.' });
          return;
        }

        const result = processActivityEvent(ledgerState, req.actor!, {
          user_id: body.user_id,
          activity_id: body.activity_id,
          activity_type: body.activity_type,
          transaction_reference: body.transaction_reference,
          occurred_at: typeof body.occurred_at === 'string' ? body.occurred_at : undefined,
          story_id: typeof body.story_id === 'string' ? body.story_id : null,
          content_format: body.content_format,
          editorial_approved: Boolean(body.editorial_approved),
          uploaded_only: Boolean(body.uploaded_only),
          is_spam: Boolean(body.is_spam),
          is_copied: Boolean(body.is_copied),
          is_fraud: Boolean(body.is_fraud),
          is_raw_registration: Boolean(body.is_raw_registration),
          training_completed: Boolean(body.training_completed),
          verified_active_participation: Boolean(body.verified_active_participation),
          retention_days: typeof body.retention_days === 'number' ? body.retention_days : 0,
          payment_status: body.payment_status,
          payment_verified: Boolean(body.payment_verified),
          net_collected_inr: typeof body.net_collected_inr === 'number' ? body.net_collected_inr : undefined,
          impact_verified: Boolean(body.impact_verified),
        });
        saveLedgerState(ledgerState);
        res.status(result.accepted ? 200 : result.duplicate ? 200 : 422).json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Event scoring failed.' });
      }
    }
  );

  // ---------------------------------------------------------------------------
  // 3. Refund & Cancellation Adjustments API
  // ---------------------------------------------------------------------------
  app.post(
    '/api/performance/refunds',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const body = req.body || {};
        const result = processRefundOrCancellation(ledgerState, req.actor!, {
          original_transaction_id: String(body.original_transaction_id || ''),
          refund_reference: String(body.refund_reference || ''),
          refund_type: body.refund_type,
          refunded_amount_inr: typeof body.refunded_amount_inr === 'number' ? body.refunded_amount_inr : undefined,
          reason: String(body.reason || ''),
        });
        saveLedgerState(ledgerState);
        res.json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Refund adjustment failed.' });
      }
    }
  );

  // ---------------------------------------------------------------------------
  // 4. Separate Reasoned Admin Adjustments API
  // ---------------------------------------------------------------------------
  app.post(
    '/api/performance/adjustments',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const body = req.body || {};
        if (!isSafeId(body.user_id)) {
          res.status(400).json({ error: 'INVALID_USER_ID' });
          return;
        }
        const result = applyAdminAdjustment(ledgerState, req.actor!, {
          user_id: body.user_id,
          points_delta: Number(body.points_delta),
          reason: String(body.reason || ''),
          reference_id: typeof body.reference_id === 'string' ? body.reference_id : undefined,
        });
        saveLedgerState(ledgerState);
        res.json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Adjustment failed.' });
      }
    }
  );

  // ---------------------------------------------------------------------------
  // 5. Transaction History & User Summaries API
  // ---------------------------------------------------------------------------
  app.get('/api/performance/transactions', requireAuth, (req: AuthedRequest, res: Response) => {
    const actor = req.actor!;
    const isStaff = actor.role === 'super_admin' || actor.role === 'admin' || actor.role === 'editor';
    const userIdFilter = typeof req.query.user_id === 'string' ? req.query.user_id : undefined;

    if (!isStaff && userIdFilter && userIdFilter !== actor.uid) {
      res.status(403).json({ error: 'FORBIDDEN', message: 'You can only view your own transactions.' });
      return;
    }

    const effectiveUserId = isStaff ? userIdFilter : actor.uid;
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : undefined;

    let list = Object.values(ledgerState.transactions);
    if (effectiveUserId) list = list.filter((t) => t.user_id === effectiveUserId);
    if (statusFilter) list = list.filter((t) => t.status === statusFilter);

    list.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    res.json({ transactions: list.slice(0, 200) });
  });

  app.get('/api/performance/summary/:userId', requireAuth, (req: AuthedRequest, res: Response) => {
    const targetUserId = getParamString(req.params.userId);
    if (!isSafeId(targetUserId)) {
      res.status(400).json({ error: 'INVALID_USER_ID' });
      return;
    }
    const actor = req.actor!;
    const isStaff = actor.role === 'super_admin' || actor.role === 'admin' || actor.role === 'editor';
    if (!isStaff && targetUserId !== actor.uid) {
      res.status(403).json({ error: 'FORBIDDEN' });
      return;
    }
    const summary = ledgerState.summaries[targetUserId] || {
      user_id: targetUserId,
      total_lifetime_points: 0,
      current_month_points: 0,
      previous_month_points: 0,
      current_rank: null,
      last_calculated_at: new Date().toISOString(),
    };
    res.json({ summary });
  });

  // ---------------------------------------------------------------------------
  // 6. Authorized Appeals / Disputes API
  // ---------------------------------------------------------------------------
  app.get('/api/performance/disputes', requireAuth, (req: AuthedRequest, res: Response) => {
    const actor = req.actor!;
    const isStaff = actor.role === 'super_admin' || actor.role === 'admin' || actor.role === 'editor';
    let list = Object.values(ledgerState.disputes);
    if (!isStaff) {
      list = list.filter((d) => d.user_id === actor.uid);
    }
    list.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    res.json({ disputes: list.slice(0, 200) });
  });

  app.post('/api/performance/disputes', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const body = req.body || {};
      const dispute = submitDisputeAppeal(ledgerState, req.actor!, {
        transaction_id: String(body.transaction_id || ''),
        dispute_reason: String(body.dispute_reason || ''),
        evidence: typeof body.evidence === 'string' ? body.evidence : null,
      });
      saveLedgerState(ledgerState);
      res.status(201).json({ dispute });
    } catch (err: any) {
      res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Dispute creation failed.' });
    }
  });

  app.post(
    '/api/performance/disputes/:disputeId/review',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const disputeId = getParamString(req.params.disputeId);
        if (!isSafeId(disputeId)) {
          res.status(400).json({ error: 'INVALID_DISPUTE_ID' });
          return;
        }
        const body = req.body || {};
        const result = reviewDisputeAppeal(ledgerState, req.actor!, {
          dispute_id: disputeId,
          decision: body.decision === 'approve' ? 'approve' : 'reject',
          resolution: String(body.resolution || ''),
          award_points_override:
            typeof body.award_points_override === 'number' ? body.award_points_override : undefined,
        });
        saveLedgerState(ledgerState);
        res.json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Dispute review failed.' });
      }
    }
  );

  // ---------------------------------------------------------------------------
  // 7. Immutable Audit Logs API (Admin/Super Admin only)
  // ---------------------------------------------------------------------------
  app.get(
    '/api/performance/audit-logs',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (_req: AuthedRequest, res: Response) => {
      res.json({ audit_logs: ledgerState.auditLogs.slice(0, 200) });
    }
  );

  // ---------------------------------------------------------------------------
  // 8. Authoritative Trust Score Engine API (Separate from Performance Points)
  // ---------------------------------------------------------------------------
  app.get('/api/trust/weights', (_req: Request, res: Response) => {
    res.json({
      weights: TRUST_ENGINE_WEIGHTS,
      pillars: TRUST_PILLAR_META,
      levels: TRUST_LEVEL_BANDS,
      minimum_required_activity: MIN_VERIFIED_REPORTS_FOR_TRUST,
      provisional_label: 'Provisional / Not Enough History',
    });
  });

  // Public safe badge ONLY (never exposes scores, complaints, or confidential disciplinary notes)
  app.get('/api/trust/badge/:userId', (req: Request, res: Response) => {
    const userId = getParamString(req.params.userId);
    if (!isSafeId(userId)) {
      res.status(400).json({ error: 'INVALID_USER_ID' });
      return;
    }
    res.json({ badge: getPublicTrustBadge(trustState, userId) });
  });

  app.get('/api/trust/dashboard/:userId', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const targetUserId = getParamString(req.params.userId);
      if (!isSafeId(targetUserId)) {
        res.status(400).json({ error: 'INVALID_USER_ID' });
        return;
      }
      const dashboard = buildTrustDashboardView(trustState, req.actor!, targetUserId);
      res.json({ dashboard });
    } catch (err: any) {
      res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Unable to load trust dashboard.' });
    }
  });

  app.get(
    '/api/trust/overview',
    requireAuth,
    requireRoles(['editor', 'admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      const userIds = Array.from(
        new Set([
          ...Object.keys(trustState.records),
          ...Object.values(trustState.grievances).map((g) => g.user_id),
          ...Object.values(trustState.appeals).map((a) => a.user_id),
        ])
      ).sort();
      const reporters = userIds.map((uid) => {
        const badge = getPublicTrustBadge(trustState, uid);
        const rec = trustState.records[uid];
        return {
          user_id: uid,
          display_label: badge.display_label,
          level: badge.level,
          is_provisional: badge.is_provisional,
          current_trust_score: badge.is_provisional ? null : rec?.total_trust_score ?? null,
          verified_activity_count: trustState.verifiedActivityCounts[uid] || 0,
          evaluated_at: rec ? String(rec.calculated_at) : null,
        };
      });
      const grievances = Object.values(trustState.grievances).sort((a, b) =>
        String(b.created_at).localeCompare(String(a.created_at))
      );
      const appeals = Object.values(trustState.appeals).sort((a, b) =>
        String(b.created_at).localeCompare(String(a.created_at))
      );
      res.json({ reporters, grievances: grievances.slice(0, 100), appeals: appeals.slice(0, 100), viewer_role: req.actor!.role });
    }
  );

  app.post(
    '/api/trust/evaluations',
    requireAuth,
    requireRoles(['editor', 'admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const body = req.body || {};
        if (!isSafeId(body.user_id)) {
          res.status(400).json({ error: 'INVALID_USER_ID' });
          return;
        }
        const result = submitEvidenceEvaluation(trustState, req.actor!, {
          user_id: body.user_id,
          pillar_updates: body.pillar_updates && typeof body.pillar_updates === 'object' ? body.pillar_updates : undefined,
          pillar_deltas: body.pillar_deltas && typeof body.pillar_deltas === 'object' ? body.pillar_deltas : undefined,
          assessment_type: body.assessment_type,
          evidence_verified: Boolean(body.evidence_verified),
          evidence_reference: String(body.evidence_reference || ''),
          explanation: String(body.explanation || ''),
          confidential_note: typeof body.confidential_note === 'string' ? body.confidential_note.slice(0, 1000) : null,
        });
        saveTrustState(trustState);
        res.status(201).json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Trust evaluation failed.' });
      }
    }
  );

  app.post(
    '/api/trust/corrections',
    requireAuth,
    requireRoles(['editor', 'admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const body = req.body || {};
        if (!isSafeId(body.user_id) || !isSafeId(body.story_id)) {
          res.status(400).json({ error: 'INVALID_INPUT', message: 'Valid user_id and story_id are required.' });
          return;
        }
        const result = recordVerifiedCorrection(trustState, req.actor!, {
          user_id: body.user_id,
          story_id: body.story_id,
          summary: String(body.summary || ''),
          proactive_disclosure: Boolean(body.proactive_disclosure),
          evidence_reference: String(body.evidence_reference || ''),
          confidential_note: typeof body.confidential_note === 'string' ? body.confidential_note.slice(0, 1000) : null,
        });
        saveTrustState(trustState);
        res.status(201).json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Correction recording failed.' });
      }
    }
  );

  app.post('/api/trust/grievances', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const body = req.body || {};
      if (!isSafeId(body.user_id)) {
        res.status(400).json({ error: 'INVALID_USER_ID' });
        return;
      }
      const grievance = fileGrievanceComplaint(trustState, req.actor!, {
        user_id: body.user_id,
        complaint_summary: String(body.complaint_summary || ''),
        alleged_pillar: body.alleged_pillar,
        evidence_reference: typeof body.evidence_reference === 'string' ? body.evidence_reference : null,
      });
      saveTrustState(trustState);
      res.status(201).json({ grievance });
    } catch (err: any) {
      res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Grievance filing failed.' });
    }
  });

  app.post(
    '/api/trust/grievances/:caseId/start-investigation',
    requireAuth,
    requireRoles(['editor', 'admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const caseId = getParamString(req.params.caseId);
        if (!isSafeId(caseId)) {
          res.status(400).json({ error: 'INVALID_CASE_ID' });
          return;
        }
        const body = req.body || {};
        const grievance = startGrievanceInvestigation(trustState, req.actor!, {
          case_id: caseId,
          response_window_hours: typeof body.response_window_hours === 'number' ? body.response_window_hours : undefined,
          confidential_note: typeof body.confidential_note === 'string' ? body.confidential_note.slice(0, 1000) : null,
        });
        saveTrustState(trustState);
        res.json({ grievance });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Could not start investigation.' });
      }
    }
  );

  app.post('/api/trust/grievances/:caseId/respond', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const caseId = getParamString(req.params.caseId);
      if (!isSafeId(caseId)) {
        res.status(400).json({ error: 'INVALID_CASE_ID' });
        return;
      }
      const body = req.body || {};
      const grievance = submitReporterGrievanceResponse(trustState, req.actor!, {
        case_id: caseId,
        response_text: String(body.response_text || ''),
        counter_evidence: typeof body.counter_evidence === 'string' ? body.counter_evidence : null,
      });
      saveTrustState(trustState);
      res.json({ grievance });
    } catch (err: any) {
      res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Could not record reporter response.' });
    }
  });

  app.post(
    '/api/trust/grievances/:caseId/resolve',
    requireAuth,
    requireRoles(['editor', 'admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const caseId = getParamString(req.params.caseId);
        if (!isSafeId(caseId)) {
          res.status(400).json({ error: 'INVALID_CASE_ID' });
          return;
        }
        const body = req.body || {};
        const result = resolveGrievanceCase(trustState, req.actor!, {
          case_id: caseId,
          outcome: body.outcome,
          investigation_completed: Boolean(body.investigation_completed),
          evidence_verified: Boolean(body.evidence_verified),
          evidence_reference: typeof body.evidence_reference === 'string' ? body.evidence_reference : null,
          resolution_explanation: String(body.resolution_explanation || ''),
          adverse_pillar_deltas:
            body.adverse_pillar_deltas && typeof body.adverse_pillar_deltas === 'object'
              ? body.adverse_pillar_deltas
              : undefined,
          response_window_expired_override: Boolean(body.response_window_expired_override),
          confidential_note: typeof body.confidential_note === 'string' ? body.confidential_note.slice(0, 1000) : null,
        });
        saveTrustState(trustState);
        res.json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Grievance resolution failed.' });
      }
    }
  );

  app.post('/api/trust/appeals', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const body = req.body || {};
      if (!isSafeId(body.history_entry_id)) {
        res.status(400).json({ error: 'INVALID_HISTORY_ENTRY_ID' });
        return;
      }
      const appeal = submitTrustAppeal(trustState, req.actor!, {
        history_entry_id: body.history_entry_id,
        reason: String(body.reason || ''),
        evidence_reference: typeof body.evidence_reference === 'string' ? body.evidence_reference : null,
      });
      saveTrustState(trustState);
      res.status(201).json({ appeal });
    } catch (err: any) {
      res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Trust appeal filing failed.' });
    }
  });

  app.post(
    '/api/trust/appeals/:appealId/review',
    requireAuth,
    requireRoles(['editor', 'admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const appealId = getParamString(req.params.appealId);
        if (!isSafeId(appealId)) {
          res.status(400).json({ error: 'INVALID_APPEAL_ID' });
          return;
        }
        const body = req.body || {};
        const result = reviewTrustAppeal(trustState, req.actor!, {
          appeal_id: appealId,
          decision: body.decision === 'approve_restore' ? 'approve_restore' : 'reject',
          resolution: String(body.resolution || ''),
          confidential_note: typeof body.confidential_note === 'string' ? body.confidential_note.slice(0, 1000) : null,
        });
        saveTrustState(trustState);
        res.json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Trust appeal review failed.' });
      }
    }
  );

  // ---------------------------------------------------------------------------
  // 9. Authoritative Dynamic Leaderboard System API (Public PII-Free Read)
  // ---------------------------------------------------------------------------
  app.get('/api/leaderboards/meta', (_req: Request, res: Response) => {
    ensureMonthlyPeriod(leaderboardState);
    const periods = Object.values(leaderboardState.periods).sort((a, b) => b.id.localeCompare(a.id));
    res.json({
      categories: LEADERBOARD_CATEGORIES,
      timeframes: ['weekly', 'monthly', 'quarterly', 'annual', 'lifetime'],
      geo_levels: ['national', 'state', 'division', 'district', 'block', 'village'],
      role_buckets: [
        'reporter',
        'freelancer',
        'franchise_owner',
        'state_partner',
        'media_partner',
        'advertiser',
        'team_leader',
        'management',
      ],
      periods,
    });
  });

  app.get('/api/leaderboards/periods', (_req: Request, res: Response) => {
    ensureMonthlyPeriod(leaderboardState);
    const periods = Object.values(leaderboardState.periods).sort((a, b) => b.id.localeCompare(a.id));
    res.json({ periods });
  });

  app.get('/api/leaderboards/periods/:periodId/snapshots', (req: Request, res: Response) => {
    const periodId = getParamString(req.params.periodId);
    if (!isSafeId(periodId)) {
      res.status(400).json({ error: 'INVALID_PERIOD_ID' });
      return;
    }
    const snapshots = Object.values(leaderboardState.snapshots).filter((s) => s.period_id === periodId);
    res.json({ period_id: periodId, snapshots });
  });

  app.get('/api/leaderboards/rankings', (req: Request, res: Response) => {
    try {
      const categoryId = (typeof req.query.category === 'string'
        ? req.query.category
        : 'national_top_reporters') as LeaderboardCategoryId;
      const timeframe = (typeof req.query.timeframe === 'string'
        ? req.query.timeframe
        : 'monthly') as LeaderboardTimeframe;
      const periodId = typeof req.query.period_id === 'string' ? req.query.period_id : undefined;
      const geoLevel = typeof req.query.geo_level === 'string'
        ? (req.query.geo_level as LeaderboardGeoFilterLevel)
        : undefined;
      const roleFilter = typeof req.query.role === 'string' && req.query.role !== 'all'
        ? (req.query.role as LeaderboardRoleBucket)
        : undefined;

      const allowedTimeframes = new Set(['weekly', 'monthly', 'quarterly', 'annual', 'lifetime']);
      if (!allowedTimeframes.has(timeframe)) {
        res.status(400).json({ error: 'INVALID_TIMEFRAME' });
        return;
      }

      const result = queryLeaderboard(leaderboardState, ledgerState, trustState, {
        category_id: categoryId,
        timeframe,
        period_id: periodId,
        geo: {
          geo_level: geoLevel,
          state: typeof req.query.state === 'string' ? req.query.state.slice(0, 100) : undefined,
          division: typeof req.query.division === 'string' ? req.query.division.slice(0, 100) : undefined,
          district: typeof req.query.district === 'string' ? req.query.district.slice(0, 100) : undefined,
          block: typeof req.query.block === 'string' ? req.query.block.slice(0, 100) : undefined,
          village: typeof req.query.village === 'string' ? req.query.village.slice(0, 100) : undefined,
        },
        role_filter: roleFilter,
        page: req.query.page !== undefined ? Number(req.query.page) : undefined,
        page_size: req.query.page_size !== undefined ? Number(req.query.page_size) : undefined,
      });
      res.json(result);
    } catch (err: any) {
      res.status(mapEngineErrorStatus(err?.message || '')).json({
        error: err?.message || 'Unable to compute leaderboard rankings.',
      });
    }
  });

  app.post('/api/leaderboards/profiles', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const body = req.body || {};
      if (!isSafeId(body.user_id)) {
        res.status(400).json({ error: 'INVALID_USER_ID' });
        return;
      }
      const profile = upsertParticipantProfile(leaderboardState, req.actor!, {
        user_id: body.user_id,
        name: String(body.name || ''),
        photo_url: typeof body.photo_url === 'string' ? body.photo_url : null,
        designation: String(body.designation || 'Contributor'),
        role_bucket: body.role_bucket,
        state: String(body.state || ''),
        division: typeof body.division === 'string' ? body.division : null,
        district: typeof body.district === 'string' ? body.district : null,
        block: typeof body.block === 'string' ? body.block : null,
        village: typeof body.village === 'string' ? body.village : null,
        franchise_level: typeof body.franchise_level === 'string' ? body.franchise_level : null,
        verified_badge: Boolean(body.verified_badge),
        is_women_contributor:
          body.is_women_contributor !== undefined ? Boolean(body.is_women_contributor) : undefined,
        joined_at: typeof body.joined_at === 'string' ? body.joined_at : undefined,
      });
      saveLeaderboardState(leaderboardState);
      res.status(201).json({ profile });
    } catch (err: any) {
      res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Profile update failed.' });
    }
  });

  app.post(
    '/api/leaderboards/periods/finalize',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const periodId = String(req.body?.period_id || ensureMonthlyPeriod(leaderboardState).id);
        const result = finalizeMonthlyPeriod(leaderboardState, ledgerState, trustState, req.actor!, periodId);
        saveLeaderboardState(leaderboardState);
        res.json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Period finalization failed.' });
      }
    }
  );

  app.post(
    '/api/leaderboards/periods/:periodId/correct',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const periodId = getParamString(req.params.periodId);
        if (!isSafeId(periodId)) {
          res.status(400).json({ error: 'INVALID_PERIOD_ID' });
          return;
        }
        const body = req.body || {};
        const result = applyDocumentedPeriodCorrection(leaderboardState, ledgerState, trustState, req.actor!, {
          period_id: periodId,
          category_id: body.category_id,
          reason: String(body.reason || ''),
          evidence_reference: String(body.evidence_reference || ''),
        });
        saveLeaderboardState(leaderboardState);
        res.json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Period correction failed.' });
      }
    }
  );

  // ---------------------------------------------------------------------------
  // 10. Monthly Rewards & Recognition Management System API
  // ---------------------------------------------------------------------------
  app.get('/api/rewards/meta', (_req: Request, res: Response) => {
    res.json({
      categories: REWARD_CATEGORIES,
      reward_options: REWARD_OPTIONS_META,
      safeguards: {
        no_auto_distribution: true,
        recruitment_only_blocked: true,
        zero_spam_policy: true,
        min_trust_score_floor: 60,
      },
    });
  });

  app.get('/api/rewards/showcase', (req: Request, res: Response) => {
    const periodId = typeof req.query.period_id === 'string' ? req.query.period_id : undefined;
    res.json(getPublicRewardsShowcase(rewardsState, periodId));
  });

  app.get('/api/rewards/my', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json(getUserRewardsDashboard(rewardsState, req.actor!.uid));
  });

  app.post('/api/rewards/notifications/:notifId/read', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const notifId = getParamString(req.params.notifId);
      if (!isSafeId(notifId)) {
        res.status(400).json({ error: 'INVALID_NOTIFICATION_ID' });
        return;
      }
      const notification = markRewardNotificationRead(rewardsState, req.actor!, notifId);
      saveRewardsState(rewardsState);
      res.json({ notification });
    } catch (err: any) {
      res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Unable to update notification.' });
    }
  });

  app.post('/api/rewards/appeals', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const body = req.body || {};
      if (!isSafeId(body.allocation_id)) {
        res.status(400).json({ error: 'INVALID_ALLOCATION_ID' });
        return;
      }
      const appeal = submitDisqualificationAppeal(rewardsState, req.actor!, {
        allocation_id: body.allocation_id,
        reason: String(body.reason || ''),
        evidence_reference: String(body.evidence_reference || ''),
      });
      saveRewardsState(rewardsState);
      res.status(201).json({ appeal });
    } catch (err: any) {
      res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Appeal submission failed.' });
    }
  });

  app.get(
    '/api/rewards/admin/overview',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const periodId =
          typeof req.query.period_id === 'string' && req.query.period_id
            ? req.query.period_id
            : ensureMonthlyPeriod(leaderboardState).id;
        const programmes = Object.values(rewardsState.programmes).sort((a, b) =>
          b.period_id.localeCompare(a.period_id) || b.created_at.localeCompare(a.created_at)
        );
        const allocations = Object.values(rewardsState.allocations).sort((a, b) =>
          b.updated_at.localeCompare(a.updated_at)
        );
        const appeals = Object.values(rewardsState.appeals).sort((a, b) =>
          b.created_at.localeCompare(a.created_at)
        );
        const report = generateRewardReport(rewardsState, periodId);
        res.json({
          period_id: periodId,
          budget: rewardsState.budgets[periodId] || null,
          programmes,
          allocations,
          appeals,
          report,
          audit_logs: rewardsState.auditLogs.slice(0, 200),
        });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Unable to load admin rewards overview.' });
      }
    }
  );

  app.post(
    '/api/rewards/admin/budgets',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const body = req.body || {};
        const budget = setMonthlyRewardBudget(
          rewardsState,
          req.actor!,
          String(body.period_id || ensureMonthlyPeriod(leaderboardState).id),
          Number(body.total_budget_inr)
        );
        saveRewardsState(rewardsState);
        res.json({ budget });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Budget update failed.' });
      }
    }
  );

  app.post(
    '/api/rewards/admin/programmes',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const body = req.body || {};
        const programme = createRewardProgramme(rewardsState, req.actor!, {
          period_id: String(body.period_id || ensureMonthlyPeriod(leaderboardState).id),
          category_id: body.category_id,
          title: typeof body.title === 'string' ? body.title : undefined,
          title_hi: typeof body.title_hi === 'string' ? body.title_hi : undefined,
          description: typeof body.description === 'string' ? body.description : undefined,
          reward_options: Array.isArray(body.reward_options) ? body.reward_options : undefined,
          prize_amount_inr: body.prize_amount_inr !== undefined ? Number(body.prize_amount_inr) : undefined,
          budget_cap_inr: body.budget_cap_inr !== undefined ? Number(body.budget_cap_inr) : undefined,
          winner_count: body.winner_count !== undefined ? Number(body.winner_count) : undefined,
          announcement_date: String(body.announcement_date || ''),
          min_trust_score: body.min_trust_score !== undefined ? Number(body.min_trust_score) : undefined,
          min_verified_activities:
            body.min_verified_activities !== undefined ? Number(body.min_verified_activities) : undefined,
          min_active_days: body.min_active_days !== undefined ? Number(body.min_active_days) : undefined,
          requires_established_trust:
            body.requires_established_trust !== undefined ? Boolean(body.requires_established_trust) : undefined,
          required_geo_scope: typeof body.required_geo_scope === 'string' ? body.required_geo_scope : null,
          eligibility_summary: typeof body.eligibility_summary === 'string' ? body.eligibility_summary : undefined,
          status: body.status,
        });
        saveRewardsState(rewardsState);
        res.status(201).json({ programme });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Programme creation failed.' });
      }
    }
  );

  app.put(
    '/api/rewards/admin/programmes/:programmeId',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const programmeId = getParamString(req.params.programmeId);
        if (!isSafeId(programmeId)) {
          res.status(400).json({ error: 'INVALID_PROGRAMME_ID' });
          return;
        }
        const body = req.body || {};
        const programme = updateRewardProgramme(rewardsState, req.actor!, programmeId, {
          ...(body.prize_amount_inr !== undefined ? { prize_amount_inr: Number(body.prize_amount_inr) } : {}),
          ...(body.budget_cap_inr !== undefined ? { budget_cap_inr: Number(body.budget_cap_inr) } : {}),
          ...(typeof body.announcement_date === 'string' ? { announcement_date: body.announcement_date } : {}),
          ...(Array.isArray(body.reward_options) ? { reward_options: body.reward_options } : {}),
          ...(typeof body.status === 'string' ? { status: body.status } : {}),
          ...(typeof body.eligibility_summary === 'string' ? { eligibility_summary: body.eligibility_summary } : {}),
          ...(body.min_trust_score !== undefined ? { min_trust_score: Number(body.min_trust_score) } : {}),
        });
        saveRewardsState(rewardsState);
        res.json({ programme });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Programme update failed.' });
      }
    }
  );

  app.post(
    '/api/rewards/admin/programmes/:programmeId/nominate',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const programmeId = getParamString(req.params.programmeId);
        if (!isSafeId(programmeId)) {
          res.status(400).json({ error: 'INVALID_PROGRAMME_ID' });
          return;
        }
        const body = req.body || {};
        const result = generateNomineesFromLeaderboard(
          rewardsState,
          leaderboardState,
          ledgerState,
          trustState,
          req.actor!,
          programmeId,
          {
            state_filter: typeof body.state_filter === 'string' ? body.state_filter : undefined,
            district_filter: typeof body.district_filter === 'string' ? body.district_filter : undefined,
          }
        );
        saveRewardsState(rewardsState);
        res.json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Nomination failed.' });
      }
    }
  );

  app.post(
    '/api/rewards/admin/allocations/:allocationId/review',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const allocationId = getParamString(req.params.allocationId);
        if (!isSafeId(allocationId)) {
          res.status(400).json({ error: 'INVALID_ALLOCATION_ID' });
          return;
        }
        const body = req.body || {};
        const action = body.action === 'approve' ? 'approve' : 'mark_under_review';
        const allocation = reviewWinnerAllocation(
          rewardsState,
          req.actor!,
          allocationId,
          action,
          typeof body.notes === 'string' ? body.notes : undefined
        );
        saveRewardsState(rewardsState);
        res.json({ allocation });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Reward review failed.' });
      }
    }
  );

  app.post(
    '/api/rewards/admin/allocations/:allocationId/disburse',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const allocationId = getParamString(req.params.allocationId);
        if (!isSafeId(allocationId)) {
          res.status(400).json({ error: 'INVALID_ALLOCATION_ID' });
          return;
        }
        const body = req.body || {};
        const allocation = recordRewardDisbursement(rewardsState, req.actor!, {
          allocation_id: allocationId,
          disbursement_method: String(body.disbursement_method || ''),
          disbursement_reference: String(body.disbursement_reference || ''),
          notes: typeof body.notes === 'string' ? body.notes : undefined,
        });
        saveRewardsState(rewardsState);
        res.json({ allocation });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Disbursement failed.' });
      }
    }
  );

  app.post(
    '/api/rewards/admin/allocations/:allocationId/disqualify',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const allocationId = getParamString(req.params.allocationId);
        if (!isSafeId(allocationId)) {
          res.status(400).json({ error: 'INVALID_ALLOCATION_ID' });
          return;
        }
        const body = req.body || {};
        const allocation = disqualifyWinnerAllocation(rewardsState, req.actor!, {
          allocation_id: allocationId,
          reason: String(body.reason || ''),
          evidence_reference: String(body.evidence_reference || ''),
        });
        saveRewardsState(rewardsState);
        res.json({ allocation });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Disqualification failed.' });
      }
    }
  );

  app.post(
    '/api/rewards/admin/appeals/:appealId/resolve',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const appealId = getParamString(req.params.appealId);
        if (!isSafeId(appealId)) {
          res.status(400).json({ error: 'INVALID_APPEAL_ID' });
          return;
        }
        const body = req.body || {};
        const decision = body.decision === 'approve_reinstate' ? 'approve_reinstate' : 'reject';
        const result = resolveDisqualificationAppeal(rewardsState, req.actor!, {
          appeal_id: appealId,
          decision,
          resolution: String(body.resolution || ''),
        });
        saveRewardsState(rewardsState);
        res.json(result);
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Appeal resolution failed.' });
      }
    }
  );

  app.get(
    '/api/rewards/admin/reports/:periodId',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const periodId = getParamString(req.params.periodId);
        const report = generateRewardReport(rewardsState, periodId);
        res.json({ report });
      } catch (err: any) {
        res.status(mapEngineErrorStatus(err?.message || '')).json({ error: err?.message || 'Report generation failed.' });
      }
    }
  );

  // ---------------------------------------------------------------------------
  // 11. Integrated Live Analytics & Public Profile API (PII-Free)
  // ---------------------------------------------------------------------------
  app.get('/api/leaderboards/profile/:userId', (req: Request, res: Response) => {
    const userId = getParamString(req.params.userId);
    if (!isSafeId(userId)) {
      res.status(400).json({ error: 'INVALID_USER_ID' });
      return;
    }
    const profile = leaderboardState.profiles[userId];
    if (!profile) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Public leaderboard profile not found.' });
      return;
    }
    const badge = getPublicTrustBadge(trustState, userId);
    const approvedTxs = Object.values(ledgerState.transactions).filter(
      (t) => t.user_id === userId && t.status === 'approved'
    );
    const lifetimePoints = approvedTxs.reduce((s, t) => s + t.points_awarded, 0);
    const publicAwards = Object.values(rewardsState.allocations)
      .filter((a) => a.user_id === userId && (a.status === 'approved' || a.status === 'disbursed'))
      .map((a) => ({
        id: a.id,
        title: a.programme_title,
        period_id: a.period_id,
        rank: a.rank,
        certificate_code: a.certificate_code,
        reward_options: a.reward_options,
      }));
    res.json({
      profile: {
        user_id: profile.user_id,
        name: profile.name,
        photo_url: profile.photo_url,
        designation: profile.designation,
        role_bucket: profile.role_bucket,
        state: profile.state,
        district: profile.district || null,
        block: profile.block || null,
        franchise_level: profile.franchise_level || null,
        verified_badge: profile.verified_badge,
        joined_at: profile.joined_at,
      },
      trust_badge: {
        display_label: badge.display_label,
        is_provisional: badge.is_provisional,
      },
      lifetime_points: Math.round(lifetimePoints * 100) / 100,
      published_contributions: approvedTxs.filter((t) => t.points_awarded > 0 && !t.is_admin_adjustment).length,
      awards: publicAwards,
    });
  });

  app.get('/api/analytics/my-overview', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.actor!.uid;
    const now = new Date();
    const curPeriod = ensureMonthlyPeriod(leaderboardState, now);
    const monthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

    const userTxs = Object.values(ledgerState.transactions)
      .filter((t) => t.user_id === uid)
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const approvedTxs = userTxs.filter((t) => t.status === 'approved');
    const monthTxs = approvedTxs.filter((t) => String(t.created_at).startsWith(monthPrefix));

    const lifetimePoints = Math.round(approvedTxs.reduce((s, t) => s + t.points_awarded, 0) * 100) / 100;
    const currentMonthPoints = Math.round(monthTxs.reduce((s, t) => s + t.points_awarded, 0) * 100) / 100;

    // 6-month chart series
    const monthlyChart: Array<{ period: string; label: string; points: number }> = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
      const pts = approvedTxs
        .filter((t) => String(t.created_at).startsWith(key))
        .reduce((s, t) => s + t.points_awarded, 0);
      monthlyChart.push({ period: key, label, points: Math.round(pts * 100) / 100 });
    }

    const prevMonthPoints = monthlyChart[monthlyChart.length - 2]?.points || 0;
    const trustRec = trustState.records[uid];
    const verifiedCount = trustState.verifiedActivityCounts[uid] || 0;
    const badge = getPublicTrustBadge(trustState, uid);
    const publicProfile = leaderboardState.profiles[uid] || null;

    // Compute live ranks (national, state, district) strictly from backend leaderboardEngine
    const roleCat: LeaderboardCategoryId =
      publicProfile?.role_bucket === 'freelancer'
        ? 'national_top_freelancers'
        : publicProfile?.role_bucket === 'franchise_owner'
        ? 'national_top_franchise_owners'
        : 'national_top_reporters';

    const natBoard = queryLeaderboard(leaderboardState, ledgerState, trustState, {
      category_id: roleCat,
      timeframe: 'monthly',
      period_id: curPeriod.id,
      geo: { geo_level: 'national' },
      now,
    });
    const stateBoard = publicProfile?.state
      ? queryLeaderboard(leaderboardState, ledgerState, trustState, {
          category_id: roleCat,
          timeframe: 'monthly',
          period_id: curPeriod.id,
          geo: { geo_level: 'state', state: publicProfile.state },
          now,
        })
      : null;
    const distBoard = publicProfile?.state && publicProfile?.district
      ? queryLeaderboard(leaderboardState, ledgerState, trustState, {
          category_id: roleCat,
          timeframe: 'monthly',
          period_id: curPeriod.id,
          geo: { geo_level: 'district', state: publicProfile.state, district: publicProfile.district },
          now,
        })
      : null;

    const myRewards = getUserRewardsDashboard(rewardsState, uid);
    const openProgrammes = getPublicRewardsShowcase(rewardsState).programmes;
    const activeDays = new Set(monthTxs.map((t) => String(t.created_at).slice(0, 10))).size;

    // Dynamic improvement suggestions
    const suggestions: string[] = [];
    if (!publicProfile) {
      suggestions.push('Register your public contributor profile so you appear on National, State, and District leaderboards.');
    }
    if (badge.is_provisional) {
      suggestions.push(`Complete ${Math.max(1, MIN_VERIFIED_REPORTS_FOR_TRUST - verifiedCount)} more verified editorial review(s) to unlock an established Trust Score.`);
    }
    if (activeDays < 5) {
      suggestions.push('Publish verified reports consistently across more distinct days to strengthen your tie-breaker ranking.');
    }
    if (trustRec && trustRec.source_quality_score < 16) {
      suggestions.push('Attach official quotes and verifiable source links to lift your Source & Evidence Quality pillar.');
    }
    if (suggestions.length === 0) {
      suggestions.push('Strong verified consistency this month! Keep maintaining factual accuracy and transparent corrections.');
    }

    const totalSubmitted = userTxs.length;
    const approvedCount = approvedTxs.length;
    const assignmentCompletionPct = totalSubmitted > 0 ? Math.round((approvedCount / totalSubmitted) * 100) : 0;
    const monthlyAdRevenuePoints = monthTxs
      .filter((t) => t.activity_type === 'advertising_revenue_verified')
      .reduce((s, t) => s + t.points_awarded, 0);
    const estimatedEarningsInr = Math.round(
      monthTxs
        .filter((t) => typeof (t as any).net_revenue_amount === 'number')
        .reduce((s, t) => s + Number((t as any).net_revenue_amount || 0), 0)
    );

    // Achievements derived from real state
    const achievements: Array<{ id: string; title: string; detail: string; earned: boolean }> = [
      { id: 'first_verified', title: 'First Verified Contribution', detail: '1+ approved activity recorded', earned: approvedCount >= 1 },
      { id: 'consistent_5', title: 'Consistent Contributor', detail: '5+ distinct active days this month', earned: activeDays >= 5 },
      { id: 'trusted_voice', title: 'Established Trust', detail: 'Non-provisional Trust Score unlocked', earned: !badge.is_provisional },
      { id: 'award_winner', title: 'Official Award Winner', detail: 'Approved monthly reward earned', earned: myRewards.allocations.some((a) => a.status === 'approved' || a.status === 'disbursed') },
    ];

    res.json({
      period_id: curPeriod.id,
      has_live_data: approvedTxs.length > 0 || Boolean(trustRec) || Boolean(publicProfile),
      profile_registered: Boolean(publicProfile),
      performance_points: {
        current_month: currentMonthPoints,
        previous_month: prevMonthPoints,
        lifetime: lifetimePoints,
        active_days_this_month: activeDays,
        verified_contributions: approvedCount,
      },
      trust_score: {
        is_provisional: badge.is_provisional,
        display_label: badge.display_label,
        score: badge.is_provisional ? null : trustRec?.total_trust_score ?? null,
        verified_activity_count: verifiedCount,
      },
      ranks: {
        national: natBoard.entries.find((e) => e.user_id === uid)?.rank ?? null,
        state: stateBoard?.entries.find((e) => e.user_id === uid)?.rank ?? null,
        district: distBoard?.entries.find((e) => e.user_id === uid)?.rank ?? null,
        category_id: roleCat,
      },
      monthly_chart: monthlyChart,
      recent_transactions: userTxs.slice(0, 10).map((t) => ({
        id: t.id,
        activity_type: t.activity_type,
        points_awarded: t.points_awarded,
        status: t.status,
        created_at: t.created_at,
      })),
      achievements,
      badges: myRewards.earned_badges,
      improvement_suggestions: suggestions,
      my_rewards: myRewards.allocations.slice(0, 6),
      available_rewards: openProgrammes.slice(0, 6),
      unread_notifications: myRewards.unread_count,
      assignment_completion_pct: assignmentCompletionPct,
      monthly_earnings_inr: estimatedEarningsInr,
      ad_revenue_points: monthlyAdRevenuePoints,
    });
  });

  app.get('/api/analytics/franchise-overview', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.actor!.uid;
    const now = new Date();
    const curPeriod = ensureMonthlyPeriod(leaderboardState, now);
    const myProfile = leaderboardState.profiles[uid] || null;
    const scopeState = myProfile?.state || undefined;
    const scopeDistrict = myProfile?.district || undefined;

    const allProfiles = Object.values(leaderboardState.profiles);
    const teamProfiles = allProfiles.filter((p) => {
      if (scopeDistrict && scopeState) {
        return (
          p.state.toLowerCase() === scopeState.toLowerCase() &&
          (p.district || '').toLowerCase() === scopeDistrict.toLowerCase()
        );
      }
      if (scopeState) return p.state.toLowerCase() === scopeState.toLowerCase();
      return true;
    });
    const teamIds = new Set(teamProfiles.map((p) => p.user_id));

    const monthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const approvedTeamTxs = Object.values(ledgerState.transactions).filter(
      (t) => t.status === 'approved' && (teamIds.has(t.user_id) || t.user_id === uid) && String(t.created_at).startsWith(monthPrefix)
    );

    const monthlyPoints = Math.round(approvedTeamTxs.reduce((s, t) => s + t.points_awarded, 0) * 100) / 100;
    const verifiedNewsCount = approvedTeamTxs.filter(
      (t) =>
        t.activity_type === 'news_article_approved' ||
        t.activity_type === 'ground_report_approved' ||
        t.activity_type === 'video_report_approved' ||
        t.activity_type === 'documentary_approved' ||
        t.activity_type === 'public_issue_report_approved'
    ).length;
    const adRevenueInr = Math.round(
      approvedTeamTxs
        .filter((t) => t.activity_type === 'advertising_revenue_verified')
        .reduce((s, t) => s + Number((t as any).net_revenue_amount || 0), 0)
    );

    let establishedGood = 0;
    let provisionalCount = 0;
    let reviewNeeded = 0;
    for (const p of teamProfiles) {
      const b = getPublicTrustBadge(trustState, p.user_id);
      const rec = trustState.records[p.user_id];
      if (b.is_provisional) provisionalCount += 1;
      else if ((rec?.total_trust_score ?? 0) >= 70) establishedGood += 1;
      else reviewNeeded += 1;
    }

    const franNat = queryLeaderboard(leaderboardState, ledgerState, trustState, {
      category_id: 'national_top_franchise_owners',
      timeframe: 'monthly',
      period_id: curPeriod.id,
      geo: { geo_level: 'national' },
      now,
    });
    const franState = scopeState
      ? queryLeaderboard(leaderboardState, ledgerState, trustState, {
          category_id: 'state_top_media_partners',
          timeframe: 'monthly',
          period_id: curPeriod.id,
          geo: { geo_level: 'state', state: scopeState },
          now,
        })
      : null;
    const teamBoard = queryLeaderboard(leaderboardState, ledgerState, trustState, {
      category_id: 'national_top_reporters',
      timeframe: 'monthly',
      period_id: curPeriod.id,
      geo: scopeDistrict && scopeState
        ? { geo_level: 'district', state: scopeState, district: scopeDistrict }
        : scopeState
        ? { geo_level: 'state', state: scopeState }
        : { geo_level: 'national' },
      now,
    });

    const franchisePerformanceScore = Math.min(
      100,
      Math.round(
        (verifiedNewsCount > 0 ? 35 : 0) +
          (adRevenueInr > 0 ? 25 : 0) +
          (teamProfiles.length > 0 ? Math.min(20, teamProfiles.length * 4) : 0) +
          (establishedGood > 0 ? 20 : provisionalCount > 0 ? 8 : 0)
      )
    );

    res.json({
      period_id: curPeriod.id,
      has_live_data: teamProfiles.length > 0 || approvedTeamTxs.length > 0,
      scope_label: scopeDistrict ? `${scopeDistrict}, ${scopeState}` : scopeState || 'All Territories',
      franchise_performance_score: franchisePerformanceScore,
      monthly_points: monthlyPoints,
      current_rank: franNat.entries.find((e) => e.user_id === uid)?.rank ?? null,
      state_rank: franState?.entries.find((e) => e.user_id === uid)?.rank ?? null,
      district_rank: teamBoard.entries.find((e) => e.user_id === uid)?.rank ?? null,
      active_team_members: teamProfiles.length,
      verified_news_contributions: verifiedNewsCount,
      ad_revenue_inr: adRevenueInr,
      team_trust_indicators: {
        verified_strong: establishedGood,
        provisional: provisionalCount,
        needs_review: reviewNeeded,
      },
      monthly_targets: [
        { id: 'news', label: 'Verified News Reports', current: verifiedNewsCount, target: 20 },
        { id: 'points', label: 'Monthly Performance Points', current: monthlyPoints, target: 500 },
        { id: 'revenue', label: 'Verified Ad Revenue (INR)', current: adRevenueInr, target: 25000 },
        { id: 'team', label: 'Active Trained Members', current: teamProfiles.length, target: 10 },
      ],
      team_leaderboard: teamBoard.entries.slice(0, 8),
    });
  });

  app.get(
    '/api/analytics/admin-overview',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (_req: AuthedRequest, res: Response) => {
      const now = new Date();
      const curPeriod = ensureMonthlyPeriod(leaderboardState, now);
      const monthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

      const profiles = Object.values(leaderboardState.profiles);
      const approvedMonthTxs = Object.values(ledgerState.transactions).filter(
        (t) => t.status === 'approved' && String(t.created_at).startsWith(monthPrefix)
      );

      const stateAgg = new Map<string, { state: string; points: number; contributors: Set<string> }>();
      const distAgg = new Map<string, { district: string; state: string; points: number; contributors: Set<string> }>();

      for (const tx of approvedMonthTxs) {
        const p = leaderboardState.profiles[tx.user_id];
        if (!p) continue;
        const stKey = p.state || 'Unassigned';
        const stEntry = stateAgg.get(stKey) || { state: stKey, points: 0, contributors: new Set<string>() };
        stEntry.points += tx.points_awarded;
        stEntry.contributors.add(tx.user_id);
        stateAgg.set(stKey, stEntry);

        if (p.district) {
          const dKey = `${p.district}__${stKey}`;
          const dEntry = distAgg.get(dKey) || { district: p.district, state: stKey, points: 0, contributors: new Set<string>() };
          dEntry.points += tx.points_awarded;
          dEntry.contributors.add(tx.user_id);
          distAgg.set(dKey, dEntry);
        }
      }

      const trustBands = {
        excellent: 0,
        very_good: 0,
        good: 0,
        needs_improvement: 0,
        review_required: 0,
        provisional: 0,
      };
      const allTrustIds = new Set([...profiles.map((p) => p.user_id), ...Object.keys(trustState.records)]);
      for (const uid of allTrustIds) {
        const b = getPublicTrustBadge(trustState, uid);
        const sc = trustState.records[uid]?.total_trust_score ?? 0;
        if (b.is_provisional) trustBands.provisional += 1;
        else if (sc >= 90) trustBands.excellent += 1;
        else if (sc >= 80) trustBands.very_good += 1;
        else if (sc >= 70) trustBands.good += 1;
        else if (sc >= 60) trustBands.needs_improvement += 1;
        else trustBands.review_required += 1;
      }

      const topReporters = queryLeaderboard(leaderboardState, ledgerState, trustState, {
        category_id: 'national_top_reporters',
        timeframe: 'monthly',
        period_id: curPeriod.id,
        now,
      });
      const topFranchise = queryLeaderboard(leaderboardState, ledgerState, trustState, {
        category_id: 'national_top_franchise_owners',
        timeframe: 'monthly',
        period_id: curPeriod.id,
        now,
      });

      const reportersCount = profiles.filter((p) => p.role_bucket === 'reporter').length;
      const freelancersCount = profiles.filter((p) => p.role_bucket === 'freelancer').length;
      const franchiseCount = profiles.filter((p) => p.role_bucket === 'franchise_owner' || p.role_bucket === 'state_partner').length;
      const showcase = getPublicRewardsShowcase(rewardsState);

      res.json({
        period_id: curPeriod.id,
        has_live_data: profiles.length > 0 || approvedMonthTxs.length > 0,
        national_leaderboard: topReporters.entries.slice(0, 10),
        state_comparison: Array.from(stateAgg.values())
          .map((s) => ({ state: s.state, points: Math.round(s.points * 100) / 100, contributors: s.contributors.size }))
          .sort((a, b) => b.points - a.points)
          .slice(0, 10),
        district_comparison: Array.from(distAgg.values())
          .map((d) => ({ district: d.district, state: d.state, points: Math.round(d.points * 100) / 100, contributors: d.contributors.size }))
          .sort((a, b) => b.points - a.points)
          .slice(0, 10),
        franchise_analytics: {
          total_franchise_partners: franchiseCount,
          top_franchises: topFranchise.entries.slice(0, 5),
        },
        reporter_analytics: {
          total_reporters: reportersCount,
          total_freelancers: freelancersCount,
          total_month_points: Math.round(approvedMonthTxs.reduce((s, t) => s + t.points_awarded, 0) * 100) / 100,
          verified_activities_this_month: approvedMonthTxs.length,
        },
        trust_overview: trustBands,
        monthly_winners: showcase.winners.slice(0, 8),
        reward_programmes_count: showcase.programmes.length,
      });
    }
  );

  // ---------------------------------------------------------------------------
  // Future With Us (Careers & Job Applications) Routes
  // ---------------------------------------------------------------------------
  app.get('/api/careers/jobs', (_req: Request, res: Response) => {
    const openJobs = careersState.jobs.filter((j) => j.isOpen);
    res.json({
      jobs: openJobs,
      departments: CAREER_DEPARTMENT_META,
      totalOpenings: openJobs.reduce((sum, j) => sum + Math.max(0, j.openingsCount || 1), 0),
      notificationEmail: careersState.notificationEmail,
    });
  });

  app.post('/api/careers/apply', async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const jobId = sanitizeText(body.jobId, 80);
    const job = careersState.jobs.find((j) => j.id === jobId && j.isOpen);
    if (!job) {
      res.status(400).json({ error: 'INVALID_JOB', message: 'Selected job opening is not available.' });
      return;
    }

    const applicantName = sanitizeText(body.applicantName, 120);
    const applicantEmail = sanitizeText(body.applicantEmail, 160).toLowerCase();
    const applicantPhone = sanitizeText(body.applicantPhone, 30);
    const state = sanitizeText(body.state, 80);
    const district = sanitizeText(body.district, 80);
    const blockOrCity = sanitizeText(body.blockOrCity, 100);
    const portfolioOrResumeUrl = sanitizeText(body.portfolioOrResumeUrl, 300);

    if (applicantName.length < 2) {
      res.status(400).json({ error: 'INVALID_NAME', message: 'Please enter your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applicantEmail)) {
      res.status(400).json({ error: 'INVALID_EMAIL', message: 'Please enter a valid email address.' });
      return;
    }
    if (applicantPhone.replace(/\D/g, '').length < 8) {
      res.status(400).json({ error: 'INVALID_PHONE', message: 'Please enter a valid mobile number.' });
      return;
    }
    if (!state || !district) {
      res.status(400).json({ error: 'INVALID_LOCATION', message: 'Please select state and district.' });
      return;
    }
    if (portfolioOrResumeUrl && !isSafeExternalUrl(portfolioOrResumeUrl)) {
      res.status(400).json({ error: 'INVALID_URL', message: 'Resume/portfolio link must start with http:// or https://.' });
      return;
    }

    const now = new Date().toISOString();
    const year = new Date().getFullYear();
    const seq = String(careersState.applications.length + 1).padStart(4, '0');
    const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
    const referenceNo = `VN-APP-${year}-${seq}-${rand}`;

    const application: CareerJobApplication = {
      id: `app-${Date.now()}-${rand.toLowerCase()}`,
      referenceNo,
      jobId: job.id,
      jobCode: job.code,
      jobTitleHi: job.titleHi,
      jobTitleEn: job.titleEn,
      department: job.department,
      applicantName,
      applicantEmail,
      applicantPhone,
      state,
      district,
      blockOrCity,
      experienceYears: sanitizeText(body.experienceYears, 60),
      currentRole: sanitizeText(body.currentRole, 120),
      expectedCompensation: sanitizeText(body.expectedCompensation, 100),
      portfolioOrResumeUrl,
      coverNote: sanitizeText(body.coverNote, 2000),
      languages: sanitizeText(body.languages, 150),
      availability: sanitizeText(body.availability, 80),
      status: 'new',
      submittedAt: now,
      updatedAt: now,
      notificationTargetEmail: careersState.notificationEmail,
      emailDispatchMode: 'logged_for_admin',
    };

    application.emailDispatchMode = await sendCareerEmailIfConfigured(application);
    careersState.applications.unshift(application);
    saveCareersState(careersState);

    res.status(201).json({
      application,
      referenceNo: application.referenceNo,
      emailDispatchMode: application.emailDispatchMode,
      notificationTargetEmail: application.notificationTargetEmail,
    });
  });

  app.get(
    '/api/careers/admin/overview',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (_req: AuthedRequest, res: Response) => {
      const counts = {
        totalApps: careersState.applications.length,
        newApps: careersState.applications.filter((a) => a.status === 'new').length,
        shortlisted: careersState.applications.filter((a) => a.status === 'shortlisted').length,
        interview: careersState.applications.filter((a) => a.status === 'interview').length,
        hired: careersState.applications.filter((a) => a.status === 'hired').length,
        openJobs: careersState.jobs.filter((j) => j.isOpen).length,
      };
      res.json({
        jobs: careersState.jobs,
        applications: careersState.applications,
        counts,
        notificationEmail: careersState.notificationEmail,
        emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
      });
    }
  );

  app.post(
    '/api/careers/admin/jobs',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const titleHi = sanitizeText(body.titleHi, 140);
      const titleEn = sanitizeText(body.titleEn, 140) || titleHi;
      if (titleHi.length < 3) {
        res.status(400).json({ error: 'INVALID_TITLE', message: 'Job title is required.' });
        return;
      }
      const allowedDepts: CareerDepartment[] = [
        'editorial',
        'field-network',
        'revenue-growth',
        'video-multimedia',
        'technology',
      ];
      const allowedModes: CareerWorkMode[] = ['Remote', 'Hybrid', 'Field', 'On-Site'];
      const allowedTypes: CareerEmploymentType[] = [
        'Full-Time',
        'Freelance',
        'Commission + Retainer',
        'Part-Time',
        'Internship',
      ];
      const department = allowedDepts.includes(body.department as CareerDepartment)
        ? (body.department as CareerDepartment)
        : 'field-network';
      const workMode = allowedModes.includes(body.workMode as CareerWorkMode)
        ? (body.workMode as CareerWorkMode)
        : 'Remote';
      const employmentType = allowedTypes.includes(body.employmentType as CareerEmploymentType)
        ? (body.employmentType as CareerEmploymentType)
        : 'Full-Time';

      const toLines = (raw: unknown) =>
        typeof raw === 'string'
          ? raw
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 12)
          : Array.isArray(raw)
          ? raw
              .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
              .map((s) => s.trim().slice(0, 240))
              .slice(0, 12)
          : [];

      const now = new Date().toISOString();
      const job: CareerJobOpening = {
        id: `job-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        code: `VN-JB-${String(careersState.jobs.length + 1).padStart(2, '0')}`,
        titleHi,
        titleEn,
        department,
        workMode,
        employmentType,
        location: sanitizeText(body.location, 140) || 'अखिल भारतीय / रिमोट',
        openingsCount: Math.max(1, Math.min(5000, Number(body.openingsCount) || 1)),
        compensation: sanitizeText(body.compensation, 160) || 'चर्चा / अनुभव के अनुसार',
        experience: sanitizeText(body.experience, 80) || '0–3 वर्ष',
        summaryHi: sanitizeText(body.summaryHi, 500) || titleHi,
        summaryEn: sanitizeText(body.summaryEn, 500) || titleEn,
        whyNeededHi:
          sanitizeText(body.whyNeededHi, 400) ||
          'Vartenora नेटवर्क के विस्तार और बेहतर गुणवत्ता संचालन हेतु यह पद आवश्यक है।',
        responsibilities: toLines(body.responsibilities),
        requirements: toLines(body.requirements),
        growthPath: sanitizeText(body.growthPath, 140) || 'टीम लीड / क्षेत्रीय प्रमुख',
        isFeatured: Boolean(body.isFeatured),
        isOpen: true,
        createdAt: now,
        createdBy: req.actor?.uid || 'admin',
      };

      careersState.jobs.unshift(job);
      saveCareersState(careersState);
      res.status(201).json({ job });
    }
  );

  app.patch(
    '/api/careers/admin/jobs/:id',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      const job = careersState.jobs.find((j) => j.id === req.params.id);
      if (!job) {
        res.status(404).json({ error: 'JOB_NOT_FOUND' });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      if (typeof body.isOpen === 'boolean') job.isOpen = body.isOpen;
      if (typeof body.openingsCount === 'number' && Number.isFinite(body.openingsCount)) {
        job.openingsCount = Math.max(1, Math.min(5000, Math.round(body.openingsCount)));
      }
      if (typeof body.isFeatured === 'boolean') job.isFeatured = body.isFeatured;
      saveCareersState(careersState);
      res.json({ job });
    }
  );

  app.patch(
    '/api/careers/admin/applications/:id',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      const appRecord = careersState.applications.find((a) => a.id === req.params.id);
      if (!appRecord) {
        res.status(404).json({ error: 'APPLICATION_NOT_FOUND' });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const allowedStatuses: JobApplicationStatus[] = ['new', 'shortlisted', 'interview', 'hired', 'rejected'];
      if (allowedStatuses.includes(body.status as JobApplicationStatus)) {
        appRecord.status = body.status as JobApplicationStatus;
      }
      if (typeof body.hrNote === 'string') {
        appRecord.hrNote = sanitizeText(body.hrNote, 1000);
      }
      appRecord.updatedAt = new Date().toISOString();
      saveCareersState(careersState);
      res.json({ application: appRecord });
    }
  );

  app.patch(
    '/api/careers/admin/settings',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      const email = sanitizeText((req.body as Record<string, unknown>)?.notificationEmail, 160).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'INVALID_EMAIL', message: 'Valid notification email is required.' });
        return;
      }
      careersState.notificationEmail = email;
      saveCareersState(careersState);
      res.json({ notificationEmail: careersState.notificationEmail });
    }
  );

  // ---------------------------------------------------------------------------
  // Multi-Role Authorization API (/api/auth/*) — Separated Identity/Profile/AuthZ
  // ---------------------------------------------------------------------------
  app.get('/api/auth/roles/catalog', (_req: Request, res: Response) => {
    res.json({ roles: Object.values(MULTI_ROLE_DEFINITIONS) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const actor = req.actor!;
    const synced = syncOrRegisterUser(authzState, {
      uid: actor.uid,
      email: `${actor.uid}@verified.local`,
      isExistingLegacyUser: false,
    });
    if (synced.isNew) saveAuthzState(authzState);
    const claimsInfo = buildCompactCustomClaims(authzState, actor.uid);
    res.json({
      identity: synced.identity,
      profile: synced.profile,
      activeRoles: synced.roles,
      roleAssignments: getActiveRoleAssignments(authzState, actor.uid),
      effectivePermissions: [...getEffectivePermissions(authzState, actor.uid)],
      customClaimsPreview: claimsInfo.claims,
      customClaimsBytes: claimsInfo.byteLength,
      customClaimsSyncEnabled: process.env.ENABLE_CUSTOM_CLAIMS === 'true',
    });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const actor = req.actor!;
      syncOrRegisterUser(authzState, {
        uid: actor.uid,
        email: `${actor.uid}@verified.local`,
        isExistingLegacyUser: false,
      });
      const updated = updateOwnProfile(authzState, actor.uid, (req.body || {}) as Record<string, unknown>);
      saveAuthzState(authzState);
      res.json({ profile: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PROFILE_UPDATE_FAILED';
      res.status(mapEngineErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/auth/roles/request', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const actor = req.actor!;
      syncOrRegisterUser(authzState, {
        uid: actor.uid,
        email: `${actor.uid}@verified.local`,
        isExistingLegacyUser: false,
      });
      const { roleKey, scope, reason } = (req.body || {}) as {
        roleKey: MultiRoleKey;
        scope?: Record<string, unknown>;
        reason?: string;
      };
      if (typeof roleKey !== 'string' || !(roleKey in MULTI_ROLE_DEFINITIONS)) {
        res.status(400).json({ error: 'INVALID_ROLE' });
        return;
      }
      const assignment = requestAdditionalRole(authzState, actor.uid, roleKey, scope as any, reason);
      saveAuthzState(authzState);
      res.status(201).json({ assignment });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ROLE_REQUEST_FAILED';
      res.status(mapEngineErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/auth/roles/approve', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const actor = req.actor!;
      syncOrRegisterUser(authzState, {
        uid: actor.uid,
        email: `${actor.uid}@verified.local`,
        isExistingLegacyUser: false,
      });
      const { targetUid, roleKey, scope, reason } = (req.body || {}) as {
        targetUid: string;
        roleKey: MultiRoleKey;
        scope?: Record<string, unknown>;
        reason?: string;
      };
      if (!isSafeId(targetUid) || typeof roleKey !== 'string' || !(roleKey in MULTI_ROLE_DEFINITIONS)) {
        res.status(400).json({ error: 'INVALID_APPROVAL_INPUT' });
        return;
      }
      const result = approveRoleAssignment(authzState, actor.uid, targetUid, roleKey, scope as any, reason);
      saveAuthzState(authzState);
      res.json({
        ...result,
        activeRoles: getActiveRoles(authzState, targetUid),
        refreshRequired: true,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ROLE_APPROVAL_FAILED';
      res.status(mapEngineErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/auth/roles/revoke', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const actor = req.actor!;
      syncOrRegisterUser(authzState, {
        uid: actor.uid,
        email: `${actor.uid}@verified.local`,
        isExistingLegacyUser: false,
      });
      const { targetUid, roleKey, reason } = (req.body || {}) as {
        targetUid: string;
        roleKey: MultiRoleKey;
        reason?: string;
      };
      if (!isSafeId(targetUid) || typeof roleKey !== 'string' || !(roleKey in MULTI_ROLE_DEFINITIONS)) {
        res.status(400).json({ error: 'INVALID_REVOKE_INPUT' });
        return;
      }
      const result = revokeRoleAssignment(authzState, actor.uid, targetUid, roleKey, reason || '');
      saveAuthzState(authzState);
      res.json({
        ...result,
        activeRoles: getActiveRoles(authzState, targetUid),
        refreshRequired: true,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ROLE_REVOKE_FAILED';
      res.status(mapEngineErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/auth/users/:uid/status', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const actor = req.actor!;
      syncOrRegisterUser(authzState, {
        uid: actor.uid,
        email: `${actor.uid}@verified.local`,
        isExistingLegacyUser: false,
      });
      const targetUid = getParamString(req.params.uid);
      if (!isSafeId(targetUid)) {
        res.status(400).json({ error: 'INVALID_TARGET_UID' });
        return;
      }
      const { status, reason } = (req.body || {}) as { status: 'active' | 'inactive' | 'suspended'; reason?: string };
      if (!['active', 'inactive', 'suspended'].includes(status)) {
        res.status(400).json({ error: 'INVALID_STATUS' });
        return;
      }
      const identity = setAccountStatus(authzState, actor.uid, targetUid, status, reason || '');
      saveAuthzState(authzState);
      res.json({ identity, refreshRequired: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'STATUS_UPDATE_FAILED';
      res.status(mapEngineErrorStatus(msg)).json({ error: msg });
    }
  });

  app.get('/api/auth/audit-logs', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const actor = req.actor!;
      syncOrRegisterUser(authzState, {
        uid: actor.uid,
        email: `${actor.uid}@verified.local`,
        isExistingLegacyUser: false,
      });
      const logs = queryAuthAuditLogs(authzState, actor.uid);
      res.json({ logs });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AUDIT_READ_FAILED';
      res.status(mapEngineErrorStatus(msg)).json({ error: msg });
    }
  });

  app.get('/api/auth/roles/assignments', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const actor = req.actor!;
      syncOrRegisterUser(authzState, {
        uid: actor.uid,
        email: `${actor.uid}@verified.local`,
        isExistingLegacyUser: false,
      });
      const status = typeof req.query.status === 'string' ? req.query.status : 'all';
      const result = listRoleAssignmentsForAdmin(authzState, actor.uid, status);
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ASSIGNMENTS_READ_FAILED';
      res.status(mapEngineErrorStatus(msg)).json({ error: msg });
    }
  });

  // ---------------------------------------------------------------------------
  // Freelance Work Marketplace Routes (Simulated payment ledger ONLY)
  // ---------------------------------------------------------------------------
  const toMarketplaceActor = (req: AuthedRequest): MarketplaceActor => {
    const actor = req.actor!;
    const headerName = sanitizeText(req.header('x-actor-name'), 120);
    const bodyName = sanitizeText((req.body as Record<string, unknown> | undefined)?.displayName, 120);
    const profileName = authzState.profiles[actor.uid]?.name;
    return {
      uid: actor.uid,
      role: actor.role,
      displayName: profileName || bodyName || headerName || undefined,
    };
  };

  const resolveOptionalActor = async (req: Request): Promise<MarketplaceActor | null> => {
    const internalHeader = req.header('x-internal-secret');
    if (verifyInternalSecret(internalHeader)) {
      return { uid: 'system_webhook', role: 'super_admin', displayName: 'System' };
    }
    const authHeader = req.header('authorization') || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;
    if (!token.startsWith('vpt.')) {
      const verifiedFirebase = await verifyFirebaseIdToken(token);
      if (verifiedFirebase && verifiedFirebase.status === 'active') {
        const profileName = authzState.profiles[verifiedFirebase.uid]?.name;
        return { uid: verifiedFirebase.uid, role: verifiedFirebase.role, displayName: profileName || undefined };
      }
      return null;
    }
    const verified = verifyPreviewToken(token);
    if (verified && (!IS_PROD || process.env.ALLOW_PREVIEW_AUTH === 'true')) {
      const profileName = authzState.profiles[verified.uid]?.name;
      return { uid: verified.uid, role: verified.role, displayName: profileName || undefined };
    }
    return null;
  };

  app.get('/api/marketplace/categories', (_req: Request, res: Response) => {
    res.json({
      categories: WORK_CATEGORIES,
      statusLabels: WORK_STATUS_LABELS,
      simulatedPaymentsOnly: true,
    });
  });

  app.get('/api/marketplace/works', (req: Request, res: Response) => {
    const minRupees = req.query.minBudget ? Number(req.query.minBudget) : undefined;
    const maxRupees = req.query.maxBudget ? Number(req.query.maxBudget) : undefined;
    const result = listPublicWorks(marketplaceState, {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      stateId: typeof req.query.stateId === 'string' ? req.query.stateId : undefined,
      workMode: typeof req.query.workMode === 'string' ? req.query.workMode : undefined,
      includeStatus: typeof req.query.status === 'string' ? req.query.status : undefined,
      minBudgetPaise: minRupees && Number.isFinite(minRupees) && minRupees > 0 ? Math.round(minRupees * 100) : undefined,
      maxBudgetPaise: maxRupees && Number.isFinite(maxRupees) && maxRupees > 0 ? Math.round(maxRupees * 100) : undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 6,
    });
    res.json({ ...result, simulatedPaymentsOnly: true });
  });

  app.get('/api/marketplace/works/:id', async (req: Request, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const actor = await resolveOptionalActor(req);
      const detail = getWorkDetailForActor(marketplaceState, workId, actor);
      res.json({ ...detail, simulatedPaymentsOnly: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WORK_LOAD_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.get('/api/marketplace/my/dashboard', requireAuth, (req: AuthedRequest, res: Response) => {
    const actor = req.actor!;
    const admin = actor.role === 'admin' || actor.role === 'super_admin';

    const clientWorks = Object.values(marketplaceState.works)
      .filter((w) => w.clientUid === actor.uid)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const clientApplications = Object.values(marketplaceState.applications)
      .filter((a) => a.clientUid === actor.uid)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const myApplications = Object.values(marketplaceState.applications)
      .filter((a) => a.applicantUid === actor.uid)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const assignedWorks = Object.values(marketplaceState.works)
      .filter((w) => w.assignedFreelancerUid === actor.uid)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const adminDisputes = admin
      ? Object.values(marketplaceState.disputes).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      : [];

    const adminPendingPayments = admin
      ? Object.values(marketplaceState.works)
          .filter((w) => w.status === 'PAYMENT_PROCESSING' || w.status === 'COMPLETED')
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      : [];

    res.json({
      clientWorks,
      clientApplications,
      myApplications,
      assignedWorks,
      adminDisputes,
      adminPendingPayments,
      simulatedPaymentsOnly: true,
    });
  });

  app.post('/api/marketplace/works', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const actor = toMarketplaceActor(req);
      const body = (req.body || {}) as Record<string, unknown>;
      const minPaise = body.budgetMinPaise !== undefined ? Number(body.budgetMinPaise) : Number(body.budgetMinRupees) * 100;
      const maxPaise = body.budgetMaxPaise !== undefined ? Number(body.budgetMaxPaise) : Number(body.budgetMaxRupees) * 100;
      const skills = Array.isArray(body.skillsRequired)
        ? body.skillsRequired.map((s) => String(s))
        : typeof body.skillsRequired === 'string'
        ? body.skillsRequired.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
      const work = createWorkPost(marketplaceState, actor, {
        title: String(body.title || ''),
        description: String(body.description || ''),
        category: String(body.category || '') as WorkCategoryId,
        workMode: String(body.workMode || 'remote') as WorkMode,
        stateId: String(body.stateId || 'all_india'),
        districtName: String(body.districtName || 'Remote / Pan-India'),
        skillsRequired: skills,
        budgetMinPaise: minPaise,
        budgetMaxPaise: maxPaise,
        deadlineDate: String(body.deadlineDate || ''),
        initialStatus: (body.initialStatus as 'DRAFT' | 'PUBLISHED' | 'APPLICATIONS_OPEN') || 'APPLICATIONS_OPEN',
      });
      saveMarketplaceState(marketplaceState);
      res.status(201).json({ work });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'CREATE_WORK_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/publish', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const nextStatus = ((req.body as Record<string, unknown> | undefined)?.status || 'APPLICATIONS_OPEN') as
        | 'PUBLISHED'
        | 'APPLICATIONS_OPEN';
      const work = transitionWorkPostPublishStatus(marketplaceState, toMarketplaceActor(req), workId, nextStatus);
      saveMarketplaceState(marketplaceState);
      res.json({ work });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PUBLISH_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/apply', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const quotedPaise = body.quotedAmountPaise !== undefined
        ? Number(body.quotedAmountPaise)
        : Number(body.quotedAmountRupees) * 100;
      const application = applyForWork(marketplaceState, toMarketplaceActor(req), workId, {
        coverLetter: String(body.coverLetter || ''),
        quotedAmountPaise: quotedPaise,
        estimatedDays: Number(body.estimatedDays),
        portfolioUrl: body.portfolioUrl ? String(body.portfolioUrl) : undefined,
      });
      saveMarketplaceState(marketplaceState);
      res.status(201).json({ application });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'APPLY_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/applications/:appId/shortlist', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      const appId = getParamString(req.params.appId);
      if (!isSafeId(workId) || !isSafeId(appId)) {
        res.status(400).json({ error: 'INVALID_ID' });
        return;
      }
      const note = typeof (req.body as Record<string, unknown> | undefined)?.clientNote === 'string'
        ? String((req.body as Record<string, unknown>).clientNote)
        : undefined;
      const application = shortlistApplicant(marketplaceState, toMarketplaceActor(req), workId, appId, note);
      saveMarketplaceState(marketplaceState);
      res.json({ application });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SHORTLIST_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/applications/:appId/assign', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      const appId = getParamString(req.params.appId);
      if (!isSafeId(workId) || !isSafeId(appId)) {
        res.status(400).json({ error: 'INVALID_ID' });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const overridePaise = body.agreedAmountPaise !== undefined && body.agreedAmountPaise !== ''
        ? Number(body.agreedAmountPaise)
        : body.agreedAmountRupees !== undefined && body.agreedAmountRupees !== ''
        ? Number(body.agreedAmountRupees) * 100
        : undefined;
      const work = assignFreelancer(marketplaceState, toMarketplaceActor(req), workId, appId, overridePaise);
      saveMarketplaceState(marketplaceState);
      res.json({ work });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ASSIGN_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/start', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const work = startAssignedWork(marketplaceState, toMarketplaceActor(req), workId);
      saveMarketplaceState(marketplaceState);
      res.json({ work });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'START_WORK_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/deliverables', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const result = submitDeliverable(marketplaceState, toMarketplaceActor(req), workId, {
        summary: String(body.summary || ''),
        externalUrl: body.externalUrl ? String(body.externalUrl) : undefined,
        files: body.files,
      });
      saveMarketplaceState(marketplaceState);
      res.status(201).json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'DELIVERABLE_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/revision', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const note = String(((req.body || {}) as Record<string, unknown>).note || '');
      const work = requestRevision(marketplaceState, toMarketplaceActor(req), workId, note);
      saveMarketplaceState(marketplaceState);
      res.json({ work });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'REVISION_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/review', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const decision = body.decision === 'reject' ? 'reject' : 'accept';
      const work = acceptOrRejectWork(
        marketplaceState,
        toMarketplaceActor(req),
        workId,
        decision,
        body.note ? String(body.note) : undefined
      );
      saveMarketplaceState(marketplaceState);
      res.json({ work });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'REVIEW_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/status', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const targetStatus = String(((req.body || {}) as Record<string, unknown>).targetStatus || '') as
        | 'COMPLETED'
        | 'PAYMENT_PROCESSING'
        | 'PAID';
      if (!['COMPLETED', 'PAYMENT_PROCESSING', 'PAID'].includes(targetStatus)) {
        res.status(400).json({ error: 'INVALID_STATUS', message: 'Invalid target status.' });
        return;
      }
      const work = advanceCompletionAndSimulatedPayment(marketplaceState, toMarketplaceActor(req), workId, targetStatus);
      saveMarketplaceState(marketplaceState);
      res.json({ work, simulatedPaymentsOnly: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'STATUS_UPDATE_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/payment-revision', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const proposedPaise = body.proposedAmountPaise !== undefined
        ? Number(body.proposedAmountPaise)
        : Number(body.proposedAmountRupees) * 100;
      const work = requestAgreedAmountChange(
        marketplaceState,
        toMarketplaceActor(req),
        workId,
        proposedPaise,
        String(body.reason || '')
      );
      saveMarketplaceState(marketplaceState);
      res.status(201).json({ work });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PAYMENT_REVISION_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/payment-revision/:revId/respond', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      const revId = getParamString(req.params.revId);
      if (!isSafeId(workId) || !isSafeId(revId)) {
        res.status(400).json({ error: 'INVALID_ID' });
        return;
      }
      const decision = ((req.body || {}) as Record<string, unknown>).decision === 'accept' ? 'accept' : 'reject';
      const work = respondToAgreedAmountChange(marketplaceState, toMarketplaceActor(req), workId, revId, decision);
      saveMarketplaceState(marketplaceState);
      res.json({ work });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PAYMENT_REVISION_RESPONSE_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/marketplace/works/:id/disputes', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const result = raiseDispute(
        marketplaceState,
        toMarketplaceActor(req),
        workId,
        String(body.reason || ''),
        body.evidenceUrl ? String(body.evidenceUrl) : undefined
      );
      saveMarketplaceState(marketplaceState);
      res.status(201).json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'DISPUTE_CREATE_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post(
    '/api/marketplace/disputes/:disputeId/resolve',
    requireAuth,
    requireRoles(['admin', 'super_admin']),
    (req: AuthedRequest, res: Response) => {
      try {
        const disputeId = getParamString(req.params.disputeId);
        if (!isSafeId(disputeId)) {
          res.status(400).json({ error: 'INVALID_DISPUTE_ID' });
          return;
        }
        const body = (req.body || {}) as Record<string, unknown>;
        const outcome = String(body.outcome || 'resolved_split') as
          | 'resolved_client'
          | 'resolved_freelancer'
          | 'resolved_split';
        if (!['resolved_client', 'resolved_freelancer', 'resolved_split'].includes(outcome)) {
          res.status(400).json({ error: 'INVALID_OUTCOME' });
          return;
        }
        const result = resolveDispute(
          marketplaceState,
          toMarketplaceActor(req),
          disputeId,
          outcome,
          String(body.resolutionNote || '')
        );
        saveMarketplaceState(marketplaceState);
        res.json(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'DISPUTE_RESOLVE_FAILED';
        res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.post('/api/marketplace/works/:id/feedback', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const workId = getParamString(req.params.id);
      if (!isSafeId(workId)) {
        res.status(400).json({ error: 'INVALID_WORK_ID' });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const feedback = submitWorkFeedback(
        marketplaceState,
        toMarketplaceActor(req),
        workId,
        Number(body.rating),
        String(body.comment || '')
      );
      saveMarketplaceState(marketplaceState);
      res.status(201).json({ feedback });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'FEEDBACK_FAILED';
      res.status(mapMarketplaceErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  // =========================================================================
  // SEPARATED EARNINGS LEDGER (Append-Only, No Escrow/Wallet, No Raw Creds)
  // =========================================================================
  const hasFinancePrivilege = (req: AuthedRequest): boolean => {
    const actor = req.actor;
    if (!actor) return false;
    if (actor.role === 'admin' || actor.role === 'super_admin') return true;
    return getActiveRoles(authzState, actor.uid).includes('finance_operator');
  };

  const toEarningsActor = (req: AuthedRequest): EarningsActor => {
    const actor = req.actor!;
    if (actor.role === 'admin' || actor.role === 'super_admin') {
      return { uid: actor.uid, role: actor.role };
    }
    if (getActiveRoles(authzState, actor.uid).includes('finance_operator')) {
      return { uid: actor.uid, role: 'finance_operator' };
    }
    return { uid: actor.uid, role: actor.role };
  };

  const requireFinanceAdmin = (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!hasFinancePrivilege(req)) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Only finance operators or administrators can perform this earnings operation.',
      });
      return;
    }
    next();
  };

  const rejectForbiddenCredentials = (req: Request, res: Response, next: NextFunction): void => {
    try {
      assertNoForbiddenPaymentCredentials(req.body);
      next();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'FORBIDDEN_CREDENTIAL_FIELD';
      res.status(400).json({ error: msg, message: msg });
    }
  };

  app.get('/api/earnings/meta', (_req: Request, res: Response) => {
    res.json({
      platformFeeBps: earningsState.platformFeeBps,
      noEscrowWalletNotice: NO_ESCROW_WALLET_NOTICE,
      appendOnlyLedger: true,
      separateFromPointsAndTrust: true,
    });
  });

  app.get('/api/earnings/my', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const actor = toEarningsActor(req);
      const list = listEarningsForActor(earningsState, actor, {
        page: req.query.page !== undefined ? Number(req.query.page) : 1,
        limit: req.query.limit !== undefined ? Number(req.query.limit) : 10,
        scope: 'own',
      });
      const recordIds = new Set(list.items.map((r) => r.id));
      res.json({
        ...list,
        transactions: earningsState.transactions.filter((t) => t.payeeUid === actor.uid && (recordIds.size === 0 || recordIds.has(t.recordId))),
        disputes: Object.values(earningsState.disputes).filter((d) => d.payeeUid === actor.uid),
        noEscrowWalletNotice: NO_ESCROW_WALLET_NOTICE,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'EARNINGS_READ_FAILED';
      res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.get('/api/earnings/records', requireAuth, requireFinanceAdmin, (req: AuthedRequest, res: Response) => {
    try {
      const actor = toEarningsActor(req);
      const list = listEarningsForActor(earningsState, actor, {
        page: req.query.page !== undefined ? Number(req.query.page) : 1,
        limit: req.query.limit !== undefined ? Number(req.query.limit) : 20,
        scope: 'all',
      });
      res.json({ ...list, noEscrowWalletNotice: NO_ESCROW_WALLET_NOTICE });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'EARNINGS_LIST_FAILED';
      res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.get('/api/earnings/records/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const recordId = getParamString(req.params.id);
      if (!isSafeId(recordId)) {
        res.status(400).json({ error: 'INVALID_RECORD_ID' });
        return;
      }
      const detail = getEarningsRecordForActor(earningsState, toEarningsActor(req), recordId);
      saveEarningsState(earningsState);
      res.json({ ...detail, noEscrowWalletNotice: NO_ESCROW_WALLET_NOTICE });
    } catch (err) {
      saveEarningsState(earningsState);
      const msg = err instanceof Error ? err.message : 'EARNINGS_READ_FAILED';
      res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
    }
  });

  app.post(
    '/api/earnings/records',
    requireAuth,
    rejectForbiddenCredentials,
    requireFinanceAdmin,
    (req: AuthedRequest, res: Response) => {
      try {
        const body = (req.body || {}) as Record<string, unknown>;
        const record = createEarningsRecord(earningsState, toEarningsActor(req), {
          idempotencyKey: String(body.idempotencyKey || ''),
          payeeUid: String(body.payeeUid || ''),
          workId: String(body.workId || ''),
          workTitle: String(body.workTitle || ''),
          agreedAmountPaise: Number(body.agreedAmountPaise),
          platformFeeBps: body.platformFeeBps !== undefined ? Number(body.platformFeeBps) : undefined,
          isTestData: Boolean(body.isTestData),
        });
        saveEarningsState(earningsState);
        res.status(201).json({ record, noEscrowWalletNotice: NO_ESCROW_WALLET_NOTICE });
      } catch (err) {
        saveEarningsState(earningsState);
        const msg = err instanceof Error ? err.message : 'EARNINGS_CREATE_FAILED';
        res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.post(
    '/api/earnings/records/:id/approve',
    requireAuth,
    rejectForbiddenCredentials,
    requireFinanceAdmin,
    (req: AuthedRequest, res: Response) => {
      try {
        const recordId = getParamString(req.params.id);
        if (!isSafeId(recordId)) {
          res.status(400).json({ error: 'INVALID_RECORD_ID' });
          return;
        }
        const body = (req.body || {}) as Record<string, unknown>;
        const record = approveEarningsPayable(
          earningsState,
          toEarningsActor(req),
          recordId,
          String(body.idempotencyKey || '')
        );
        saveEarningsState(earningsState);
        res.json({ record });
      } catch (err) {
        saveEarningsState(earningsState);
        const msg = err instanceof Error ? err.message : 'EARNINGS_APPROVE_FAILED';
        res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.post(
    '/api/earnings/records/:id/processing',
    requireAuth,
    rejectForbiddenCredentials,
    requireFinanceAdmin,
    (req: AuthedRequest, res: Response) => {
      try {
        const recordId = getParamString(req.params.id);
        if (!isSafeId(recordId)) {
          res.status(400).json({ error: 'INVALID_RECORD_ID' });
          return;
        }
        const body = (req.body || {}) as Record<string, unknown>;
        const record = markEarningsProcessing(
          earningsState,
          toEarningsActor(req),
          recordId,
          String(body.idempotencyKey || '')
        );
        saveEarningsState(earningsState);
        res.json({ record });
      } catch (err) {
        saveEarningsState(earningsState);
        const msg = err instanceof Error ? err.message : 'EARNINGS_PROCESSING_FAILED';
        res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.post(
    '/api/earnings/records/:id/mark-paid',
    requireAuth,
    rejectForbiddenCredentials,
    requireFinanceAdmin,
    (req: AuthedRequest, res: Response) => {
      try {
        const recordId = getParamString(req.params.id);
        if (!isSafeId(recordId)) {
          res.status(400).json({ error: 'INVALID_RECORD_ID' });
          return;
        }
        const body = (req.body || {}) as Record<string, unknown>;
        const record = markEarningsPaid(
          earningsState,
          toEarningsActor(req),
          recordId,
          String(body.txReference || ''),
          String(body.idempotencyKey || '')
        );
        saveEarningsState(earningsState);
        res.json({ record });
      } catch (err) {
        saveEarningsState(earningsState);
        const msg = err instanceof Error ? err.message : 'EARNINGS_MARK_PAID_FAILED';
        res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.post(
    '/api/earnings/records/:id/refund',
    requireAuth,
    rejectForbiddenCredentials,
    requireFinanceAdmin,
    (req: AuthedRequest, res: Response) => {
      try {
        const recordId = getParamString(req.params.id);
        if (!isSafeId(recordId)) {
          res.status(400).json({ error: 'INVALID_RECORD_ID' });
          return;
        }
        const body = (req.body || {}) as Record<string, unknown>;
        const record = recordEarningsRefund(
          earningsState,
          toEarningsActor(req),
          recordId,
          Number(body.refundAmountPaise),
          String(body.reason || ''),
          String(body.idempotencyKey || ''),
          typeof body.referenceCode === 'string' ? body.referenceCode : undefined
        );
        saveEarningsState(earningsState);
        res.json({ record });
      } catch (err) {
        saveEarningsState(earningsState);
        const msg = err instanceof Error ? err.message : 'EARNINGS_REFUND_FAILED';
        res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.post(
    '/api/earnings/records/:id/adjustment',
    requireAuth,
    rejectForbiddenCredentials,
    requireFinanceAdmin,
    (req: AuthedRequest, res: Response) => {
      try {
        const recordId = getParamString(req.params.id);
        if (!isSafeId(recordId)) {
          res.status(400).json({ error: 'INVALID_RECORD_ID' });
          return;
        }
        const body = (req.body || {}) as Record<string, unknown>;
        const record = recordEarningsAdjustment(
          earningsState,
          toEarningsActor(req),
          recordId,
          Number(body.deltaPaise),
          String(body.reason || ''),
          String(body.idempotencyKey || '')
        );
        saveEarningsState(earningsState);
        res.json({ record });
      } catch (err) {
        saveEarningsState(earningsState);
        const msg = err instanceof Error ? err.message : 'EARNINGS_ADJUSTMENT_FAILED';
        res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.post(
    '/api/earnings/records/:id/disputes',
    requireAuth,
    rejectForbiddenCredentials,
    (req: AuthedRequest, res: Response) => {
      try {
        const recordId = getParamString(req.params.id);
        if (!isSafeId(recordId)) {
          res.status(400).json({ error: 'INVALID_RECORD_ID' });
          return;
        }
        const body = (req.body || {}) as Record<string, unknown>;
        const dispute = openEarningsDispute(
          earningsState,
          toEarningsActor(req),
          recordId,
          String(body.reason || ''),
          typeof body.evidenceUrl === 'string' ? body.evidenceUrl : undefined
        );
        saveEarningsState(earningsState);
        res.status(201).json({ dispute });
      } catch (err) {
        saveEarningsState(earningsState);
        const msg = err instanceof Error ? err.message : 'EARNINGS_DISPUTE_FAILED';
        res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.post(
    '/api/earnings/disputes/:disputeId/resolve',
    requireAuth,
    rejectForbiddenCredentials,
    requireFinanceAdmin,
    (req: AuthedRequest, res: Response) => {
      try {
        const disputeId = getParamString(req.params.disputeId);
        if (!isSafeId(disputeId)) {
          res.status(400).json({ error: 'INVALID_DISPUTE_ID' });
          return;
        }
        const body = (req.body || {}) as Record<string, unknown>;
        const allowedOutcomes = new Set(['resolved_payee', 'resolved_platform', 'resolved_partial']);
        const outcome = String(body.outcome || '');
        if (!allowedOutcomes.has(outcome)) {
          res.status(400).json({ error: 'INVALID_OUTCOME' });
          return;
        }
        const result = resolveEarningsDispute(
          earningsState,
          toEarningsActor(req),
          disputeId,
          outcome as 'resolved_payee' | 'resolved_platform' | 'resolved_partial',
          String(body.resolutionNote || '')
        );
        saveEarningsState(earningsState);
        res.json(result);
      } catch (err) {
        saveEarningsState(earningsState);
        const msg = err instanceof Error ? err.message : 'EARNINGS_DISPUTE_RESOLVE_FAILED';
        res.status(mapEarningsErrorStatus(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.get('/api/earnings/audit-logs', requireAuth, requireFinanceAdmin, (req: AuthedRequest, res: Response) => {
    const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 50));
    const logs = [...earningsState.auditLogs].reverse().slice(0, limit);
    res.json({ logs, total: earningsState.auditLogs.length });
  });

  // =========================================================================
  // INTEGRATED ECOSYSTEM API (/api/ecosystem/*)
  // Businesses • Farmers • Skills/Certs • Intelligence • Passport • Disputes
  // Unified Search • Editorial Newsroom Assist
  // =========================================================================
  const ecosystemState = loadEcosystemState();
  const toEcoActor = (req: AuthedRequest) => ({
    uid: req.actor!.uid,
    role: req.actor!.role,
    displayName: typeof req.headers['x-actor-name'] === 'string'
      ? req.headers['x-actor-name'].slice(0, 120)
      : req.actor!.uid,
  });
  const mapEcoErr = (msg: string): number => {
    if (msg.startsWith('FORBIDDEN') || msg === 'SELF_REVIEW_FORBIDDEN') return 403;
    if (msg.endsWith('NOT_FOUND')) return 404;
    return 400;
  };

  // Unified Search (public, paginated, zero PII)
  app.get('/api/ecosystem/search', (req: Request, res: Response) => {
    const result = unifiedEcosystemSearch(ecosystemState, {
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
      type: typeof req.query.type === 'string' ? req.query.type : undefined,
      stateId: typeof req.query.stateId === 'string' ? req.query.stateId : undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
    });
    res.json(result);
  });

  // Businesses
  app.get('/api/ecosystem/businesses', (req: Request, res: Response) => {
    res.json(
      listBusinesses(ecosystemState, {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        stateId: typeof req.query.stateId === 'string' ? req.query.stateId : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        verifiedOnly: req.query.verifiedOnly === 'true',
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 12,
      })
    );
  });

  app.post('/api/ecosystem/businesses', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const business = createBusinessProfile(ecosystemState, toEcoActor(req), (req.body || {}) as Record<string, unknown>);
      saveEcosystemState(ecosystemState);
      res.status(201).json({ business });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'BUSINESS_CREATE_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/ecosystem/businesses/:id/products', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const product = addBusinessProduct(
        ecosystemState,
        toEcoActor(req),
        getParamString(req.params.id),
        (req.body || {}) as Record<string, unknown>
      );
      saveEcosystemState(ecosystemState);
      res.status(201).json({ product });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PRODUCT_CREATE_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/ecosystem/businesses/:id/verification', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const status = String(req.body?.status || 'pending');
      if (!['pending', 'verified', 'unverified'].includes(status)) {
        res.status(400).json({ error: 'INVALID_STATUS' });
        return;
      }
      const business = setBusinessVerification(
        ecosystemState,
        toEcoActor(req),
        getParamString(req.params.id),
        status as 'pending' | 'verified' | 'unverified'
      );
      saveEcosystemState(ecosystemState);
      res.json({ business });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'VERIFICATION_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/ecosystem/businesses/:id/reviews', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const review = addBusinessReview(
        ecosystemState,
        toEcoActor(req),
        getParamString(req.params.id),
        Number(req.body?.rating),
        String(req.body?.comment || '')
      );
      saveEcosystemState(ecosystemState);
      res.status(201).json({ review });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'REVIEW_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/ecosystem/inquiries', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const targetType = req.body?.targetType === 'farm_product' ? 'farm_product' : 'business';
      const inquiry = createInquiry(
        ecosystemState,
        toEcoActor(req),
        targetType,
        String(req.body?.targetId || ''),
        String(req.body?.message || '')
      );
      saveEcosystemState(ecosystemState);
      res.status(201).json({ inquiry });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'INQUIRY_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  // Farmers & Mandi
  app.get('/api/ecosystem/farmers/products', (req: Request, res: Response) => {
    res.json(
      listFarmerProducts(ecosystemState, {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        stateId: typeof req.query.stateId === 'string' ? req.query.stateId : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 12,
      })
    );
  });

  app.post('/api/ecosystem/farmers/products', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const product = createFarmerProduct(ecosystemState, toEcoActor(req), (req.body || {}) as Record<string, unknown>);
      saveEcosystemState(ecosystemState);
      res.status(201).json({ product });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'FARM_PRODUCT_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/ecosystem/farmers/service-requests', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const requestItem = createAgriServiceRequest(
        ecosystemState,
        toEcoActor(req),
        (req.body || {}) as Record<string, unknown>
      );
      saveEcosystemState(ecosystemState);
      res.status(201).json({ request: requestItem });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SERVICE_REQUEST_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.get('/api/ecosystem/farmers/market-prices', (_req: Request, res: Response) => {
    res.json({
      items: ecosystemState.marketPrices,
      disclaimer: 'Market prices are informational only with date & source attribution. No prices or buyers are guaranteed.',
    });
  });

  // Skills & Certificates
  app.get('/api/ecosystem/courses', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    let uid: string | null = null;
    if (authHeader.startsWith('Bearer ')) {
      try {
        const verified = verifyPreviewToken(authHeader.slice(7));
        if (verified) uid = verified.uid;
      } catch {
        uid = null;
      }
    }
    const items = Object.values(ecosystemState.courses).map((c) => ({
      ...c,
      enrollment: uid ? ecosystemState.enrollments[`${c.id}_${uid}`] || null : null,
    }));
    res.json({ items });
  });

  app.post('/api/ecosystem/courses/:courseId/enroll', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const enrollment = enrollInCourse(ecosystemState, toEcoActor(req), getParamString(req.params.courseId));
      saveEcosystemState(ecosystemState);
      res.status(201).json({ enrollment });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ENROLL_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post(
    '/api/ecosystem/courses/:courseId/modules/:moduleId/complete',
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      try {
        const result = completeCourseModule(
          ecosystemState,
          toEcoActor(req),
          getParamString(req.params.courseId),
          getParamString(req.params.moduleId)
        );
        saveEcosystemState(ecosystemState);
        res.json(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'MODULE_COMPLETE_FAILED';
        res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.get('/api/ecosystem/certificates/verify/:code', (req: Request, res: Response) => {
    res.json(verifySkillCertificate(ecosystemState, getParamString(req.params.code)));
  });

  // National Opportunity Intelligence (privacy threshold >= 5)
  app.get('/api/ecosystem/intelligence', (req: Request, res: Response) => {
    const works = Object.values(marketplaceState.works || {});
    const byState: Record<string, number> = {};
    let openGigsCount = 0;
    let completedGigsCount = 0;
    for (const w of works) {
      if (['PUBLISHED', 'APPLICATIONS_OPEN'].includes(w.status)) openGigsCount += 1;
      if (['COMPLETED', 'PAYMENT_PROCESSING', 'PAID'].includes(w.status)) completedGigsCount += 1;
      if (w.stateId) byState[w.stateId] = (byState[w.stateId] || 0) + 1;
    }
    res.json(
      computeOpportunityIntelligence(
        ecosystemState,
        { openGigsCount, completedGigsCount, byState },
        typeof req.query.stateId === 'string' && req.query.stateId ? req.query.stateId : undefined
      )
    );
  });

  // Verified Reputation Passport
  app.get('/api/ecosystem/passport/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const p = ecosystemState.passports[req.actor!.uid] || null;
    const certs = Object.values(ecosystemState.certificates).filter((c) => c.holderUid === req.actor!.uid);
    res.json({ passport: p, certificates: certs });
  });

  app.put('/api/ecosystem/passport/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const passport = upsertPassport(ecosystemState, toEcoActor(req), (req.body || {}) as Record<string, unknown>);
    saveEcosystemState(ecosystemState);
    res.json({ passport });
  });

  app.get('/api/ecosystem/passport/:handle', (req: Request, res: Response) => {
    const works = Object.values(marketplaceState.works || {});
    const pub = getPublicPassportByHandle(ecosystemState, getParamString(req.params.handle), (uid) =>
      works.filter(
        (w) =>
          w.assignedFreelancerUid === uid &&
          ['COMPLETED', 'PAYMENT_PROCESSING', 'PAID'].includes(w.status)
      ).length
    );
    if (!pub) {
      res.status(404).json({ error: 'PASSPORT_NOT_FOUND' });
      return;
    }
    res.json({ passport: pub });
  });

  // Unified Dispute Desk
  app.get('/api/ecosystem/disputes', requireAuth, (req: AuthedRequest, res: Response) => {
    const actor = toEcoActor(req);
    const isReviewer = ['admin', 'super_admin', 'national_admin', 'editor'].includes(actor.role);
    const items = Object.values(ecosystemState.disputes)
      .filter((d) => isReviewer || d.complainantUid === actor.uid)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ items });
  });

  app.post('/api/ecosystem/disputes', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const ticket = openSupportDispute(ecosystemState, toEcoActor(req), (req.body || {}) as Record<string, unknown>);
      saveEcosystemState(ecosystemState);
      res.status(201).json({ ticket });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'DISPUTE_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/ecosystem/disputes/:id/decision', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const nextStatus = String(req.body?.nextStatus || 'DECISION_ISSUED');
      if (!['UNDER_REVIEW', 'DECISION_ISSUED', 'CLOSED'].includes(nextStatus)) {
        res.status(400).json({ error: 'INVALID_STATUS' });
        return;
      }
      const ticket = decideSupportDispute(
        ecosystemState,
        toEcoActor(req),
        getParamString(req.params.id),
        String(req.body?.decisionNote || ''),
        nextStatus as 'UNDER_REVIEW' | 'DECISION_ISSUED' | 'CLOSED'
      );
      saveEcosystemState(ecosystemState);
      res.json({ ticket });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'DECISION_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/ecosystem/disputes/:id/appeal', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const ticket = appealSupportDispute(
        ecosystemState,
        toEcoActor(req),
        getParamString(req.params.id),
        String(req.body?.appealNote || '')
      );
      saveEcosystemState(ecosystemState);
      res.json({ ticket });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'APPEAL_FAILED';
      res.status(mapEcoErr(msg)).json({ error: msg, message: msg });
    }
  });

  // Deterministic Editorial Newsroom Assistant (human approval mandatory)
  app.post('/api/ecosystem/newsroom-assist', requireAuth, (req: AuthedRequest, res: Response) => {
    const allowed = new Set(['reporter', 'correspondent', 'editor', 'admin', 'super_admin', 'national_admin']);
    if (!allowed.has(req.actor!.role)) {
      res.status(403).json({ error: 'FORBIDDEN_EDITORIAL_ROLE' });
      return;
    }
    const result = runNewsroomAssist({
      title: String(req.body?.title || ''),
      body: String(req.body?.body || ''),
      existingTitles: Array.isArray(req.body?.existingTitles) ? req.body.existingTitles : [],
    });
    res.json(result);
  });

  // ---------------------------------------------------------------------------
  // Phase 3: AI Newsroom Command Desk & Journalism Assistant Routes (Additive)
  // ---------------------------------------------------------------------------
  const newsroomStore = loadNewsroomStore();
  const NEWSROOM_STAFF_ROLES = new Set([
    'reporter',
    'correspondent',
    'editor',
    'admin',
    'super_admin',
    'national_admin',
  ]);
  const mapNewsroomErr = (msg: string) => {
    if (msg === 'EDITOR_APPROVAL_REQUIRED') return 403;
    if (msg === 'STORY_NOT_FOUND') return 404;
    if (msg === 'MEDIA_TOO_LARGE_MAX_15MB') return 413;
    if (msg === 'TRANSCRIPTION_MODEL_UNAVAILABLE') return 503;
    return 400;
  };
  const requireNewsroomStaff = (req: AuthedRequest, res: Response): boolean => {
    if (!req.actor || !NEWSROOM_STAFF_ROLES.has(req.actor.role)) {
      res.status(403).json({
        error: 'FORBIDDEN_NEWSROOM_ROLE',
        message: 'Only authorized newsroom reporters, editors, and admins may access the AI Newsroom.',
      });
      return false;
    }
    return true;
  };

  app.get('/api/newsroom/desk', requireAuth, (req: AuthedRequest, res: Response) => {
    if (!requireNewsroomStaff(req, res)) return;
    const stories = Object.values(newsroomStore.stories).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    const stageCounts: Record<string, number> = {};
    for (const s of stories) stageCounts[s.stage] = (stageCounts[s.stage] || 0) + 1;
    res.json({
      stories,
      calendarEvents: newsroomStore.calendarEvents,
      languages: SUPPORTED_INDIAN_LANGUAGES,
      stageCounts,
      canApproveOrPublish: ALLOWED_EDITOR_APPROVAL_ROLES.has(req.actor!.role),
      updatedAt: newsroomStore.updatedAt,
    });
  });

  app.post('/api/newsroom/stories', requireAuth, (req: AuthedRequest, res: Response) => {
    if (!requireNewsroomStaff(req, res)) return;
    try {
      const displayName = req.header('x-actor-name') || req.actor!.role;
      const story = createStorySubmission(
        newsroomStore,
        { uid: req.actor!.uid, role: req.actor!.role, displayName },
        (req.body || {}) as Record<string, unknown>
      );
      saveNewsroomStore(newsroomStore);
      res.status(201).json({ story });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'STORY_CREATE_FAILED';
      res.status(mapNewsroomErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/newsroom/stories/:id/transition', requireAuth, (req: AuthedRequest, res: Response) => {
    if (!requireNewsroomStaff(req, res)) return;
    try {
      const validStages = new Set<EditorialStage>([
        'submission',
        'ai_assist',
        'editor_review',
        'fact_check',
        'revision',
        'approved',
        'published',
      ]);
      const nextStage = String(req.body?.nextStage || '') as EditorialStage;
      if (!validStages.has(nextStage)) {
        res.status(400).json({ error: 'INVALID_STAGE' });
        return;
      }
      const displayName = req.header('x-actor-name') || req.actor!.role;
      const story = transitionStoryStage(
        newsroomStore,
        { uid: req.actor!.uid, role: req.actor!.role, displayName },
        getParamString(req.params.id),
        nextStage,
        String(req.body?.note || ''),
        {
          editedTitle: req.body?.editedTitle,
          editedBody: req.body?.editedBody,
          factCheckStatus: req.body?.factCheckStatus,
          unverifiedFlags: req.body?.unverifiedFlags,
          isSponsored: req.body?.isSponsored,
          sponsorLabel: req.body?.sponsorLabel,
          sourceMode: req.body?.sourceMode,
        }
      );
      saveNewsroomStore(newsroomStore);
      res.json({ story });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'TRANSITION_FAILED';
      res.status(mapNewsroomErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/newsroom/stories/:id/correction', requireAuth, (req: AuthedRequest, res: Response) => {
    if (!requireNewsroomStaff(req, res)) return;
    try {
      const displayName = req.header('x-actor-name') || req.actor!.role;
      const story = addPostPublicationCorrection(
        newsroomStore,
        { uid: req.actor!.uid, role: req.actor!.role, displayName },
        getParamString(req.params.id),
        String(req.body?.correctionText || ''),
        String(req.body?.reason || '')
      );
      saveNewsroomStore(newsroomStore);
      res.json({ story });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'CORRECTION_FAILED';
      res.status(mapNewsroomErr(msg)).json({ error: msg, message: msg });
    }
  });

  app.post('/api/newsroom/assist', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (!requireNewsroomStaff(req, res)) return;
    try {
      const validTasks = new Set<NewsroomTask>([
        'full_review',
        'headlines',
        'summary',
        'translate',
        'grammar',
        'script',
        'social_captions',
        'video_description',
        'source_verify',
        'fact_check',
        'categorize',
      ]);
      const rawTask = String(req.body?.task || 'full_review') as NewsroomTask;
      const task: NewsroomTask = validTasks.has(rawTask) ? rawTask : 'full_review';
      const result = await runAiNewsroomTask({
        store: newsroomStore,
        task,
        title: String(req.body?.title || ''),
        body: String(req.body?.body || ''),
        targetLanguage: typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage : 'en',
        sources: Array.isArray(req.body?.sources) ? req.body.sources : [],
        excludeStoryId: typeof req.body?.excludeStoryId === 'string' ? req.body.excludeStoryId : undefined,
        extraArchiveItems: Array.isArray(req.body?.extraArchiveItems) ? req.body.extraArchiveItems : [],
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'NEWSROOM_ASSIST_FAILED';
      res.status(500).json({ error: msg, message: msg });
    }
  });

  app.post(
    '/api/newsroom/transcribe',
    requireAuth,
    (req: AuthedRequest, res: Response, next: NextFunction) => {
      if (!requireNewsroomStaff(req, res)) return;
      next();
    },
    express.json({ limit: '22mb' }),
    async (req: AuthedRequest, res: Response) => {
      try {
        const modeRaw = String(req.body?.mode || 'audio');
        const mode = (['audio', 'video', 'interview'].includes(modeRaw) ? modeRaw : 'audio') as
          | 'audio'
          | 'video'
          | 'interview';
        const result = await transcribeNewsroomMedia({
          base64Data: String(req.body?.base64Data || ''),
          mimeType: String(req.body?.mimeType || ''),
          mode,
          languageHint: typeof req.body?.languageHint === 'string' ? req.body.languageHint : 'Hindi/English',
        });
        res.json(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'TRANSCRIPTION_FAILED';
        res.status(mapNewsroomErr(msg)).json({ error: msg, message: msg });
      }
    }
  );

  app.post('/api/newsroom/duplicates', requireAuth, (req: AuthedRequest, res: Response) => {
    if (!requireNewsroomStaff(req, res)) return;
    const result = detectDuplicatesAndSimilar(
      newsroomStore,
      String(req.body?.title || ''),
      String(req.body?.body || ''),
      typeof req.body?.excludeStoryId === 'string' ? req.body.excludeStoryId : undefined,
      Array.isArray(req.body?.extraArchiveItems) ? req.body.extraArchiveItems : []
    );
    res.json(result);
  });

  app.get('/api/newsroom/archive', requireAuth, (req: AuthedRequest, res: Response) => {
    if (!requireNewsroomStaff(req, res)) return;
    res.json(
      searchEditorialArchive(newsroomStore, {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        deskId: typeof req.query.deskId === 'string' ? req.query.deskId : undefined,
        stage: typeof req.query.stage === 'string' ? req.query.stage : undefined,
        language: typeof req.query.language === 'string' ? req.query.language : undefined,
        sponsoredOnly: req.query.sponsoredOnly === 'true',
        limit: Number(req.query.limit || 25),
      })
    );
  });

  // ---------------------------------------------------------------------------
  // Opportunity Graph & Unified Notification Center Routes (Additive)
  // ---------------------------------------------------------------------------
  const opportunityPrefsState = loadOpportunityPrefs();
  const notificationHubState = loadNotificationHubState();

  app.get('/api/opportunities/recommendations', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const stateIdFilter = typeof req.query.stateId === 'string' ? req.query.stateId : undefined;
      const limit = Number(req.query.limit || 18);
      const includeDismissed = req.query.includeDismissed === 'true';
      const result = computeUserRecommendations({
        uid: req.actor!.uid,
        ecosystem: ecosystemState,
        marketplace: marketplaceState,
        prefsStore: opportunityPrefsState,
        stateIdFilter,
        limit: Number.isFinite(limit) ? limit : 18,
        includeDismissed,
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OPPORTUNITY_MATCH_FAILED';
      res.status(500).json({ error: msg, message: msg });
    }
  });

  app.post('/api/opportunities/feedback', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const itemKey = String(req.body?.itemKey || '');
      const action = String(req.body?.action || '') as 'save' | 'unsave' | 'dismiss' | 'restore';
      if (!itemKey || !['save', 'unsave', 'dismiss', 'restore'].includes(action)) {
        res.status(400).json({ error: 'INVALID_FEEDBACK_INPUT' });
        return;
      }
      const preferences = recordOpportunityFeedback(opportunityPrefsState, req.actor!.uid, itemKey, action);
      saveOpportunityPrefs(opportunityPrefsState);
      res.json({ preferences });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'FEEDBACK_FAILED';
      res.status(400).json({ error: msg, message: msg });
    }
  });

  app.get('/api/opportunities/gaps', (req: Request, res: Response) => {
    const stateIdFilter = typeof req.query.stateId === 'string' ? req.query.stateId : undefined;
    res.json(
      computeRegionalOpportunityGaps({
        ecosystem: ecosystemState,
        marketplace: marketplaceState,
        stateIdFilter,
      })
    );
  });

  // ---------------------------------------------------------------------------
  // Phase 2: National Opportunity Intelligence System v2 Routes (Additive)
  // ---------------------------------------------------------------------------
  const intelligenceSnapshotsState = loadIntelligenceSnapshots();
  // Seed initial current-period snapshot strictly from real runtime counts if empty
  if (Object.keys(intelligenceSnapshotsState.snapshots).length === 0) {
    recomputeAndStoreSnapshot(intelligenceSnapshotsState, ecosystemState, marketplaceState);
    saveIntelligenceSnapshots(intelligenceSnapshotsState);
  }

  const resolveIntelOptionalActor = async (req: Request): Promise<ScoringActor | null> => {
    try {
      const authHeader = req.header('authorization') || '';
      if (!authHeader.startsWith('Bearer ')) return null;
      const token = authHeader.slice(7).trim();
      if (!token) return null;
      if (!token.startsWith('vpt.')) {
        const verifiedFirebase = await verifyFirebaseIdToken(token);
        if (verifiedFirebase && verifiedFirebase.status === 'active') {
          return { uid: verifiedFirebase.uid, role: verifiedFirebase.role };
        }
        return null;
      }
      if (!IS_PROD || process.env.ALLOW_PREVIEW_AUTH === 'true') {
        const verified = verifyPreviewToken(token);
        if (verified) return { uid: verified.uid, role: verified.role };
      }
      return null;
    } catch {
      return null;
    }
  };

  const VALID_GEO_LEVELS = new Set<GeoLevel>(['national', 'state', 'district', 'block', 'village_ward']);
  const REGIONAL_ROLES = new Set([
    'super_admin',
    'admin',
    'national_admin',
    'editor',
    'correspondent',
    'reporter',
    'state_team',
    'district_team',
    'block_coordinator',
    'ward_coordinator',
  ]);
  const ADMIN_INTEL_ROLES = new Set(['super_admin', 'admin', 'national_admin']);

  app.get('/api/intelligence/dashboard', async (req: Request, res: Response) => {
    try {
      const rawLevel = String(req.query.level || 'national') as GeoLevel;
      const level: GeoLevel = VALID_GEO_LEVELS.has(rawLevel) ? rawLevel : 'national';
      const optionalActor = await resolveIntelOptionalActor(req);
      const allowPrivilegedDrilldown = Boolean(optionalActor && REGIONAL_ROLES.has(optionalActor.role));
      const allowSuppressedDiagnostics = Boolean(optionalActor && ADMIN_INTEL_ROLES.has(optionalActor.role));
      const stateId = typeof req.query.stateId === 'string' && req.query.stateId ? req.query.stateId : undefined;
      const includeRaw = typeof req.query.include === 'string' ? req.query.include : '';
      const includeParts = new Set(includeRaw.split(',').map((s) => s.trim()).filter(Boolean));

      const payload: Record<string, unknown> = computeIntelligenceDashboard({
        ecosystem: ecosystemState,
        marketplace: marketplaceState,
        snapshots: intelligenceSnapshotsState,
        level,
        stateId,
        districtName:
          typeof req.query.districtName === 'string' && req.query.districtName ? req.query.districtName : undefined,
        blockName: typeof req.query.blockName === 'string' && req.query.blockName ? req.query.blockName : undefined,
        category: typeof req.query.category === 'string' && req.query.category ? req.query.category : undefined,
        periodId:
          typeof req.query.periodId === 'string' && req.query.periodId
            ? req.query.periodId
            : getCurrentPeriodId(),
        allowPrivilegedDrilldown,
        allowSuppressedDiagnostics,
      });

      if (includeParts.has('scenarios')) {
        payload.scenariosBundle = computeIntelligenceScenarios({
          ecosystem: ecosystemState,
          marketplace: marketplaceState,
          stateIdFilter: stateId,
        });
      }
      if (includeParts.has('growth')) {
        payload.growthBundle = computeGrowthReport(intelligenceSnapshotsState, stateId);
      }

      if (!optionalActor) {
        res.setHeader('Cache-Control', 'public, max-age=15');
      } else {
        res.setHeader('Cache-Control', 'private, max-age=10');
      }
      res.json(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'INTELLIGENCE_DASHBOARD_FAILED';
      res.status(500).json({ error: msg, message: msg });
    }
  });

  app.get('/api/intelligence/scenarios', (req: Request, res: Response) => {
    try {
      const stateIdFilter =
        typeof req.query.stateId === 'string' && req.query.stateId ? req.query.stateId : undefined;
      res.json(
        computeIntelligenceScenarios({
          ecosystem: ecosystemState,
          marketplace: marketplaceState,
          stateIdFilter,
        })
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'INTELLIGENCE_SCENARIOS_FAILED';
      res.status(500).json({ error: msg, message: msg });
    }
  });

  app.get('/api/intelligence/growth-report', (req: Request, res: Response) => {
    try {
      const stateIdFilter =
        typeof req.query.stateId === 'string' && req.query.stateId ? req.query.stateId : undefined;
      const report = computeGrowthReport(intelligenceSnapshotsState, stateIdFilter);
      if (req.query.format === 'csv') {
        const csv = growthReportToCsv(report);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="vartenora-opportunity-growth-${report.stateId}.csv"`
        );
        res.send(csv);
        return;
      }
      res.json(report);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'GROWTH_REPORT_FAILED';
      res.status(500).json({ error: msg, message: msg });
    }
  });

  app.get('/api/intelligence/snapshots', (_req: Request, res: Response) => {
    const periods = Object.keys(intelligenceSnapshotsState.snapshots)
      .sort()
      .map((pid) => ({
        periodId: pid,
        computedAt: intelligenceSnapshotsState.snapshots[pid].computedAt,
        totalSampleSize: intelligenceSnapshotsState.snapshots[pid].totalSampleSize,
      }));
    res.json({ periods, updatedAt: intelligenceSnapshotsState.updatedAt });
  });

  app.post('/api/intelligence/recompute', requireAuth, (req: AuthedRequest, res: Response) => {
    if (!req.actor || !ADMIN_INTEL_ROLES.has(req.actor.role)) {
      res.status(403).json({
        error: 'FORBIDDEN_ADMIN_ONLY',
        message: 'Only National Admin / Super Admin can trigger snapshot recomputation.',
      });
      return;
    }
    const rawPeriod = typeof req.body?.periodId === 'string' ? req.body.periodId.trim() : '';
    const periodId = /^\d{4}-\d{2}$/.test(rawPeriod) ? rawPeriod : getCurrentPeriodId();
    const snapshot = recomputeAndStoreSnapshot(
      intelligenceSnapshotsState,
      ecosystemState,
      marketplaceState,
      periodId
    );
    saveIntelligenceSnapshots(intelligenceSnapshotsState);
    res.json({ ok: true, snapshot });
  });

  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
    const mod = typeof req.query.module === 'string' ? req.query.module : 'all';
    const unreadOnly = req.query.unreadOnly === 'true';
    const limit = Number(req.query.limit || 40);
    const result = listNotificationsForUser(notificationHubState, req.actor!.uid, {
      module: mod,
      unreadOnly,
      limit: Number.isFinite(limit) ? limit : 40,
    });
    if (result.seeded) saveNotificationHubState(notificationHubState);
    res.json({
      items: result.items,
      unreadCount: result.unreadCount,
      preferences: getNotificationPreferences(notificationHubState, req.actor!.uid),
    });
  });

  app.post('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const item = markNotificationRead(notificationHubState, req.actor!.uid, getParamString(req.params.id));
      saveNotificationHubState(notificationHubState);
      res.json({ item });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'NOTIFICATION_UPDATE_FAILED';
      res.status(msg.startsWith('FORBIDDEN') ? 403 : 404).json({ error: msg });
    }
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res: Response) => {
    const updatedCount = markAllNotificationsRead(notificationHubState, req.actor!.uid);
    saveNotificationHubState(notificationHubState);
    res.json({ updatedCount });
  });

  app.get('/api/notifications/preferences', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ preferences: getNotificationPreferences(notificationHubState, req.actor!.uid) });
  });

  app.put('/api/notifications/preferences', requireAuth, (req: AuthedRequest, res: Response) => {
    const preferences = updateNotificationPreferences(notificationHubState, req.actor!.uid, {
      preferredLanguage: req.body?.preferredLanguage,
      emailDigest: req.body?.emailDigest,
      mutedModules: req.body?.mutedModules,
    });
    saveNotificationHubState(notificationHubState);
    res.json({ preferences });
  });

  // Notify user on role approval/revocation asynchronously safely
  app.post('/api/notifications/role-event', requireAuth, (req: AuthedRequest, res: Response) => {
    const isAdmin = req.actor!.role === 'admin' || req.actor!.role === 'super_admin';
    if (!isAdmin) {
      res.status(403).json({ error: 'FORBIDDEN' });
      return;
    }
    const targetUid = String(req.body?.targetUid || '').trim();
    const roleLabel = String(req.body?.roleLabel || '').trim().slice(0, 80);
    const status = String(req.body?.status || '').trim();
    if (!isSafeId(targetUid) || !roleLabel) {
      res.status(400).json({ error: 'INVALID_INPUT' });
      return;
    }
    const item = pushUnifiedNotification(notificationHubState, {
      recipientUid: targetUid,
      module: 'roles',
      titleHi: status === 'approved' ? `भूमिका स्वीकृत: ${roleLabel}` : `भूमिका अपडेट: ${roleLabel}`,
      titleEn: status === 'approved' ? `Role Approved: ${roleLabel}` : `Role Updated: ${roleLabel}`,
      bodyHi: `आपकी बहु-भूमिका (${roleLabel}) की स्थिति अब '${status}' है।`,
      bodyEn: `Your role (${roleLabel}) status is now '${status}'.`,
      actionView: 'user-portal',
    });
    saveNotificationHubState(notificationHubState);
    res.status(201).json({ item });
  });

  // Dynamic XML sitemaps referenced by public/robots.txt
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = `${req.protocol}://${req.get('host') || 'vartenora.news'}`;
    const safeBase = baseUrl.replace(/[<>&'"]/g, '');
    const lastMod = new Date().toISOString().split('T')[0];
    const urls = [
      '/',
      '/classifieds',
      '/freelance',
      '/leaderboards',
      '/rewards',
      '/careers',
      '/entrepreneur-hub',
      '/markets',
      '/gallery',
      '/videos',
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url>\n    <loc>${safeBase}${u}</loc>\n    <lastmod>${lastMod}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>${u === '/' ? '1.0' : '0.8'}</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  app.get('/news-sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = `${req.protocol}://${req.get('host') || 'vartenora.news'}`;
    const safeBase = baseUrl.replace(/[<>&'"]/g, '');
    const pubDate = new Date().toISOString();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n  <url>\n    <loc>${safeBase}/</loc>\n    <news:news>\n      <news:publication>\n        <news:name>Vartenora News</news:name>\n        <news:language>hi</news:language>\n      </news:publication>\n      <news:publication_date>${pubDate}</news:publication_date>\n      <news:title>Vartenora News — राष्ट्रीय एवं प्रादेशिक ताज़ा समाचार</news:title>\n    </news:news>\n  </url>\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  // Unknown API route returns JSON 404 (never falls through to SPA HTML)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API_NOT_FOUND' });
  });

  // Return clean JSON errors for malformed JSON or oversized payloads on /api/*
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api')) {
      next(err);
      return;
    }
    const e = err as { type?: string; status?: number; message?: string };
    if (e?.type === 'entity.too.large' || e?.status === 413) {
      res.status(413).json({
        error: 'PAYLOAD_TOO_LARGE',
        message: 'अपलोड की गई फ़ाइल या अनुरोध बहुत बड़ा है। कृपया छोटी फ़ाइल चुनें।',
      });
      return;
    }
    if (e?.type === 'entity.parse.failed' || e instanceof SyntaxError) {
      res.status(400).json({
        error: 'INVALID_JSON_PAYLOAD',
        message: 'अनुरोध का JSON प्रारूप अमान्य है।',
      });
      return;
    }
    next(err);
  });

  // Serve bundled dist/ when available to prevent Vite dev-mode 67+ module bursts
  // from triggering preview proxy "Rate exceeded" (429) limits.
  // Set FORCE_VITE_DEV=true to explicitly mount Vite middleware instead.
  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const useBundledDist =
    IS_PROD || (process.env.FORCE_VITE_DEV !== 'true' && fs.existsSync(distIndexPath));

  if (!useBundledDist) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    if (!fs.existsSync(distIndexPath)) {
      console.error('Missing dist/index.html. Run "npm run build" before starting in production.');
      process.exit(1);
    }
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        immutable: true,
        maxAge: '1y',
      })
    );
    app.use(
      express.static(distDir, {
        maxAge: '1h',
        index: false,
      })
    );
    app.use((_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(distIndexPath);
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vartenora News Server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'prod' : 'dev'})`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
