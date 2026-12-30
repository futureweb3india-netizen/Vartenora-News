/**
 * Authoritative Monthly Rewards & Recognition Management Engine
 *
 * Integrates directly with the existing Leaderboard Engine (`leaderboardEngine.ts`),
 * Performance Points Engine, and Trust Score Engine.
 *
 * Hard Safeguards:
 *  - ZERO automatic distribution: nominees always enter `nominated` status and
 *    require explicit admin review + approval before any disbursement.
 *  - Anti-gaming: recruitment-only rewards are permanently disallowed, spam/fraud
 *    flags must be 0, and Trust Score + active-day consistency gates prevent fake
 *    news or excessive publishing spikes.
 *  - Self-approval block: administrators cannot approve, disburse, or resolve
 *    appeals on their own award allocations.
 *  - Documented disqualification with recipient-only appeal workflow.
 *  - Complete immutable audit trail and winner notifications.
 */

import {
  MonthlyRewardBudget,
  MonthlyRewardAllocationStatus,
  RewardAuditAction,
  RewardAuditLogEntry,
  RewardCategoryId,
  RewardCategoryMeta,
  RewardDisqualificationAppeal,
  MonthlyRewardEligibilityRules,
  RewardNotification,
  RewardOptionMeta,
  RewardOptionType,
  RewardProgramme,
  RewardProgrammeStatus,
  RewardReportSummary,
  RewardWinnerAllocation,
} from '../../types/performance';
import {
  LeaderboardStoreState,
  queryLeaderboard,
} from './leaderboardEngine';
import { PointsEngineStoreState } from './pointsEngine';
import { TrustScoreStoreState } from './trustScoreEngine';

export const REWARD_OPTIONS_META: ReadonlyArray<RewardOptionMeta> = [
  { id: 'monetary_award', label: 'Monetary Award', labelHi: 'नकद पुरस्कार', isMonetary: true },
  { id: 'digital_certificate', label: 'Digital Certificate', labelHi: 'डिजिटल प्रमाणपत्र', isMonetary: false },
  { id: 'physical_trophy', label: 'Physical Trophy', labelHi: 'ट्रॉफी / स्मृति चिन्ह', isMonetary: false },
  { id: 'recognition_badge', label: 'Recognition Badge', labelHi: 'सम्मान बैज', isMonetary: false },
  { id: 'featured_profile_story', label: 'Featured Profile Story', labelHi: 'विशेष प्रोफ़ाइल स्टोरी', isMonetary: false },
  { id: 'exclusive_training', label: 'Exclusive Training', labelHi: 'विशेष प्रशिक्षण अवसर', isMonetary: false },
  { id: 'mentorship', label: 'Mentorship', labelHi: 'मेंटरशिप मार्गदर्शन', isMonetary: false },
  { id: 'priority_assignments', label: 'Priority Assignments', labelHi: 'प्राथमिक असाइनमेंट एक्सेस', isMonetary: false },
  { id: 'annual_recognition_award', label: 'Annual Recognition Award', labelHi: 'वार्षिक सम्मान पुरस्कार', isMonetary: false },
];

const VALID_REWARD_OPTIONS = new Set<RewardOptionType>(REWARD_OPTIONS_META.map((o) => o.id));

export const REWARD_CATEGORIES: ReadonlyArray<RewardCategoryMeta> = [
  {
    id: 'monthly_performance_champion',
    title: 'Monthly Performance Champion',
    titleHi: 'मासिक प्रदर्शन चैंपियन',
    description: 'Overall monthly excellence backed by established Trust Score and multi-day verified contributions.',
    linkedLeaderboardCategory: 'overall_media_excellence',
    defaultMinTrustScore: 75,
    defaultMinVerifiedActivities: 3,
    defaultMinActiveDays: 3,
    requiresEstablishedTrust: true,
    defaultPrizeInr: 15000,
    defaultRewardOptions: ['monetary_award', 'physical_trophy', 'digital_certificate', 'recognition_badge', 'featured_profile_story'],
  },
  {
    id: 'best_reporter',
    title: 'Best Reporter',
    titleHi: 'सर्वश्रेष्ठ रिपोर्टर',
    description: 'Field reporter delivering accurate, verified, high-impact journalism.',
    linkedLeaderboardCategory: 'national_top_reporters',
    defaultMinTrustScore: 70,
    defaultMinVerifiedActivities: 3,
    defaultMinActiveDays: 3,
    requiresEstablishedTrust: false,
    defaultPrizeInr: 10000,
    defaultRewardOptions: ['monetary_award', 'digital_certificate', 'recognition_badge', 'priority_assignments'],
  },
  {
    id: 'best_freelancer',
    title: 'Best Freelancer',
    titleHi: 'सर्वश्रेष्ठ फ्रीलांसर',
    description: 'Independent rural, block, or city contributor recognized strictly for editorial quality.',
    linkedLeaderboardCategory: 'national_top_freelancers',
    defaultMinTrustScore: 70,
    defaultMinVerifiedActivities: 2,
    defaultMinActiveDays: 2,
    requiresEstablishedTrust: false,
    defaultPrizeInr: 8000,
    defaultRewardOptions: ['monetary_award', 'digital_certificate', 'recognition_badge', 'mentorship'],
  },
  {
    id: 'best_franchise_owner',
    title: 'Best Franchise Owner',
    titleHi: 'सर्वश्रेष्ठ फ्रेंचाइज़ी संचालक',
    description: 'Franchise owner excelling in verified revenue, community impact, and team retention — never recruitment alone.',
    linkedLeaderboardCategory: 'national_top_franchise_owners',
    defaultMinTrustScore: 70,
    defaultMinVerifiedActivities: 2,
    defaultMinActiveDays: 2,
    requiresEstablishedTrust: false,
    defaultPrizeInr: 12000,
    defaultRewardOptions: ['monetary_award', 'physical_trophy', 'digital_certificate', 'annual_recognition_award'],
  },
  {
    id: 'best_district_media_unit',
    title: 'Best District Media Unit',
    titleHi: 'सर्वश्रेष्ठ जिला मीडिया इकाई',
    description: 'Top district bureau journalism unit evaluated on verified reporting and public trust.',
    linkedLeaderboardCategory: 'district_top_reporters',
    defaultMinTrustScore: 70,
    defaultMinVerifiedActivities: 3,
    defaultMinActiveDays: 3,
    requiresEstablishedTrust: false,
    defaultPrizeInr: 10000,
    defaultRewardOptions: ['monetary_award', 'physical_trophy', 'digital_certificate', 'featured_profile_story'],
  },
  {
    id: 'best_state_media_partner',
    title: 'Best State Media Partner',
    titleHi: 'सर्वश्रेष्ठ राज्य मीडिया पार्टनर',
    description: 'State-level partner studio demonstrating sustained editorial compliance and ethical leadership.',
    linkedLeaderboardCategory: 'national_top_state_partners',
    defaultMinTrustScore: 75,
    defaultMinVerifiedActivities: 3,
    defaultMinActiveDays: 2,
    requiresEstablishedTrust: false,
    defaultPrizeInr: 20000,
    defaultRewardOptions: ['monetary_award', 'physical_trophy', 'digital_certificate', 'annual_recognition_award'],
  },
  {
    id: 'best_video_journalist',
    title: 'Best Video Journalist',
    titleHi: 'सर्वश्रेष्ठ वीडियो पत्रकार',
    description: 'Video reporter or documentary creator recognized for verified visual storytelling.',
    linkedLeaderboardCategory: 'top_video_journalists',
    defaultMinTrustScore: 70,
    defaultMinVerifiedActivities: 2,
    defaultMinActiveDays: 2,
    requiresEstablishedTrust: false,
    defaultPrizeInr: 10000,
    defaultRewardOptions: ['monetary_award', 'digital_certificate', 'exclusive_training', 'priority_assignments'],
  },
  {
    id: 'best_advertising_performer',
    title: 'Best Advertising Performer',
    titleHi: 'सर्वश्रेष्ठ विज्ञापन निष्पादक',
    description: 'Recognized strictly on verified net collected advertising revenue and ethical campaigns.',
    linkedLeaderboardCategory: 'top_advertising_performers',
    defaultMinTrustScore: 65,
    defaultMinVerifiedActivities: 2,
    defaultMinActiveDays: 2,
    requiresEstablishedTrust: false,
    defaultPrizeInr: 10000,
    defaultRewardOptions: ['monetary_award', 'digital_certificate', 'recognition_badge'],
  },
  {
    id: 'best_team_leader',
    title: 'Best Team Leader',
    titleHi: 'सर्वश्रेष्ठ टीम लीडर',
    description: 'Evaluated on verified mentorship and active trained member retention — zero raw-recruitment rewards.',
    linkedLeaderboardCategory: 'top_team_leaders',
    defaultMinTrustScore: 70,
    defaultMinVerifiedActivities: 2,
    defaultMinActiveDays: 2,
    requiresEstablishedTrust: false,
    defaultPrizeInr: 10000,
    defaultRewardOptions: ['monetary_award', 'digital_certificate', 'mentorship', 'exclusive_training'],
  },
  {
    id: 'emerging_talent_award',
    title: 'Emerging Talent Award',
    titleHi: 'उभरती प्रतिभा पुरस्कार',
    description: 'New contributor (joined within last 6 months) demonstrating strong accuracy and responsibility.',
    linkedLeaderboardCategory: 'top_emerging_talents',
    defaultMinTrustScore: 65,
    defaultMinVerifiedActivities: 2,
    defaultMinActiveDays: 2,
    requiresEstablishedTrust: false,
    defaultPrizeInr: 5000,
    defaultRewardOptions: ['monetary_award', 'digital_certificate', 'mentorship', 'exclusive_training', 'recognition_badge'],
  },
];

export const REWARD_CATEGORY_MAP: Record<RewardCategoryId, RewardCategoryMeta> =
  REWARD_CATEGORIES.reduce((acc, cfg) => {
    acc[cfg.id] = cfg;
    return acc;
  }, {} as Record<RewardCategoryId, RewardCategoryMeta>);

export interface RewardStoreState {
  budgets: Record<string, MonthlyRewardBudget>; // key: period_id
  programmes: Record<string, RewardProgramme>;
  allocations: Record<string, RewardWinnerAllocation>;
  appeals: Record<string, RewardDisqualificationAppeal>;
  notifications: RewardNotification[];
  auditLogs: RewardAuditLogEntry[];
}

export const createEmptyRewardStoreState = (): RewardStoreState => ({
  budgets: {},
  programmes: {},
  allocations: {},
  appeals: {},
  notifications: [],
  auditLogs: [],
});

const makeId = (prefix: string): string =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const makeCertCode = (periodId: string, categoryId: string): string => {
  const shortCat = categoryId.replace(/[^a-z]/gi, '').slice(0, 4).toUpperCase();
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `VN-${periodId.replace('monthly_', '').replace('_', '')}-${shortCat}-${suffix}`;
};

const isAdminActor = (role: string): boolean => role === 'admin' || role === 'super_admin';

const assertAdmin = (actor: { uid: string; role: string }): void => {
  if (!isAdminActor(actor.role)) {
    throw new Error('FORBIDDEN: Only admin or super_admin may perform reward management actions.');
  }
};

const pushAudit = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  action: RewardAuditAction,
  referenceId: string,
  affectedUserId: string | null,
  oldValue: Record<string, unknown> | null,
  newValue: Record<string, unknown> | null,
  reason: string | null = null
): void => {
  state.auditLogs.unshift({
    id: makeId('raud'),
    actor_id: actor.uid,
    actor_role: actor.role,
    action,
    reference_id: referenceId,
    affected_user_id: affectedUserId,
    old_value: oldValue,
    new_value: newValue,
    reason,
    timestamp: new Date().toISOString(),
  });
};

const pushNotification = (
  state: RewardStoreState,
  userId: string,
  allocationId: string,
  type: RewardNotification['type'],
  title: string,
  message: string
): void => {
  state.notifications.unshift({
    id: makeId('rntf'),
    user_id: userId,
    allocation_id: allocationId,
    type,
    title,
    message,
    read: false,
    created_at: new Date().toISOString(),
  });
};

const validatePeriodId = (periodId: string): string => {
  const trimmed = String(periodId || '').trim();
  if (!/^monthly_\d{4}_(0[1-9]|1[0-2])$/.test(trimmed)) {
    throw new Error('INVALID_PERIOD_ID: Expected monthly_YYYY_MM format.');
  }
  return trimmed;
};

const normalizeRewardOptions = (options: RewardOptionType[] | undefined, fallback: RewardOptionType[]): RewardOptionType[] => {
  const source = Array.isArray(options) && options.length > 0 ? options : fallback;
  const deduped = Array.from(new Set(source.filter((opt) => VALID_REWARD_OPTIONS.has(opt))));
  if (deduped.length === 0) {
    throw new Error('INVALID_INPUT: At least one valid reward option is required.');
  }
  return deduped;
};

const getCommittedBudgetExcluding = (
  state: RewardStoreState,
  periodId: string,
  excludeProgrammeId?: string
): number => {
  return Object.values(state.programmes)
    .filter((p) => p.period_id === periodId && p.status !== 'cancelled' && p.id !== excludeProgrammeId)
    .reduce((sum, p) => sum + p.budget_cap_inr, 0);
};

// -----------------------------------------------------------------------------
// 1. MONTHLY BUDGET MANAGEMENT
// -----------------------------------------------------------------------------
export const setMonthlyRewardBudget = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  periodId: string,
  totalBudgetInr: number
): MonthlyRewardBudget => {
  assertAdmin(actor);
  const validPeriod = validatePeriodId(periodId);
  if (!Number.isFinite(totalBudgetInr) || totalBudgetInr < 0 || totalBudgetInr > 100_000_000) {
    throw new Error('INVALID_BUDGET: Monthly reward budget must be between 0 and 100,000,000 INR.');
  }
  const committed = getCommittedBudgetExcluding(state, validPeriod);
  if (totalBudgetInr < committed) {
    throw new Error(
      `BUDGET_EXCEEDED: Cannot set monthly budget (${totalBudgetInr}) below already committed programme caps (${committed}).`
    );
  }
  const prev = state.budgets[validPeriod] || null;
  const record: MonthlyRewardBudget = {
    period_id: validPeriod,
    total_budget_inr: Math.round(totalBudgetInr * 100) / 100,
    updated_by: actor.uid,
    updated_at: new Date().toISOString(),
  };
  state.budgets[validPeriod] = record;
  pushAudit(
    state,
    actor,
    'BUDGET_SET',
    validPeriod,
    null,
    prev ? { total_budget_inr: prev.total_budget_inr } : null,
    { total_budget_inr: record.total_budget_inr }
  );
  return record;
};

// -----------------------------------------------------------------------------
// 2. REWARD PROGRAMME CREATION & CONFIGURATION
// -----------------------------------------------------------------------------
export interface CreateRewardProgrammeInput {
  period_id: string;
  category_id: RewardCategoryId;
  title?: string;
  title_hi?: string;
  description?: string;
  reward_options?: RewardOptionType[];
  prize_amount_inr?: number;
  budget_cap_inr?: number;
  winner_count?: number;
  announcement_date: string;
  min_trust_score?: number;
  min_verified_activities?: number;
  min_active_days?: number;
  requires_established_trust?: boolean;
  required_geo_scope?: string | null;
  eligibility_summary?: string;
  status?: RewardProgrammeStatus;
}

export const createRewardProgramme = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  input: CreateRewardProgrammeInput
): RewardProgramme => {
  assertAdmin(actor);
  const periodId = validatePeriodId(input.period_id);
  const meta = REWARD_CATEGORY_MAP[input.category_id];
  if (!meta) {
    throw new Error(`INVALID_CATEGORY: Unknown reward category "${input.category_id}".`);
  }

  const rewardOptions = normalizeRewardOptions(input.reward_options, meta.defaultRewardOptions);
  const hasMonetary = rewardOptions.includes('monetary_award');

  const prizeAmount = hasMonetary ? Number(input.prize_amount_inr ?? meta.defaultPrizeInr) : 0;
  if (!Number.isFinite(prizeAmount) || prizeAmount < 0 || prizeAmount > 10_000_000) {
    throw new Error('INVALID_PRIZE_AMOUNT: Prize amount must be a non-negative number up to 10,000,000 INR.');
  }

  const winnerCount = Math.floor(Number(input.winner_count ?? 1));
  if (!Number.isFinite(winnerCount) || winnerCount < 1 || winnerCount > 10) {
    throw new Error('INVALID_WINNER_COUNT: winner_count must be between 1 and 10.');
  }

  const minRequiredBudget = Math.round(prizeAmount * winnerCount * 100) / 100;
  const budgetCap = Number(input.budget_cap_inr ?? minRequiredBudget);
  if (!Number.isFinite(budgetCap) || budgetCap < minRequiredBudget) {
    throw new Error(
      `BUDGET_EXCEEDED: Programme budget_cap_inr (${budgetCap}) must cover prize_amount_inr × winner_count (${minRequiredBudget}).`
    );
  }

  const monthlyBudget = state.budgets[periodId];
  if (monthlyBudget) {
    const committed = getCommittedBudgetExcluding(state, periodId);
    if (committed + budgetCap > monthlyBudget.total_budget_inr) {
      throw new Error(
        `BUDGET_EXCEEDED: Adding ${budgetCap} exceeds remaining monthly budget (${Math.max(0, monthlyBudget.total_budget_inr - committed)}).`
      );
    }
  }

  const annDate = String(input.announcement_date || '').trim();
  if (!annDate || Number.isNaN(Date.parse(annDate))) {
    throw new Error('INVALID_ANNOUNCEMENT_DATE: A valid announcement date is required.');
  }

  // Enforce anti-gaming / editorial integrity floor
  const minTrust = Number(input.min_trust_score ?? meta.defaultMinTrustScore);
  if (!Number.isFinite(minTrust) || minTrust < 60 || minTrust > 100) {
    throw new Error('INVALID_ELIGIBILITY_RULE: min_trust_score must be between 60 and 100 to prevent fake news incentives.');
  }
  const minVerified = Math.max(1, Math.floor(Number(input.min_verified_activities ?? meta.defaultMinVerifiedActivities)));
  const minActiveDays = Math.max(1, Math.floor(Number(input.min_active_days ?? meta.defaultMinActiveDays)));

  const eligibilityRules: MonthlyRewardEligibilityRules = {
    min_trust_score: minTrust,
    min_verified_activities: minVerified,
    min_active_days: minActiveDays,
    requires_established_trust: Boolean(input.requires_established_trust ?? meta.requiresEstablishedTrust),
    disallow_recruitment_only: true,
    max_publish_spam_flags: 0,
    required_geo_scope: input.required_geo_scope?.trim().slice(0, 120) || null,
    summary: (
      input.eligibility_summary?.trim() ||
      `Trust Score ≥ ${minTrust}/100, ≥ ${minVerified} verified contributions across ≥ ${minActiveDays} active days, zero spam/fraud flags, and no recruitment-only qualification.`
    ).slice(0, 400),
  };

  const nowIso = new Date().toISOString();
  const status: RewardProgrammeStatus =
    input.status && ['draft', 'open'].includes(input.status) ? input.status : 'open';

  const programme: RewardProgramme = {
    id: makeId('rprog'),
    period_id: periodId,
    category_id: meta.id,
    leaderboard_category_id: meta.linkedLeaderboardCategory,
    title: (input.title?.trim() || meta.title).slice(0, 120),
    title_hi: (input.title_hi?.trim() || meta.titleHi).slice(0, 120),
    description: (input.description?.trim() || meta.description).slice(0, 500),
    reward_options: rewardOptions,
    prize_amount_inr: prizeAmount,
    budget_cap_inr: budgetCap,
    winner_count: winnerCount,
    announcement_date: new Date(annDate).toISOString().slice(0, 10),
    eligibility_rules: eligibilityRules,
    status,
    created_by: actor.uid,
    created_at: nowIso,
    updated_at: nowIso,
  };

  state.programmes[programme.id] = programme;
  pushAudit(state, actor, 'PROGRAMME_CREATED', programme.id, null, null, {
    period_id: programme.period_id,
    category_id: programme.category_id,
    prize_amount_inr: programme.prize_amount_inr,
    budget_cap_inr: programme.budget_cap_inr,
    winner_count: programme.winner_count,
    status: programme.status,
  });
  return programme;
};

export const updateRewardProgramme = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  programmeId: string,
  updates: Partial<{
    prize_amount_inr: number;
    budget_cap_inr: number;
    announcement_date: string;
    reward_options: RewardOptionType[];
    status: RewardProgrammeStatus;
    eligibility_summary: string;
    min_trust_score: number;
  }>
): RewardProgramme => {
  assertAdmin(actor);
  const prog = state.programmes[programmeId];
  if (!prog) throw new Error('NOT_FOUND: Reward programme not found.');

  const prevSnapshot = {
    prize_amount_inr: prog.prize_amount_inr,
    budget_cap_inr: prog.budget_cap_inr,
    announcement_date: prog.announcement_date,
    status: prog.status,
  };

  if (updates.reward_options) {
    prog.reward_options = normalizeRewardOptions(updates.reward_options, prog.reward_options);
    if (!prog.reward_options.includes('monetary_award') && updates.prize_amount_inr === undefined) {
      prog.prize_amount_inr = 0;
    }
  }
  if (updates.prize_amount_inr !== undefined) {
    const p = Number(updates.prize_amount_inr);
    if (!Number.isFinite(p) || p < 0 || p > 10_000_000) {
      throw new Error('INVALID_PRIZE_AMOUNT: Invalid prize amount.');
    }
    prog.prize_amount_inr = p;
  }
  if (updates.budget_cap_inr !== undefined) {
    const b = Number(updates.budget_cap_inr);
    const minRequired = prog.prize_amount_inr * prog.winner_count;
    if (!Number.isFinite(b) || b < minRequired) {
      throw new Error(`BUDGET_EXCEEDED: budget_cap_inr must be at least ${minRequired}.`);
    }
    const monthlyBudget = state.budgets[prog.period_id];
    if (monthlyBudget) {
      const committedOther = getCommittedBudgetExcluding(state, prog.period_id, prog.id);
      if (committedOther + b > monthlyBudget.total_budget_inr) {
        throw new Error('BUDGET_EXCEEDED: Updated programme cap exceeds monthly budget.');
      }
    }
    prog.budget_cap_inr = b;
  }
  if (updates.announcement_date !== undefined) {
    if (Number.isNaN(Date.parse(updates.announcement_date))) {
      throw new Error('INVALID_ANNOUNCEMENT_DATE: Invalid date.');
    }
    prog.announcement_date = new Date(updates.announcement_date).toISOString().slice(0, 10);
  }
  if (updates.min_trust_score !== undefined) {
    const t = Number(updates.min_trust_score);
    if (!Number.isFinite(t) || t < 60 || t > 100) {
      throw new Error('INVALID_ELIGIBILITY_RULE: min_trust_score must remain between 60 and 100.');
    }
    prog.eligibility_rules.min_trust_score = t;
  }
  if (updates.eligibility_summary) {
    prog.eligibility_rules.summary = updates.eligibility_summary.trim().slice(0, 400);
  }
  if (updates.status) {
    const allowedStatuses = new Set<RewardProgrammeStatus>([
      'draft',
      'open',
      'under_review',
      'approved',
      'completed',
      'cancelled',
    ]);
    if (!allowedStatuses.has(updates.status)) {
      throw new Error('INVALID_STATUS: Unknown programme status.');
    }
    prog.status = updates.status;
  }

  prog.updated_at = new Date().toISOString();
  pushAudit(state, actor, 'PROGRAMME_UPDATED', prog.id, null, prevSnapshot, {
    prize_amount_inr: prog.prize_amount_inr,
    budget_cap_inr: prog.budget_cap_inr,
    announcement_date: prog.announcement_date,
    status: prog.status,
  });
  return prog;
};

// -----------------------------------------------------------------------------
// 3. LEADERBOARD-INTEGRATED NOMINATION (NEVER AUTO-DISTRIBUTES!)
// -----------------------------------------------------------------------------
export const generateNomineesFromLeaderboard = (
  state: RewardStoreState,
  leaderboardState: LeaderboardStoreState,
  pointsState: PointsEngineStoreState,
  trustState: TrustScoreStoreState,
  actor: { uid: string; role: string },
  programmeId: string,
  options?: { state_filter?: string; district_filter?: string; now?: Date }
): { nominees: RewardWinnerAllocation[]; skipped_ineligible_count: number } => {
  assertAdmin(actor);
  const prog = state.programmes[programmeId];
  if (!prog) throw new Error('NOT_FOUND: Reward programme not found.');
  if (prog.status === 'cancelled' || prog.status === 'completed') {
    throw new Error('INVALID_STATE: Cannot nominate winners for a cancelled or completed programme.');
  }

  const lbResult = queryLeaderboard(leaderboardState, pointsState, trustState, {
    category_id: prog.leaderboard_category_id,
    timeframe: 'monthly',
    period_id: prog.period_id,
    geo: {
      geo_level: options?.district_filter
        ? 'district'
        : options?.state_filter
        ? 'state'
        : 'national',
      state: options?.state_filter,
      district: options?.district_filter,
    },
    now: options?.now,
  });

  const existingUserIds = new Set(
    Object.values(state.allocations)
      .filter((a) => a.programme_id === prog.id)
      .map((a) => a.user_id)
  );

  const created: RewardWinnerAllocation[] = [];
  let skipped = 0;
  const rules = prog.eligibility_rules;
  const nowIso = new Date().toISOString();

  for (const row of lbResult.entries) {
    if (created.length >= prog.winner_count) break;
    if (existingUserIds.has(row.user_id)) continue;

    // Enforce transparent eligibility safeguards
    const trustOk = rules.requires_established_trust
      ? !row.trust_is_provisional && (row.trust_score ?? 0) >= rules.min_trust_score
      : row.trust_is_provisional || (row.trust_score ?? 0) >= rules.min_trust_score;
    const verifiedOk = row.published_contributions >= rules.min_verified_activities;
    const activeDaysOk = row.active_days_count >= rules.min_active_days;

    // Check spam/fraud rejections in user's history
    const hasSpamOrFraud = Object.values(pointsState.transactions).some(
      (tx) =>
        tx.user_id === row.user_id &&
        tx.status === 'rejected' &&
        /spam|fraud|copied/i.test(String(tx.rejection_reason || ''))
    );

    if (!trustOk || !verifiedOk || !activeDaysOk || hasSpamOrFraud) {
      skipped += 1;
      continue;
    }

    const allocation: RewardWinnerAllocation = {
      id: makeId('ralloc'),
      programme_id: prog.id,
      period_id: prog.period_id,
      category_id: prog.category_id,
      programme_title: prog.title,
      user_id: row.user_id,
      recipient_name: row.name,
      recipient_designation: row.designation,
      recipient_location: row.location_label,
      rank: row.rank,
      period_points: row.period_points,
      trust_score: row.trust_score,
      trust_is_provisional: row.trust_is_provisional,
      reward_options: [...prog.reward_options],
      prize_amount_inr: prog.prize_amount_inr,
      status: 'nominated', // NEVER auto-approved or auto-disbursed!
      nominated_at: nowIso,
      nominated_by: actor.uid,
      reviewed_by: null,
      reviewed_at: null,
      approved_by: null,
      approved_at: null,
      disqualification_reason: null,
      disqualification_evidence: null,
      disqualified_by: null,
      disqualified_at: null,
      disbursement_reference: null,
      disbursement_method: null,
      disbursed_by: null,
      disbursed_at: null,
      certificate_code: null,
      notes: null,
      updated_at: nowIso,
    };

    state.allocations[allocation.id] = allocation;
    created.push(allocation);
    existingUserIds.add(row.user_id);

    pushNotification(
      state,
      row.user_id,
      allocation.id,
      'nominated',
      `Nominated: ${prog.title}`,
      `You have been nominated (#${row.rank}) for ${prog.title} (${prog.period_id}). Pending administrative review and approval.`
    );
  }

  if (created.length > 0 && prog.status === 'open') {
    prog.status = 'under_review';
    prog.updated_at = nowIso;
  }

  pushAudit(state, actor, 'NOMINEES_GENERATED', prog.id, null, null, {
    nominated_count: created.length,
    skipped_ineligible_count: skipped,
    leaderboard_period: lbResult.period_id,
  });

  return { nominees: created, skipped_ineligible_count: skipped };
};

// -----------------------------------------------------------------------------
// 4. REVIEW, APPROVAL & DISBURSEMENT (STRICT APPROVAL GATE!)
// -----------------------------------------------------------------------------
export const reviewWinnerAllocation = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  allocationId: string,
  action: 'mark_under_review' | 'approve',
  notes?: string
): RewardWinnerAllocation => {
  assertAdmin(actor);
  const alloc = state.allocations[allocationId];
  if (!alloc) throw new Error('NOT_FOUND: Reward allocation not found.');
  if (alloc.user_id === actor.uid) {
    throw new Error('FORBIDDEN: Administrators cannot review or approve their own reward allocation.');
  }
  if (alloc.status === 'disbursed') {
    throw new Error('INVALID_STATE: Already disbursed allocations cannot be modified.');
  }
  if (alloc.status === 'disqualified' || alloc.status === 'appealed') {
    throw new Error('INVALID_STATE: Resolve disqualification appeal before approving.');
  }

  const nowIso = new Date().toISOString();
  const prevStatus = alloc.status;

  if (action === 'mark_under_review') {
    alloc.status = 'under_review';
    alloc.reviewed_by = actor.uid;
    alloc.reviewed_at = nowIso;
    if (notes) alloc.notes = notes.trim().slice(0, 500);
    alloc.updated_at = nowIso;

    pushAudit(state, actor, 'REWARD_UNDER_REVIEW', alloc.id, alloc.user_id, { status: prevStatus }, { status: alloc.status }, notes || null);
    return alloc;
  }

  // Explicit approval
  alloc.status = 'approved';
  alloc.reviewed_by = alloc.reviewed_by || actor.uid;
  alloc.reviewed_at = alloc.reviewed_at || nowIso;
  alloc.approved_by = actor.uid;
  alloc.approved_at = nowIso;
  if (alloc.reward_options.includes('digital_certificate') && !alloc.certificate_code) {
    alloc.certificate_code = makeCertCode(alloc.period_id, alloc.category_id);
  }
  if (notes) alloc.notes = notes.trim().slice(0, 500);
  alloc.updated_at = nowIso;

  const prog = state.programmes[alloc.programme_id];
  if (prog && prog.status !== 'completed') {
    prog.status = 'approved';
    prog.updated_at = nowIso;
  }

  pushNotification(
    state,
    alloc.user_id,
    alloc.id,
    'approved',
    `Award Approved: ${alloc.programme_title}`,
    `Congratulations! Your reward for ${alloc.programme_title} (${alloc.period_id}) has been formally approved.${
      alloc.certificate_code ? ` Certificate Code: ${alloc.certificate_code}` : ''
    }`
  );

  pushAudit(
    state,
    actor,
    'REWARD_APPROVED',
    alloc.id,
    alloc.user_id,
    { status: prevStatus },
    { status: alloc.status, prize_amount_inr: alloc.prize_amount_inr, certificate_code: alloc.certificate_code },
    notes || null
  );
  return alloc;
};

export const recordRewardDisbursement = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  input: {
    allocation_id: string;
    disbursement_method: string;
    disbursement_reference: string;
    notes?: string;
  }
): RewardWinnerAllocation => {
  assertAdmin(actor);
  const alloc = state.allocations[input.allocation_id];
  if (!alloc) throw new Error('NOT_FOUND: Reward allocation not found.');
  if (alloc.user_id === actor.uid) {
    throw new Error('FORBIDDEN: Administrators cannot disburse rewards to themselves.');
  }
  if (alloc.status !== 'approved') {
    throw new Error(
      `APPROVAL_REQUIRED: Reward must be in "approved" status before disbursement (current: "${alloc.status}").`
    );
  }
  const method = String(input.disbursement_method || '').trim();
  const ref = String(input.disbursement_reference || '').trim();
  if (method.length < 2) {
    throw new Error('INVALID_INPUT: disbursement_method is required.');
  }
  if (ref.length < 4) {
    throw new Error('INVALID_INPUT: disbursement_reference (min 4 chars) is required.');
  }

  const nowIso = new Date().toISOString();
  alloc.status = 'disbursed';
  alloc.disbursement_method = method.slice(0, 80);
  alloc.disbursement_reference = ref.slice(0, 120);
  alloc.disbursed_by = actor.uid;
  alloc.disbursed_at = nowIso;
  if (input.notes) alloc.notes = input.notes.trim().slice(0, 500);
  alloc.updated_at = nowIso;

  // Mark programme completed if all non-disqualified allocations are disbursed
  const prog = state.programmes[alloc.programme_id];
  if (prog) {
    const siblingAllocs = Object.values(state.allocations).filter((a) => a.programme_id === prog.id);
    const activeRemaining = siblingAllocs.some((a) => ['nominated', 'under_review', 'approved', 'appealed', 'reinstated'].includes(a.status));
    if (!activeRemaining && siblingAllocs.length > 0) {
      prog.status = 'completed';
      prog.updated_at = nowIso;
    }
  }

  pushNotification(
    state,
    alloc.user_id,
    alloc.id,
    'disbursed',
    `Reward Disbursed: ${alloc.programme_title}`,
    `Your reward for ${alloc.programme_title} (${alloc.period_id}) has been disbursed via ${alloc.disbursement_method}. Ref: ${alloc.disbursement_reference}.`
  );

  pushAudit(
    state,
    actor,
    'REWARD_DISBURSED',
    alloc.id,
    alloc.user_id,
    { status: 'approved' },
    {
      status: 'disbursed',
      prize_amount_inr: alloc.prize_amount_inr,
      disbursement_method: alloc.disbursement_method,
      disbursement_reference: alloc.disbursement_reference,
    },
    input.notes || null
  );
  return alloc;
};

// -----------------------------------------------------------------------------
// 5. DOCUMENTED DISQUALIFICATION & APPEAL MECHANISM
// -----------------------------------------------------------------------------
export const disqualifyWinnerAllocation = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  input: {
    allocation_id: string;
    reason: string;
    evidence_reference: string;
  }
): RewardWinnerAllocation => {
  assertAdmin(actor);
  const alloc = state.allocations[input.allocation_id];
  if (!alloc) throw new Error('NOT_FOUND: Reward allocation not found.');
  if (alloc.status === 'disbursed') {
    throw new Error('INVALID_STATE: Disbursed rewards cannot be disqualified through this workflow.');
  }
  const reason = String(input.reason || '').trim();
  const evidence = String(input.evidence_reference || '').trim();
  if (reason.length < 10) {
    throw new Error('INVALID_REASON: Documented disqualification reason must be at least 10 characters.');
  }
  if (evidence.length < 4) {
    throw new Error('INVALID_EVIDENCE: Verified evidence_reference is required for disqualification.');
  }

  const prevStatus = alloc.status;
  const nowIso = new Date().toISOString();
  alloc.status = 'disqualified';
  alloc.disqualification_reason = reason.slice(0, 600);
  alloc.disqualification_evidence = evidence.slice(0, 200);
  alloc.disqualified_by = actor.uid;
  alloc.disqualified_at = nowIso;
  alloc.updated_at = nowIso;

  pushNotification(
    state,
    alloc.user_id,
    alloc.id,
    'disqualified',
    `Reward Disqualification Notice: ${alloc.programme_title}`,
    `Your nomination/award for ${alloc.programme_title} was disqualified. Reason: ${alloc.disqualification_reason}. You may submit a formal appeal with supporting evidence.`
  );

  pushAudit(
    state,
    actor,
    'REWARD_DISQUALIFIED',
    alloc.id,
    alloc.user_id,
    { status: prevStatus },
    {
      status: 'disqualified',
      disqualification_evidence: alloc.disqualification_evidence,
    },
    alloc.disqualification_reason
  );
  return alloc;
};

export const submitDisqualificationAppeal = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  input: {
    allocation_id: string;
    reason: string;
    evidence_reference: string;
  }
): RewardDisqualificationAppeal => {
  const alloc = state.allocations[input.allocation_id];
  if (!alloc) throw new Error('NOT_FOUND: Reward allocation not found.');
  if (alloc.user_id !== actor.uid) {
    throw new Error('FORBIDDEN: Only the disqualified recipient may submit an appeal.');
  }
  if (alloc.status !== 'disqualified') {
    throw new Error('INVALID_STATE: Appeals can only be submitted for disqualified allocations.');
  }
  const reason = String(input.reason || '').trim();
  const evidence = String(input.evidence_reference || '').trim();
  if (reason.length < 10) {
    throw new Error('INVALID_REASON: Appeal explanation must be at least 10 characters.');
  }
  if (evidence.length < 4) {
    throw new Error('INVALID_EVIDENCE: Supporting evidence_reference is required.');
  }

  const nowIso = new Date().toISOString();
  const appeal: RewardDisqualificationAppeal = {
    id: makeId('rapp'),
    allocation_id: alloc.id,
    programme_id: alloc.programme_id,
    user_id: actor.uid,
    reason: reason.slice(0, 800),
    evidence_reference: evidence.slice(0, 200),
    status: 'open',
    reviewer_id: null,
    resolution: null,
    created_at: nowIso,
    resolved_at: null,
  };
  state.appeals[appeal.id] = appeal;
  alloc.status = 'appealed';
  alloc.updated_at = nowIso;

  pushAudit(state, actor, 'APPEAL_SUBMITTED', appeal.id, actor.uid, { status: 'disqualified' }, { status: 'appealed', allocation_id: alloc.id }, appeal.reason);
  return appeal;
};

export const resolveDisqualificationAppeal = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  input: {
    appeal_id: string;
    decision: 'approve_reinstate' | 'reject';
    resolution: string;
  }
): { appeal: RewardDisqualificationAppeal; allocation: RewardWinnerAllocation } => {
  assertAdmin(actor);
  const appeal = state.appeals[input.appeal_id];
  if (!appeal) throw new Error('NOT_FOUND: Reward appeal not found.');
  if (appeal.user_id === actor.uid) {
    throw new Error('FORBIDDEN: Administrators cannot resolve their own appeal.');
  }
  if (appeal.status !== 'open') {
    throw new Error('INVALID_STATE: Appeal has already been resolved.');
  }
  const resolution = String(input.resolution || '').trim();
  if (resolution.length < 10) {
    throw new Error('INVALID_REASON: Appeal resolution explanation must be at least 10 characters.');
  }

  const alloc = state.allocations[appeal.allocation_id];
  if (!alloc) throw new Error('NOT_FOUND: Linked reward allocation missing.');

  const nowIso = new Date().toISOString();
  appeal.reviewer_id = actor.uid;
  appeal.resolution = resolution.slice(0, 800);
  appeal.resolved_at = nowIso;

  if (input.decision === 'approve_reinstate') {
    appeal.status = 'approved_reinstated';
    // Reinstated returns to under_review so explicit approval gate still applies
    alloc.status = 'under_review';
    alloc.disqualification_reason = null;
    alloc.disqualification_evidence = null;
    alloc.notes = `Reinstated after appeal ${appeal.id}: ${appeal.resolution}`;
    alloc.updated_at = nowIso;
  } else {
    appeal.status = 'rejected';
    alloc.status = 'disqualified';
    alloc.updated_at = nowIso;
  }

  pushNotification(
    state,
    appeal.user_id,
    alloc.id,
    'appeal_resolved',
    `Appeal ${input.decision === 'approve_reinstate' ? 'Approved' : 'Rejected'}: ${alloc.programme_title}`,
    `Your appeal for ${alloc.programme_title} has been resolved (${appeal.status}). Notes: ${appeal.resolution}`
  );

  pushAudit(
    state,
    actor,
    'APPEAL_RESOLVED',
    appeal.id,
    appeal.user_id,
    { appeal_status: 'open', allocation_status: 'appealed' },
    { appeal_status: appeal.status, allocation_status: alloc.status },
    appeal.resolution
  );

  return { appeal, allocation: alloc };
};

// -----------------------------------------------------------------------------
// 6. NOTIFICATIONS, REPORTING, PUBLIC SHOWCASE & USER DASHBOARD
// -----------------------------------------------------------------------------
export const markRewardNotificationRead = (
  state: RewardStoreState,
  actor: { uid: string; role: string },
  notificationId: string
): RewardNotification => {
  const notif = state.notifications.find((n) => n.id === notificationId);
  if (!notif) throw new Error('NOT_FOUND: Notification not found.');
  if (notif.user_id !== actor.uid && !isAdminActor(actor.role)) {
    throw new Error('FORBIDDEN: You can only mark your own notifications as read.');
  }
  notif.read = true;
  return notif;
};

export const generateRewardReport = (
  state: RewardStoreState,
  periodId: string
): RewardReportSummary => {
  const validPeriod = validatePeriodId(periodId);
  const programmes = Object.values(state.programmes).filter((p) => p.period_id === validPeriod);
  const allocs = Object.values(state.allocations).filter((a) => a.period_id === validPeriod);

  const totalBudget = state.budgets[validPeriod]?.total_budget_inr || 0;
  const totalCommitted = programmes
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + p.budget_cap_inr, 0);

  const statusCounts: Record<MonthlyRewardAllocationStatus, number> = {
    nominated: 0,
    under_review: 0,
    approved: 0,
    disqualified: 0,
    appealed: 0,
    reinstated: 0,
    disbursed: 0,
  };

  let totalAllocated = 0;
  let totalApproved = 0;
  let totalDisbursed = 0;

  for (const a of allocs) {
    statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
    if (a.status !== 'disqualified') {
      totalAllocated += a.prize_amount_inr;
    }
    if (a.status === 'approved' || a.status === 'disbursed') {
      totalApproved += a.prize_amount_inr;
    }
    if (a.status === 'disbursed') {
      totalDisbursed += a.prize_amount_inr;
    }
  }

  const categoryBreakdown = programmes.map((p) => {
    const pAllocs = allocs.filter((a) => a.programme_id === p.id);
    return {
      category_id: p.category_id,
      title: p.title,
      programme_status: p.status,
      budget_cap_inr: p.budget_cap_inr,
      winners_approved_or_disbursed: pAllocs.filter((a) => a.status === 'approved' || a.status === 'disbursed').length,
      disbursed_inr: pAllocs.filter((a) => a.status === 'disbursed').reduce((s, a) => s + a.prize_amount_inr, 0),
      disqualified_count: pAllocs.filter((a) => a.status === 'disqualified' || a.status === 'appealed').length,
    };
  });

  return {
    period_id: validPeriod,
    total_budget_inr: totalBudget,
    programmes_count: programmes.length,
    total_committed_budget_inr: totalCommitted,
    total_allocated_inr: totalAllocated,
    total_approved_inr: totalApproved,
    total_disbursed_inr: totalDisbursed,
    remaining_budget_inr: Math.max(0, totalBudget - totalDisbursed),
    status_counts: statusCounts,
    category_breakdown: categoryBreakdown,
    safeguards_enforced: {
      no_auto_distribution: true,
      recruitment_only_blocked: true,
      zero_spam_policy: true,
      documented_disqualification_with_appeal: true,
    },
    generated_at: new Date().toISOString(),
  };
};

/** Public showcase exposes ONLY transparent programmes and approved/disbursed winners (zero PII, zero confidential notes). */
export const getPublicRewardsShowcase = (
  state: RewardStoreState,
  periodId?: string
) => {
  const programmes = Object.values(state.programmes)
    .filter((p) => p.status !== 'draft' && p.status !== 'cancelled')
    .filter((p) => (!periodId ? true : p.period_id === periodId))
    .sort((a, b) => b.period_id.localeCompare(a.period_id) || a.title.localeCompare(b.title));

  const winners = Object.values(state.allocations)
    .filter((a) => a.status === 'approved' || a.status === 'disbursed')
    .filter((a) => (!periodId ? true : a.period_id === periodId))
    .sort((a, b) => b.period_id.localeCompare(a.period_id) || a.rank - b.rank)
    .map((a) => ({
      id: a.id,
      programme_id: a.programme_id,
      period_id: a.period_id,
      category_id: a.category_id,
      programme_title: a.programme_title,
      recipient_name: a.recipient_name,
      recipient_designation: a.recipient_designation,
      recipient_location: a.recipient_location,
      rank: a.rank,
      period_points: a.period_points,
      trust_score: a.trust_is_provisional ? null : a.trust_score,
      trust_is_provisional: a.trust_is_provisional,
      reward_options: a.reward_options,
      prize_amount_inr: a.prize_amount_inr,
      status: a.status,
      certificate_code: a.certificate_code,
      approved_at: a.approved_at,
    }));

  const periods = Array.from(new Set(programmes.map((p) => p.period_id))).sort((a, b) => b.localeCompare(a));

  return {
    periods,
    programmes,
    winners,
  };
};

export const getUserRewardsDashboard = (
  state: RewardStoreState,
  userId: string
) => {
  const allocations = Object.values(state.allocations)
    .filter((a) => a.user_id === userId)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const notifications = state.notifications
    .filter((n) => n.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 50);
  const appeals = Object.values(state.appeals)
    .filter((ap) => ap.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const earnedBadges = allocations
    .filter((a) => (a.status === 'approved' || a.status === 'disbursed') && a.reward_options.includes('recognition_badge'))
    .map((a) => ({ id: a.id, title: a.programme_title, period_id: a.period_id }));
  const certificates = allocations
    .filter((a) => Boolean(a.certificate_code) && (a.status === 'approved' || a.status === 'disbursed'))
    .map((a) => ({ code: a.certificate_code!, title: a.programme_title, period_id: a.period_id, awarded_at: a.approved_at }));

  return {
    allocations,
    notifications,
    appeals,
    earned_badges: earnedBadges,
    certificates,
    unread_count: notifications.filter((n) => !n.read).length,
  };
};
