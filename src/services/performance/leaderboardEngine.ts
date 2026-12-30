/**
 * Authoritative Dynamic Leaderboard Engine (Core Domain Logic)
 *
 * ZERO hardcoded sample rankings! All rankings are computed strictly on the backend
 * from verified Performance Point transactions, Trust Score records, and registered
 * public participant profiles.
 *
 * Role-Based Separation:
 *  - Each of the 13 categories enforces distinct allowed roles and eligible activities
 *    so reporters, freelancers, franchise owners, advertisers, and leaders are never
 *    ranked unfairly using identical scoring criteria.
 *
 * Ranking Order:
 *  1. Primary: Eligible period performance points (descending)
 *  2. Trust Score safeguard (eligibility gate, default >= 60 once non-provisional)
 *  3. Tie-breaker 1: Higher Trust Score (descending)
 *  4. Tie-breaker 2: Higher verified quality score (avg of Accuracy, Source Quality, Editorial Compliance)
 *  5. Tie-breaker 3: Consistent monthly activity (distinct active days with approved contributions)
 */

import {
  LeaderboardCategoryConfig,
  LeaderboardCategoryId,
  LeaderboardCorrectionRecord,
  LeaderboardDisplayRow,
  LeaderboardGeoFilterLevel,
  LeaderboardParticipantProfile,
  LeaderboardPeriodRecord,
  LeaderboardQueryResult,
  LeaderboardRoleBucket,
  LeaderboardSnapshot,
  LeaderboardTimeframe,
  PerformanceActivityType,
  PerformanceAuditAction,
  PerformanceAuditLog,
  PointTransactionStatus,
  TrustScoreLevel,
} from '../../types/performance';
import { PointsEngineStoreState } from './pointsEngine';
import {
  classifyTrustScore,
  TrustScoreStoreState,
} from './trustScoreEngine';

export const DEFAULT_MIN_TRUST_SCORE_GATE = 60;

const JOURNALISM_ACTIVITIES = [
  PerformanceActivityType.NEWS_ARTICLE_APPROVED,
  PerformanceActivityType.GROUND_REPORT_APPROVED,
  PerformanceActivityType.VIDEO_REPORT_APPROVED,
  PerformanceActivityType.DOCUMENTARY_APPROVED,
  PerformanceActivityType.PHOTO_STORY_APPROVED,
  PerformanceActivityType.FACT_CHECK_VERIFIED,
  PerformanceActivityType.PUBLIC_ISSUE_REPORT_APPROVED,
  PerformanceActivityType.FOLLOW_UP_REPORT_APPROVED,
];

const VIDEO_ACTIVITIES = [
  PerformanceActivityType.VIDEO_REPORT_APPROVED,
  PerformanceActivityType.DOCUMENTARY_APPROVED,
];

const ADVERTISING_ACTIVITIES = [
  PerformanceActivityType.ADVERTISING_REVENUE_VERIFIED,
  PerformanceActivityType.ADVERTISER_RENEWAL_SUCCESSFUL,
  PerformanceActivityType.ADVERTISING_CAMPAIGN_APPROVED,
];

const TEAM_ACTIVITIES = [
  PerformanceActivityType.TRAINING_COMPLETED_VERIFIED,
  PerformanceActivityType.MENTORSHIP_SUCCESSFUL,
  PerformanceActivityType.ACTIVE_TRAINED_MEMBER_DEVELOPED,
  PerformanceActivityType.TEAM_DEVELOPMENT_TARGET_COMPLETED,
];

const FRANCHISE_ACTIVITIES = [
  ...ADVERTISING_ACTIVITIES,
  ...TEAM_ACTIVITIES,
  PerformanceActivityType.COMMUNITY_CAMPAIGN_APPROVED,
  PerformanceActivityType.PUBLIC_ISSUE_RESOLUTION_VERIFIED,
  PerformanceActivityType.AWARENESS_INITIATIVE_COMPLETED,
];

const GRASSROOTS_ACTIVITIES = [
  ...JOURNALISM_ACTIVITIES,
  PerformanceActivityType.COMMUNITY_CAMPAIGN_APPROVED,
  PerformanceActivityType.PUBLIC_ISSUE_RESOLUTION_VERIFIED,
  PerformanceActivityType.AWARENESS_INITIATIVE_COMPLETED,
];

export const LEADERBOARD_CATEGORIES: ReadonlyArray<LeaderboardCategoryConfig> = [
  {
    id: 'national_top_reporters',
    title: 'National Top 10 Reporters',
    titleHi: 'राष्ट्रीय शीर्ष 10 रिपोर्टर',
    description: 'Verified journalism output by field reporters across India.',
    defaultGeoLevel: 'national',
    allowedRoles: ['reporter'],
    allowedActivityTypes: JOURNALISM_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: false,
    limit: 10,
  },
  {
    id: 'national_top_freelancers',
    title: 'National Top 10 Freelancers',
    titleHi: 'राष्ट्रीय शीर्ष 10 फ्रीलांसर',
    description: 'Top independent contributors evaluated strictly on approved stories and impact.',
    defaultGeoLevel: 'national',
    allowedRoles: ['freelancer'],
    allowedActivityTypes: GRASSROOTS_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: false,
    limit: 10,
  },
  {
    id: 'national_top_franchise_owners',
    title: 'National Top 10 Franchise Owners',
    titleHi: 'राष्ट्रीय शीर्ष 10 फ्रेंचाइज़ी संचालक',
    description: 'Ranked by verified collected revenue, team retention, and community impact.',
    defaultGeoLevel: 'national',
    allowedRoles: ['franchise_owner'],
    allowedActivityTypes: FRANCHISE_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: true,
    limit: 10,
  },
  {
    id: 'national_top_state_partners',
    title: 'National Top 10 State Partners',
    titleHi: 'राष्ट्रीय शीर्ष 10 राज्य साझेदार',
    description: 'State-level partner bureaus ranked on team development, revenue, and compliance.',
    defaultGeoLevel: 'national',
    allowedRoles: ['state_partner'],
    allowedActivityTypes: FRANCHISE_ACTIVITIES,
    minTrustScore: 65,
    requiresEstablishedTrust: false,
    showFranchiseLevel: true,
    limit: 10,
  },
  {
    id: 'state_top_media_partners',
    title: 'State Top 10 Media Partners',
    titleHi: 'राज्य शीर्ष 10 मीडिया पार्टनर',
    description: 'State-scoped partner studios evaluated separately from field reporters.',
    defaultGeoLevel: 'state',
    allowedRoles: ['media_partner', 'franchise_owner', 'state_partner'],
    allowedActivityTypes: FRANCHISE_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: true,
    limit: 10,
  },
  {
    id: 'district_top_reporters',
    title: 'District Top 10 Reporters',
    titleHi: 'जिला शीर्ष 10 रिपोर्टर',
    description: 'Verified district-level journalism leaders.',
    defaultGeoLevel: 'district',
    allowedRoles: ['reporter'],
    allowedActivityTypes: JOURNALISM_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: false,
    limit: 10,
  },
  {
    id: 'block_top_contributors',
    title: 'Block Top 10 Contributors',
    titleHi: 'ब्लॉक / तहसील शीर्ष 10 योगदानकर्ता',
    description: 'Top grassroots block-level journalism and civic contributors.',
    defaultGeoLevel: 'block',
    allowedRoles: ['reporter', 'freelancer'],
    allowedActivityTypes: GRASSROOTS_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: false,
    limit: 10,
  },
  {
    id: 'village_top_contributors',
    title: 'Village Top 10 Contributors',
    titleHi: 'ग्राम / वार्ड शीर्ष 10 योगदानकर्ता',
    description: 'Gram panchayat and ward-level local issue & community contributors.',
    defaultGeoLevel: 'village',
    allowedRoles: ['reporter', 'freelancer'],
    allowedActivityTypes: GRASSROOTS_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: false,
    limit: 10,
  },
  {
    id: 'top_video_journalists',
    title: 'Top 10 Video Journalists',
    titleHi: 'शीर्ष 10 वीडियो पत्रकार',
    description: 'Ranked strictly on approved video reports and documentaries.',
    defaultGeoLevel: 'national',
    allowedRoles: ['reporter', 'freelancer'],
    allowedActivityTypes: VIDEO_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: false,
    limit: 10,
  },
  {
    id: 'top_advertising_performers',
    title: 'Top 10 Advertising Performers',
    titleHi: 'शीर्ष 10 विज्ञापन निष्पादक',
    description: 'Strictly verified net collected ad revenue, renewals, and approved campaigns.',
    defaultGeoLevel: 'national',
    allowedRoles: ['advertiser', 'franchise_owner', 'media_partner', 'state_partner'],
    allowedActivityTypes: ADVERTISING_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: true,
    limit: 10,
  },
  {
    id: 'top_team_leaders',
    title: 'Top 10 Team Leaders',
    titleHi: 'शीर्ष 10 टीम लीडर',
    description: 'Ranked on verified training, mentorship, and active retained team members.',
    defaultGeoLevel: 'national',
    allowedRoles: ['team_leader', 'management', 'state_partner', 'franchise_owner'],
    allowedActivityTypes: TEAM_ACTIVITIES,
    minTrustScore: 65,
    requiresEstablishedTrust: false,
    showFranchiseLevel: true,
    limit: 10,
  },
  {
    id: 'top_emerging_talents',
    title: 'Top 10 Emerging Talents',
    titleHi: 'शीर्ष 10 उभरती प्रतिभाएँ',
    description: 'New reporters & freelancers joined within the last 6 months with verified impact.',
    defaultGeoLevel: 'national',
    allowedRoles: ['reporter', 'freelancer'],
    allowedActivityTypes: GRASSROOTS_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    emergingMaxMonths: 6,
    showFranchiseLevel: false,
    limit: 10,
  },
  {
    id: 'overall_media_excellence',
    title: 'Overall Media Excellence Ranking',
    titleHi: 'समग्र मीडिया उत्कृष्टता रैंकिंग',
    description: 'Cross-category excellence requiring verified trust history and strong ethical record.',
    defaultGeoLevel: 'national',
    allowedRoles: ['reporter', 'freelancer', 'franchise_owner', 'state_partner', 'media_partner', 'team_leader', 'management'],
    allowedActivityTypes: 'all_verified',
    minTrustScore: 70,
    requiresEstablishedTrust: true,
    showFranchiseLevel: true,
    limit: 10,
  },
  {
    id: 'top_photographers',
    title: 'Top 10 Photographers',
    titleHi: 'शीर्ष 10 फोटोग्राफर',
    description: 'Contributors ranked strictly by approved photo stories and visual journalism.',
    defaultGeoLevel: 'national',
    allowedRoles: ['reporter', 'freelancer', 'media_partner'],
    allowedActivityTypes: [PerformanceActivityType.PHOTO_STORY_APPROVED],
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: false,
    limit: 10,
  },
  {
    id: 'top_women_contributors',
    title: 'Top 10 Women Contributors',
    titleHi: 'शीर्ष 10 महिला योगदानकर्ता',
    description: 'Verified women contributors across journalism, freelancing, and community leadership.',
    defaultGeoLevel: 'national',
    allowedRoles: ['reporter', 'freelancer', 'franchise_owner', 'state_partner', 'media_partner', 'team_leader'],
    allowedActivityTypes: 'all_verified',
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    requiresWomenContributorFlag: true,
    showFranchiseLevel: true,
    limit: 10,
  },
  {
    id: 'top_business_providers',
    title: 'Top 10 Business Service Providers',
    titleHi: 'शीर्ष 10 व्यवसाय सेवा प्रदाता',
    description: 'Verified business promotions, renewals, and approved client service campaigns.',
    defaultGeoLevel: 'national',
    allowedRoles: ['advertiser', 'media_partner', 'franchise_owner', 'freelancer'],
    allowedActivityTypes: ADVERTISING_ACTIVITIES,
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: true,
    limit: 10,
  },
  {
    id: 'top_district_teams',
    title: 'Top 10 District Teams',
    titleHi: 'शीर्ष 10 जिला टीमें',
    description: 'District team coordinators and bureaus ranked on verified regional contributions.',
    defaultGeoLevel: 'district',
    allowedRoles: ['team_leader', 'franchise_owner', 'reporter', 'management'],
    allowedActivityTypes: 'all_verified',
    minTrustScore: DEFAULT_MIN_TRUST_SCORE_GATE,
    requiresEstablishedTrust: false,
    showFranchiseLevel: true,
    limit: 10,
  },
  {
    id: 'top_state_teams',
    title: 'Top 10 State Teams',
    titleHi: 'शीर्ष 10 राज्य टीमें',
    description: 'State leadership teams ranked on verified mentorship, compliance, and output.',
    defaultGeoLevel: 'state',
    allowedRoles: ['state_partner', 'team_leader', 'management', 'franchise_owner'],
    allowedActivityTypes: 'all_verified',
    minTrustScore: 65,
    requiresEstablishedTrust: false,
    showFranchiseLevel: true,
    limit: 10,
  },
];

export const CATEGORY_MAP: Record<LeaderboardCategoryId, LeaderboardCategoryConfig> =
  LEADERBOARD_CATEGORIES.reduce((acc, cfg) => {
    acc[cfg.id] = cfg;
    return acc;
  }, {} as Record<LeaderboardCategoryId, LeaderboardCategoryConfig>);

export interface LeaderboardStoreState {
  profiles: Record<string, LeaderboardParticipantProfile>;
  periods: Record<string, LeaderboardPeriodRecord>;
  snapshots: Record<string, LeaderboardSnapshot>; // key: `${periodId}__${categoryId}__${geoKey}`
  corrections: LeaderboardCorrectionRecord[];
  auditLogs: PerformanceAuditLog[];
}

export const createEmptyLeaderboardStoreState = (): LeaderboardStoreState => ({
  profiles: {},
  periods: {},
  snapshots: {},
  corrections: [],
  auditLogs: [],
});

// -----------------------------------------------------------------------------
// PERIOD HELPERS
// -----------------------------------------------------------------------------
const makeId = (prefix: string): string =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const formatMonthPeriodId = (year: number, month1To12: number): string =>
  `monthly_${year}_${String(month1To12).padStart(2, '0')}`;

export const getPreviousMonthPeriodId = (periodId: string): string | null => {
  const m = /^monthly_(\d{4})_(\d{2})$/.exec(periodId);
  if (!m) return null;
  let y = Number(m[1]);
  let mo = Number(m[2]) - 1;
  if (mo < 1) {
    mo = 12;
    y -= 1;
  }
  return formatMonthPeriodId(y, mo);
};

export const ensureMonthlyPeriod = (
  state: LeaderboardStoreState,
  now: Date = new Date()
): LeaderboardPeriodRecord => {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const id = formatMonthPeriodId(year, month);
  if (!state.periods[id]) {
    const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
    const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
    state.periods[id] = {
      id,
      period_type: 'monthly',
      year,
      month,
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      status: 'open',
      finalized_at: null,
      finalized_by: null,
      correction_count: 0,
    };
  }
  return state.periods[id];
};

const getTimeframeWindow = (
  timeframe: LeaderboardTimeframe,
  periodId: string | undefined,
  now: Date
): { startMs: number; endMs: number; resolvedPeriodId: string } => {
  if (timeframe === 'lifetime') {
    return {
      startMs: 0,
      endMs: Number.MAX_SAFE_INTEGER,
      resolvedPeriodId: 'lifetime',
    };
  }

  if (timeframe === 'monthly') {
    const match = periodId ? /^monthly_(\d{4})_(\d{2})$/.exec(periodId) : null;
    const year = match ? Number(match[1]) : now.getUTCFullYear();
    const month = match ? Number(match[2]) : now.getUTCMonth() + 1;
    const start = Date.UTC(year, month - 1, 1, 0, 0, 0, 0);
    const end = Date.UTC(year, month, 0, 23, 59, 59, 999);
    return { startMs: start, endMs: end, resolvedPeriodId: formatMonthPeriodId(year, month) };
  }

  if (timeframe === 'weekly') {
    const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999);
    const dayOfWeek = now.getUTCDay() || 7;
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (dayOfWeek - 1), 0, 0, 0, 0));
    return {
      startMs: startDate.getTime(),
      endMs: end,
      resolvedPeriodId: `weekly_${startDate.toISOString().slice(0, 10)}`,
    };
  }

  if (timeframe === 'quarterly') {
    const year = now.getUTCFullYear();
    const quarter = Math.floor(now.getUTCMonth() / 3) + 1;
    const start = Date.UTC(year, (quarter - 1) * 3, 1, 0, 0, 0, 0);
    const end = Date.UTC(year, quarter * 3, 0, 23, 59, 59, 999);
    return { startMs: start, endMs: end, resolvedPeriodId: `quarterly_${year}_Q${quarter}` };
  }

  // annual
  const year = now.getUTCFullYear();
  return {
    startMs: Date.UTC(year, 0, 1, 0, 0, 0, 0),
    endMs: Date.UTC(year, 11, 31, 23, 59, 59, 999),
    resolvedPeriodId: `annual_${year}`,
  };
};

// -----------------------------------------------------------------------------
// GEOGRAPHY & PRIVACY-SAFE PROFILE HELPERS
// -----------------------------------------------------------------------------
export interface GeoFilterInput {
  geo_level?: LeaderboardGeoFilterLevel;
  state?: string;
  division?: string;
  district?: string;
  block?: string;
  village?: string;
}

const norm = (val?: string | null): string => (val || '').trim().toLowerCase();

const buildGeoScopeKey = (geo: GeoFilterInput): string => {
  const level = geo.geo_level || 'national';
  if (level === 'national') return 'national:india';
  if (level === 'state') return `state:${norm(geo.state) || 'all'}`;
  if (level === 'division') return `division:${norm(geo.state)}:${norm(geo.division) || 'all'}`;
  if (level === 'district') return `district:${norm(geo.state)}:${norm(geo.district) || 'all'}`;
  if (level === 'block') return `block:${norm(geo.state)}:${norm(geo.district)}:${norm(geo.block) || 'all'}`;
  return `village:${norm(geo.state)}:${norm(geo.district)}:${norm(geo.block)}:${norm(geo.village) || 'all'}`;
};

const matchesGeoFilter = (profile: LeaderboardParticipantProfile, geo: GeoFilterInput): boolean => {
  const level = geo.geo_level || 'national';
  if (level === 'national') return true;
  if (geo.state && norm(profile.state) !== norm(geo.state)) return false;
  if (level === 'state') return true;
  if (geo.division && norm(profile.division) !== norm(geo.division)) return false;
  if (level === 'division') return true;
  if (geo.district && norm(profile.district) !== norm(geo.district)) return false;
  if (level === 'district') return true;
  if (geo.block && norm(profile.block) !== norm(geo.block)) return false;
  if (level === 'block') return true;
  if (geo.village && norm(profile.village) !== norm(geo.village)) return false;
  return true;
};

const formatGeoLabel = (geo: GeoFilterInput): string => {
  const level = geo.geo_level || 'national';
  if (level === 'national') return 'National (All India)';
  const parts = [geo.village, geo.block, geo.district, geo.division, geo.state].filter(Boolean);
  return parts.length ? parts.join(', ') : level.toUpperCase();
};

const formatProfileLocation = (p: LeaderboardParticipantProfile): string =>
  [p.village, p.block, p.district, p.state].filter(Boolean).join(', ') || p.state || 'India';

const sanitizePhotoUrl = (raw?: string | null): string | null => {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/')) {
    return trimmed.slice(0, 500);
  }
  return null;
};

export const upsertParticipantProfile = (
  state: LeaderboardStoreState,
  actor: { uid: string; role: string },
  input: {
    user_id: string;
    name: string;
    photo_url?: string | null;
    designation: string;
    role_bucket: LeaderboardRoleBucket;
    state: string;
    division?: string | null;
    district?: string | null;
    block?: string | null;
    village?: string | null;
    franchise_level?: string | null;
    verified_badge?: boolean;
    is_women_contributor?: boolean;
    joined_at?: string;
  }
): LeaderboardParticipantProfile => {
  const isAdmin = actor.role === 'admin' || actor.role === 'super_admin';
  if (!isAdmin && actor.uid !== input.user_id) {
    throw new Error('FORBIDDEN: You can only update your own public leaderboard profile.');
  }
  if (!input.name || input.name.trim().length < 2) {
    throw new Error('INVALID_INPUT: Public display name is required.');
  }

  const nowIso = new Date().toISOString();
  const existing = state.profiles[input.user_id];
  const profile: LeaderboardParticipantProfile = {
    user_id: input.user_id,
    name: input.name.trim().slice(0, 120),
    photo_url: sanitizePhotoUrl(input.photo_url),
    designation: (input.designation || existing?.designation || 'Contributor').trim().slice(0, 100),
    // Non-admins cannot self-escalate role bucket or grant verified badge
    role_bucket: isAdmin ? input.role_bucket : existing?.role_bucket || input.role_bucket,
    state: (input.state || existing?.state || '').trim().slice(0, 100),
    division: input.division?.trim().slice(0, 100) || null,
    district: input.district?.trim().slice(0, 100) || null,
    block: input.block?.trim().slice(0, 100) || null,
    village: input.village?.trim().slice(0, 100) || null,
    franchise_level: isAdmin
      ? input.franchise_level?.trim().slice(0, 80) || null
      : existing?.franchise_level || null,
    verified_badge: isAdmin ? Boolean(input.verified_badge) : Boolean(existing?.verified_badge),
    is_women_contributor:
      input.is_women_contributor !== undefined
        ? Boolean(input.is_women_contributor)
        : Boolean(existing?.is_women_contributor),
    joined_at: isAdmin && input.joined_at ? input.joined_at : existing?.joined_at || nowIso,
    updated_at: nowIso,
  };
  state.profiles[input.user_id] = profile;
  return profile;
};

// -----------------------------------------------------------------------------
// CORE RANKING ENGINE (Database-Backed, Zero Hardcoded Samples)
// -----------------------------------------------------------------------------
const buildSnapshotKey = (periodId: string, categoryId: LeaderboardCategoryId, geoKey: string): string =>
  `${periodId}__${categoryId}__${geoKey}`;

const computeRankedEntries = (
  leaderboardState: LeaderboardStoreState,
  pointsState: PointsEngineStoreState,
  trustState: TrustScoreStoreState,
  config: LeaderboardCategoryConfig,
  windowStartMs: number,
  windowEndMs: number,
  geo: GeoFilterInput,
  roleFilter: LeaderboardRoleBucket | undefined,
  prevSnapshotEntries: LeaderboardDisplayRow[],
  now: Date,
  maxLimit?: number
): { entries: LeaderboardDisplayRow[]; totalEligible: number } => {
  const allowedRoleSet = new Set<string>(config.allowedRoles);
  const allowedActivitySet =
    config.allowedActivityTypes === 'all_verified' ? null : new Set<string>(config.allowedActivityTypes);

  const prevByUser = new Map<string, LeaderboardDisplayRow>();
  for (const r of prevSnapshotEntries) prevByUser.set(r.user_id, r);

  // Aggregate strictly approved, non-reversed transactions inside window & matching allowed activities
  const aggByUser = new Map<
    string,
    { points: number; contributions: number; activeDays: Set<string> }
  >();

  for (const tx of Object.values(pointsState.transactions)) {
    if (tx.status !== PointTransactionStatus.APPROVED) continue;
    const txMs = Date.parse(String(tx.created_at));
    if (!Number.isFinite(txMs) || txMs < windowStartMs || txMs > windowEndMs) continue;

    const isAllowedActivity =
      allowedActivitySet === null ||
      allowedActivitySet.has(tx.activity_type) ||
      tx.activity_type === PerformanceActivityType.REVENUE_REFUND_ADJUSTMENT;
    if (!isAllowedActivity) continue;

    const cur = aggByUser.get(tx.user_id) || { points: 0, contributions: 0, activeDays: new Set<string>() };
    cur.points += tx.points_awarded;
    if (tx.points_awarded > 0 && !tx.is_admin_adjustment) {
      cur.contributions += 1;
      cur.activeDays.add(String(tx.created_at).slice(0, 10));
    }
    aggByUser.set(tx.user_id, cur);
  }

  const candidates: Array<LeaderboardDisplayRow & { _sortTrust: number; _sortQuality: number }> = [];

  for (const [userId, stats] of aggByUser.entries()) {
    if (stats.points <= 0) continue;

    const profile = leaderboardState.profiles[userId];
    if (!profile) continue; // Only registered public display profiles appear on leaderboards

    // Enforce strict role separation
    if (!allowedRoleSet.has(profile.role_bucket)) continue;
    if (roleFilter && profile.role_bucket !== roleFilter) continue;

    // Enforce geographical scope
    if (!matchesGeoFilter(profile, geo)) continue;

    // Women contributors opt-in category safeguard
    if (config.requiresWomenContributorFlag && !profile.is_women_contributor) continue;

    // Emerging talent window (e.g. joined within last 6 months)
    if (config.emergingMaxMonths) {
      const joinedMs = Date.parse(profile.joined_at);
      const maxAgeMs = config.emergingMaxMonths * 31 * 24 * 3600 * 1000;
      if (!Number.isFinite(joinedMs) || now.getTime() - joinedMs > maxAgeMs) {
        continue;
      }
    }

    // Trust Score eligibility & tie-breakers (kept separate from Performance Points!)
    const trustRec = trustState.records[userId];
    const verifiedCount = trustState.verifiedActivityCounts[userId] || 0;
    const rawTrust = trustRec ? trustRec.total_trust_score : null;
    const trustInfo = classifyTrustScore(rawTrust, verifiedCount);

    if (config.requiresEstablishedTrust && trustInfo.is_provisional) {
      continue;
    }
    const eligible = trustInfo.is_provisional
      ? !config.requiresEstablishedTrust
      : (rawTrust ?? 0) >= config.minTrustScore;
    if (!eligible) continue;

    const qualityScore = trustRec
      ? Math.round(
          ((trustRec.accuracy_score + trustRec.source_quality_score + trustRec.editorial_compliance_score) / 3) * 100
        ) / 100
      : null;

    const prev = prevByUser.get(userId);
    candidates.push({
      rank: 0,
      user_id: userId,
      name: profile.name,
      photo_url: profile.photo_url,
      designation: profile.designation,
      role_bucket: profile.role_bucket,
      location_label: formatProfileLocation(profile),
      state: profile.state,
      division: profile.division || null,
      district: profile.district || null,
      block: profile.block || null,
      village: profile.village || null,
      franchise_level: config.showFranchiseLevel ? profile.franchise_level || null : null,
      period_points: Math.round(stats.points * 100) / 100,
      points_gained: prev ? Math.round((stats.points - prev.period_points) * 100) / 100 : Math.round(stats.points * 100) / 100,
      trust_score: trustInfo.is_provisional ? null : rawTrust,
      trust_level_label: trustInfo.label,
      trust_is_provisional: trustInfo.is_provisional,
      verified_quality_score: qualityScore,
      active_days_count: stats.activeDays.size,
      published_contributions: stats.contributions,
      rank_movement: null,
      is_new_entry: !prev,
      verified_badge: profile.verified_badge || trustInfo.level === TrustScoreLevel.EXCELLENT_TRUST,
      eligible: true,
      _sortTrust: trustInfo.is_provisional ? -1 : rawTrust ?? -1,
      _sortQuality: qualityScore ?? -1,
    });
  }

  // Ranking order: Points -> Trust Score -> Verified Quality Score -> Consistent Active Days -> Name
  candidates.sort((a, b) => {
    if (b.period_points !== a.period_points) return b.period_points - a.period_points;
    if (b._sortTrust !== a._sortTrust) return b._sortTrust - a._sortTrust;
    if (b._sortQuality !== a._sortQuality) return b._sortQuality - a._sortQuality;
    if (b.active_days_count !== a.active_days_count) return b.active_days_count - a.active_days_count;
    return a.name.localeCompare(b.name);
  });

  const totalEligible = candidates.length;
  const effectiveLimit = typeof maxLimit === 'number' && maxLimit > 0 ? maxLimit : config.limit;
  const top = candidates.slice(0, effectiveLimit).map((item, idx) => {
    const rank = idx + 1;
    const prev = prevByUser.get(item.user_id);
    const { _sortTrust: _st, _sortQuality: _sq, ...publicRow } = item;
    return {
      ...publicRow,
      rank,
      rank_movement: prev ? prev.rank - rank : null,
      is_new_entry: !prev,
    };
  });

  return { entries: top, totalEligible };
};

export const queryLeaderboard = (
  leaderboardState: LeaderboardStoreState,
  pointsState: PointsEngineStoreState,
  trustState: TrustScoreStoreState,
  params: {
    category_id: LeaderboardCategoryId;
    timeframe?: LeaderboardTimeframe;
    period_id?: string;
    geo?: GeoFilterInput;
    role_filter?: LeaderboardRoleBucket;
    page?: number;
    page_size?: number;
    now?: Date;
  }
): LeaderboardQueryResult => {
  const config = CATEGORY_MAP[params.category_id];
  if (!config) throw new Error(`INVALID_CATEGORY: Unknown leaderboard category "${params.category_id}".`);

  const now = params.now || new Date();
  ensureMonthlyPeriod(leaderboardState, now);

  const timeframe: LeaderboardTimeframe = params.timeframe || 'monthly';
  const geo: GeoFilterInput = {
    geo_level: params.geo?.geo_level || config.defaultGeoLevel,
    ...params.geo,
  };
  const geoKey = buildGeoScopeKey(geo);
  const { startMs, endMs, resolvedPeriodId } = getTimeframeWindow(timeframe, params.period_id, now);

  // Previous month winners snapshot for display and movement comparison
  const prevMonthId = timeframe === 'monthly' ? getPreviousMonthPeriodId(resolvedPeriodId) : null;
  const prevSnap = prevMonthId
    ? leaderboardState.snapshots[buildSnapshotKey(prevMonthId, config.id, geoKey)] ||
      leaderboardState.snapshots[buildSnapshotKey(prevMonthId, config.id, 'national:india')]
    : undefined;
  const previousMonthWinners = prevSnap ? prevSnap.entries : [];

  const hasPagination = params.page !== undefined || params.page_size !== undefined;
  const requestedPage = Math.max(1, Math.round(Number(params.page) || 1));
  const pageSize = Math.max(1, Math.min(50, Math.round(Number(params.page_size) || config.limit)));

  // Serve immutable snapshot when querying a finalized monthly period
  if (timeframe === 'monthly') {
    const periodRec = leaderboardState.periods[resolvedPeriodId];
    const snap = leaderboardState.snapshots[buildSnapshotKey(resolvedPeriodId, config.id, geoKey)];
    if (periodRec?.status === 'finalized' && snap && !params.role_filter) {
      const totalPages = Math.max(1, Math.ceil(snap.entries.length / pageSize));
      const safePage = Math.min(requestedPage, totalPages);
      const start = (safePage - 1) * pageSize;
      return {
        category: config,
        timeframe,
        period_id: resolvedPeriodId,
        period_status: 'finalized',
        geo_level: geo.geo_level || config.defaultGeoLevel,
        geo_label: formatGeoLabel(geo),
        entries: snap.entries.slice(start, start + pageSize),
        previous_month_winners: previousMonthWinners,
        total_eligible_candidates: snap.entries.length,
        calculated_at: snap.finalized_at,
        from_snapshot: true,
        page: safePage,
        page_size: pageSize,
        total_pages: totalPages,
      };
    }
  }

  const { entries: rankedEntries, totalEligible } = computeRankedEntries(
    leaderboardState,
    pointsState,
    trustState,
    config,
    startMs,
    endMs,
    geo,
    params.role_filter,
    previousMonthWinners,
    now,
    hasPagination ? Math.max(config.limit, 200) : config.limit
  );

  const totalPages = Math.max(1, Math.ceil(rankedEntries.length / pageSize));
  const safePage = Math.min(requestedPage, totalPages);
  const start = (safePage - 1) * pageSize;
  const pagedEntries = rankedEntries.slice(start, start + pageSize);

  const periodStatus =
    timeframe === 'monthly' ? leaderboardState.periods[resolvedPeriodId]?.status || 'open' : 'dynamic';

  return {
    category: config,
    timeframe,
    period_id: resolvedPeriodId,
    period_status: periodStatus,
    geo_level: geo.geo_level || config.defaultGeoLevel,
    geo_label: formatGeoLabel(geo),
    entries: pagedEntries,
    previous_month_winners: previousMonthWinners,
    total_eligible_candidates: totalEligible,
    calculated_at: now.toISOString(),
    from_snapshot: false,
    page: safePage,
    page_size: pageSize,
    total_pages: totalPages,
  };
};

// -----------------------------------------------------------------------------
// MONTHLY FINALIZATION & DOCUMENTED CORRECTIONS
// -----------------------------------------------------------------------------
export const finalizeMonthlyPeriod = (
  leaderboardState: LeaderboardStoreState,
  pointsState: PointsEngineStoreState,
  trustState: TrustScoreStoreState,
  actor: { uid: string; role: string },
  periodId: string,
  now: Date = new Date()
): { period: LeaderboardPeriodRecord; snapshots_created: number } => {
  if (actor.role !== 'admin' && actor.role !== 'super_admin') {
    throw new Error('FORBIDDEN: Only admin or super_admin may finalize a monthly leaderboard period.');
  }
  const match = /^monthly_(\d{4})_(\d{2})$/.exec(periodId);
  if (!match) throw new Error('INVALID_PERIOD_ID: Expected format monthly_YYYY_MM.');

  const year = Number(match[1]);
  const month = Number(match[2]);
  const existing = leaderboardState.periods[periodId];
  if (existing?.status === 'finalized') {
    throw new Error('PERIOD_ALREADY_FINALIZED: Finalized periods are locked. Use documented correction instead.');
  }

  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  const nowIso = now.toISOString();

  const period: LeaderboardPeriodRecord = existing || {
    id: periodId,
    period_type: 'monthly',
    year,
    month,
    start_date: start.toISOString(),
    end_date: end.toISOString(),
    status: 'open',
    finalized_at: null,
    finalized_by: null,
    correction_count: 0,
  };

  let snapshotsCreated = 0;
  const prevMonthId = getPreviousMonthPeriodId(periodId);

  for (const cfg of LEADERBOARD_CATEGORIES) {
    const geoKey = 'national:india';
    const prevSnap = prevMonthId
      ? leaderboardState.snapshots[buildSnapshotKey(prevMonthId, cfg.id, geoKey)]
      : undefined;
    const { entries } = computeRankedEntries(
      leaderboardState,
      pointsState,
      trustState,
      cfg,
      start.getTime(),
      end.getTime(),
      { geo_level: 'national' },
      undefined,
      prevSnap?.entries || [],
      now
    );

    const key = buildSnapshotKey(periodId, cfg.id, geoKey);
    leaderboardState.snapshots[key] = {
      id: key,
      period_id: periodId,
      category_id: cfg.id,
      geo_scope_key: geoKey,
      version: 1,
      entries,
      finalized_at: nowIso,
      finalized_by: actor.uid,
    };
    snapshotsCreated += 1;
  }

  period.status = 'finalized';
  period.finalized_at = nowIso;
  period.finalized_by = actor.uid;
  leaderboardState.periods[periodId] = period;

  leaderboardState.auditLogs.unshift({
    id: makeId('laud'),
    actor_id: actor.uid,
    action: PerformanceAuditAction.PERIOD_CLOSED,
    affected_user_id: null,
    reference_id: periodId,
    old_value: { status: 'open' },
    new_value: { status: 'finalized', snapshots_created: snapshotsCreated },
    timestamp: nowIso,
  });

  return { period, snapshots_created: snapshotsCreated };
};

export const applyDocumentedPeriodCorrection = (
  leaderboardState: LeaderboardStoreState,
  pointsState: PointsEngineStoreState,
  trustState: TrustScoreStoreState,
  actor: { uid: string; role: string },
  input: {
    period_id: string;
    category_id: LeaderboardCategoryId;
    reason: string;
    evidence_reference: string;
    now?: Date;
  }
): { snapshot: LeaderboardSnapshot; correction: LeaderboardCorrectionRecord } => {
  if (actor.role !== 'admin' && actor.role !== 'super_admin') {
    throw new Error('FORBIDDEN: Only admin or super_admin may issue documented corrections on finalized periods.');
  }
  const period = leaderboardState.periods[input.period_id];
  if (!period || period.status !== 'finalized') {
    throw new Error('INVALID_STATE: Documented corrections apply only to finalized monthly periods.');
  }
  const cfg = CATEGORY_MAP[input.category_id];
  if (!cfg) throw new Error('INVALID_CATEGORY: Unknown leaderboard category.');
  if (!input.reason || input.reason.trim().length < 10) {
    throw new Error('INVALID_REASON: Documented correction reason must be at least 10 characters.');
  }
  if (!input.evidence_reference || input.evidence_reference.trim().length < 4) {
    throw new Error('INVALID_EVIDENCE: evidence_reference is required for finalized period corrections.');
  }

  const now = input.now || new Date();
  const nowIso = now.toISOString();
  const geoKey = 'national:india';
  const key = buildSnapshotKey(input.period_id, input.category_id, geoKey);
  const existing = leaderboardState.snapshots[key];
  const prevVersion = existing?.version || 1;
  const newVersion = prevVersion + 1;

  const prevMonthId = getPreviousMonthPeriodId(input.period_id);
  const prevSnap = prevMonthId
    ? leaderboardState.snapshots[buildSnapshotKey(prevMonthId, cfg.id, geoKey)]
    : undefined;

  const { entries } = computeRankedEntries(
    leaderboardState,
    pointsState,
    trustState,
    cfg,
    Date.parse(period.start_date),
    Date.parse(period.end_date),
    { geo_level: 'national' },
    undefined,
    prevSnap?.entries || [],
    now
  );

  const snapshot: LeaderboardSnapshot = {
    id: key,
    period_id: input.period_id,
    category_id: input.category_id,
    geo_scope_key: geoKey,
    version: newVersion,
    entries,
    finalized_at: nowIso,
    finalized_by: actor.uid,
    correction_reason: input.reason.trim(),
    evidence_reference: input.evidence_reference.trim(),
  };
  leaderboardState.snapshots[key] = snapshot;
  period.correction_count += 1;

  const correction: LeaderboardCorrectionRecord = {
    id: makeId('lcor'),
    period_id: input.period_id,
    category_id: input.category_id,
    reason: input.reason.trim(),
    evidence_reference: input.evidence_reference.trim(),
    corrected_by: actor.uid,
    previous_version: prevVersion,
    new_version: newVersion,
    created_at: nowIso,
  };
  leaderboardState.corrections.unshift(correction);

  leaderboardState.auditLogs.unshift({
    id: makeId('laud'),
    actor_id: actor.uid,
    action: PerformanceAuditAction.PERIOD_PUBLISHED,
    affected_user_id: null,
    reference_id: correction.id,
    old_value: { version: prevVersion, period_id: input.period_id },
    new_value: {
      version: newVersion,
      reason: correction.reason,
      evidence_reference: correction.evidence_reference,
    },
    timestamp: nowIso,
  });

  return { snapshot, correction };
};
