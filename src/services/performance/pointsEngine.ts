/**
 * Authoritative Performance Points Engine (Core Domain Logic)
 *
 * Designed to run exclusively on the authoritative backend (`server.ts`)
 * and inside automated unit tests. Zero frontend-only point awarding!
 *
 * Implements:
 *  - All 4 categories: Journalism, Team Development, Advertising, Community Impact
 *  - All 15 strict scoring, anti-spam, anti-duplicate, cap, refund & appeal rules
 *  - Complete immutable transaction & audit history
 */

import {
  ActivityCategory,
  ContentFormat,
  DisputeStatus,
  PerformanceActivityType,
  PerformanceAuditAction,
  PerformanceAuditLog,
  PerformanceDispute,
  PerformancePointRule,
  PerformancePointTransaction,
  PointTransactionStatus,
  UserPerformanceSummary,
  VerificationStatus,
} from '../../types/performance';

// -----------------------------------------------------------------------------
// DEFAULT STORY-LEVEL SHARED CAP (article + video + social for same story_id)
// -----------------------------------------------------------------------------
export const DEFAULT_STORY_POINT_CAP = 60;
export const DEFAULT_TEAM_MIN_RETENTION_DAYS = 30;
export const DEFAULT_AD_REVENUE_UNIT_INR = 1000;

export const JOURNALISM_ACTIVITY_TYPES: ReadonlySet<string> = new Set([
  PerformanceActivityType.NEWS_ARTICLE_APPROVED,
  PerformanceActivityType.GROUND_REPORT_APPROVED,
  PerformanceActivityType.VIDEO_REPORT_APPROVED,
  PerformanceActivityType.DOCUMENTARY_APPROVED,
  PerformanceActivityType.PHOTO_STORY_APPROVED,
  PerformanceActivityType.FACT_CHECK_VERIFIED,
  PerformanceActivityType.PUBLIC_ISSUE_REPORT_APPROVED,
  PerformanceActivityType.FOLLOW_UP_REPORT_APPROVED,
]);

export const TEAM_DEVELOPMENT_ACTIVITY_TYPES: ReadonlySet<string> = new Set([
  PerformanceActivityType.TRAINING_COMPLETED_VERIFIED,
  PerformanceActivityType.MENTORSHIP_SUCCESSFUL,
  PerformanceActivityType.ACTIVE_TRAINED_MEMBER_DEVELOPED,
  PerformanceActivityType.TEAM_DEVELOPMENT_TARGET_COMPLETED,
]);

export const ADVERTISING_ACTIVITY_TYPES: ReadonlySet<string> = new Set([
  PerformanceActivityType.ADVERTISING_REVENUE_VERIFIED,
  PerformanceActivityType.ADVERTISER_RENEWAL_SUCCESSFUL,
  PerformanceActivityType.ADVERTISING_CAMPAIGN_APPROVED,
]);

export const COMMUNITY_IMPACT_ACTIVITY_TYPES: ReadonlySet<string> = new Set([
  PerformanceActivityType.COMMUNITY_CAMPAIGN_APPROVED,
  PerformanceActivityType.PUBLIC_ISSUE_RESOLUTION_VERIFIED,
  PerformanceActivityType.AWARENESS_INITIATIVE_COMPLETED,
]);

// -----------------------------------------------------------------------------
// AUTHORITATIVE DEFAULT RULES (18 Activity Types Across 4 Categories)
// -----------------------------------------------------------------------------
export const createDefaultAuthoritativeRules = (
  createdBy: string = 'system',
  effectiveIso: string = new Date('2026-01-01T00:00:00.000Z').toISOString()
): PerformancePointRule[] => [
  // A. JOURNALISM
  {
    id: 'rule_news_article_approved',
    activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED,
    activity_category: ActivityCategory.JOURNALISM,
    points: 20,
    maximum_daily_limit: 5,
    maximum_monthly_limit: 80,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    story_point_cap: DEFAULT_STORY_POINT_CAP,
    description: 'Approved news article (editorial approval required)',
    is_configurable: true,
  },
  {
    id: 'rule_ground_report_approved',
    activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED,
    activity_category: ActivityCategory.JOURNALISM,
    points: 40,
    maximum_daily_limit: 3,
    maximum_monthly_limit: 40,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    story_point_cap: DEFAULT_STORY_POINT_CAP,
    description: 'Approved field ground report',
    is_configurable: true,
  },
  {
    id: 'rule_video_report_approved',
    activity_type: PerformanceActivityType.VIDEO_REPORT_APPROVED,
    activity_category: ActivityCategory.JOURNALISM,
    points: 25,
    maximum_daily_limit: 4,
    maximum_monthly_limit: 60,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    story_point_cap: DEFAULT_STORY_POINT_CAP,
    description: 'Approved video report (shares story-level cap with related article/social)',
    is_configurable: true,
  },
  {
    id: 'rule_documentary_approved',
    activity_type: PerformanceActivityType.DOCUMENTARY_APPROVED,
    activity_category: ActivityCategory.JOURNALISM,
    points: 50,
    maximum_daily_limit: 1,
    maximum_monthly_limit: 12,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    story_point_cap: 75,
    description: 'Approved documentary feature',
    is_configurable: true,
  },
  {
    id: 'rule_photo_story_approved',
    activity_type: PerformanceActivityType.PHOTO_STORY_APPROVED,
    activity_category: ActivityCategory.JOURNALISM,
    points: 10,
    maximum_daily_limit: 5,
    maximum_monthly_limit: 60,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    story_point_cap: DEFAULT_STORY_POINT_CAP,
    description: 'Approved photo story essay',
    is_configurable: true,
  },
  {
    id: 'rule_fact_check_verified',
    activity_type: PerformanceActivityType.FACT_CHECK_VERIFIED,
    activity_category: ActivityCategory.JOURNALISM,
    points: 20,
    maximum_daily_limit: 5,
    maximum_monthly_limit: 50,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    story_point_cap: DEFAULT_STORY_POINT_CAP,
    description: 'Verified fact-check contribution',
    is_configurable: true,
  },
  {
    id: 'rule_public_issue_report_approved',
    activity_type: PerformanceActivityType.PUBLIC_ISSUE_REPORT_APPROVED,
    activity_category: ActivityCategory.JOURNALISM,
    points: 25,
    maximum_daily_limit: 4,
    maximum_monthly_limit: 50,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    story_point_cap: DEFAULT_STORY_POINT_CAP,
    description: 'Approved public / civic issue report',
    is_configurable: true,
  },
  {
    id: 'rule_follow_up_report_approved',
    activity_type: PerformanceActivityType.FOLLOW_UP_REPORT_APPROVED,
    activity_category: ActivityCategory.JOURNALISM,
    points: 20,
    maximum_daily_limit: 4,
    maximum_monthly_limit: 40,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    story_point_cap: DEFAULT_STORY_POINT_CAP,
    description: 'Approved follow-up report tracking resolution or developments',
    is_configurable: true,
  },

  // B. TEAM DEVELOPMENT
  {
    id: 'rule_training_completed_verified',
    activity_type: PerformanceActivityType.TRAINING_COMPLETED_VERIFIED,
    activity_category: ActivityCategory.TEAM_DEVELOPMENT,
    points: 15,
    maximum_daily_limit: 2,
    maximum_monthly_limit: 10,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    min_retention_days: 0,
    description: 'Complete verified journalism/ethics training module',
    is_configurable: true,
  },
  {
    id: 'rule_mentorship_successful',
    activity_type: PerformanceActivityType.MENTORSHIP_SUCCESSFUL,
    activity_category: ActivityCategory.TEAM_DEVELOPMENT,
    points: 20,
    maximum_daily_limit: 2,
    maximum_monthly_limit: 10,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    min_retention_days: DEFAULT_TEAM_MIN_RETENTION_DAYS,
    description: 'Successful mentorship backed by active participation and retention',
    is_configurable: true,
  },
  {
    id: 'rule_active_trained_member_developed',
    activity_type: PerformanceActivityType.ACTIVE_TRAINED_MEMBER_DEVELOPED,
    activity_category: ActivityCategory.TEAM_DEVELOPMENT,
    points: 15,
    maximum_daily_limit: 3,
    maximum_monthly_limit: 15,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    min_retention_days: DEFAULT_TEAM_MIN_RETENTION_DAYS,
    description: 'Develop a verified, trained, retained active team member (not raw registration)',
    is_configurable: true,
  },
  {
    id: 'rule_team_development_target_completed',
    activity_type: PerformanceActivityType.TEAM_DEVELOPMENT_TARGET_COMPLETED,
    activity_category: ActivityCategory.TEAM_DEVELOPMENT,
    points: 50,
    maximum_daily_limit: 1,
    maximum_monthly_limit: 2,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    min_retention_days: DEFAULT_TEAM_MIN_RETENTION_DAYS,
    description: 'Complete verified monthly team development target (configurable points)',
    is_configurable: true,
  },

  // C. ADVERTISING
  {
    id: 'rule_advertising_revenue_verified',
    activity_type: PerformanceActivityType.ADVERTISING_REVENUE_VERIFIED,
    activity_category: ActivityCategory.ADVERTISING,
    points: 5,
    maximum_daily_limit: 100,
    maximum_monthly_limit: 1000,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    unit_amount_inr: DEFAULT_AD_REVENUE_UNIT_INR,
    description: '5 points per eligible Rs. 1,000 of verified net collected advertising revenue',
    is_configurable: true,
  },
  {
    id: 'rule_advertiser_renewal_successful',
    activity_type: PerformanceActivityType.ADVERTISER_RENEWAL_SUCCESSFUL,
    activity_category: ActivityCategory.ADVERTISING,
    points: 20,
    maximum_daily_limit: 5,
    maximum_monthly_limit: 30,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    description: 'Successful advertiser renewal with verified collected payment',
    is_configurable: true,
  },
  {
    id: 'rule_advertising_campaign_approved',
    activity_type: PerformanceActivityType.ADVERTISING_CAMPAIGN_APPROVED,
    activity_category: ActivityCategory.ADVERTISING,
    points: 30,
    maximum_daily_limit: 5,
    maximum_monthly_limit: 25,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    description: 'Approved verified advertising campaign (configurable points)',
    is_configurable: true,
  },

  // D. COMMUNITY IMPACT
  {
    id: 'rule_community_campaign_approved',
    activity_type: PerformanceActivityType.COMMUNITY_CAMPAIGN_APPROVED,
    activity_category: ActivityCategory.COMMUNITY_IMPACT,
    points: 30,
    maximum_daily_limit: 2,
    maximum_monthly_limit: 10,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    description: 'Approved verified community campaign',
    is_configurable: true,
  },
  {
    id: 'rule_public_issue_resolution_verified',
    activity_type: PerformanceActivityType.PUBLIC_ISSUE_RESOLUTION_VERIFIED,
    activity_category: ActivityCategory.COMMUNITY_IMPACT,
    points: 45,
    maximum_daily_limit: 3,
    maximum_monthly_limit: 20,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    description: 'Verified public issue resolution contribution (configurable points)',
    is_configurable: true,
  },
  {
    id: 'rule_awareness_initiative_completed',
    activity_type: PerformanceActivityType.AWARENESS_INITIATIVE_COMPLETED,
    activity_category: ActivityCategory.COMMUNITY_IMPACT,
    points: 35,
    maximum_daily_limit: 2,
    maximum_monthly_limit: 10,
    approval_required: true,
    active: true,
    effective_from: effectiveIso,
    created_by: createdBy,
    created_at: effectiveIso,
    description: 'Successful educational or social awareness initiative (configurable points)',
    is_configurable: true,
  },
];

// -----------------------------------------------------------------------------
// AUTHORIZED ACTOR & INPUT TYPES
// -----------------------------------------------------------------------------
export interface ScoringActor {
  uid: string;
  role: 'super_admin' | 'admin' | 'editor' | 'correspondent' | 'reporter' | 'user';
}

export interface ActivityEventInput {
  user_id: string;
  activity_id: string;
  activity_type: string;
  transaction_reference: string;
  occurred_at?: string;

  // Journalism / story-level sharing & quality flags
  story_id?: string | null;
  content_format?: ContentFormat;
  editorial_approved?: boolean;
  uploaded_only?: boolean;
  is_spam?: boolean;
  is_copied?: boolean;
  is_fraud?: boolean;

  // Team development verification flags
  is_raw_registration?: boolean;
  training_completed?: boolean;
  verified_active_participation?: boolean;
  retention_days?: number;

  // Advertising verified payment fields
  payment_status?: 'proposed' | 'pending' | 'collected' | 'cancelled' | 'refunded';
  payment_verified?: boolean;
  net_collected_inr?: number;

  // Community impact verification
  impact_verified?: boolean;

  // Optional custom points ONLY honored when explicitly enabled on configurable admin override
  // (Ignored for standard user activity events so clients cannot inject fake scores!)
  metadata?: Record<string, any>;
}

export interface AdminAdjustmentInput {
  user_id: string;
  points_delta: number;
  reason: string;
  reference_id?: string;
}

export interface RefundAdjustmentInput {
  original_transaction_id: string;
  refund_reference: string;
  refund_type: 'full_refund' | 'partial_refund' | 'cancelled';
  refunded_amount_inr?: number;
  reason: string;
}

export interface EngineEvaluationResult {
  accepted: boolean;
  duplicate?: boolean;
  points_awarded: number;
  transaction: PerformancePointTransaction;
  summary: UserPerformanceSummary;
  rejection_code?: string;
  rejection_reason?: string;
  story_cap_applied?: boolean;
}

export interface PointsEngineStoreState {
  rules: Record<string, PerformancePointRule>;
  transactions: Record<string, PerformancePointTransaction>;
  txLocks: Record<string, string>; // transaction_reference -> txId
  summaries: Record<string, UserPerformanceSummary>;
  disputes: Record<string, PerformanceDispute>;
  auditLogs: PerformanceAuditLog[];
}

export const createEmptyPointsStoreState = (
  seedRules: PerformancePointRule[] = createDefaultAuthoritativeRules()
): PointsEngineStoreState => {
  const rules: Record<string, PerformancePointRule> = {};
  for (const r of seedRules) {
    rules[r.id] = { ...r };
  }
  return {
    rules,
    transactions: {},
    txLocks: {},
    summaries: {},
    disputes: {},
    auditLogs: [],
  };
};

// -----------------------------------------------------------------------------
// HELPER UTILITIES
// -----------------------------------------------------------------------------
const makeId = (prefix: string): string => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
};

const getDayKey = (iso: string): string => iso.slice(0, 10); // YYYY-MM-DD
const getMonthKey = (iso: string): string => iso.slice(0, 7); // YYYY-MM

const isPrivilegedApprover = (role: ScoringActor['role']): boolean =>
  role === 'super_admin' || role === 'admin' || role === 'editor';

const isAdminRole = (role: ScoringActor['role']): boolean =>
  role === 'super_admin' || role === 'admin';

const getOrCreateSummary = (
  state: PointsEngineStoreState,
  userId: string,
  nowIso: string
): UserPerformanceSummary => {
  if (!state.summaries[userId]) {
    state.summaries[userId] = {
      user_id: userId,
      total_lifetime_points: 0,
      current_month_points: 0,
      previous_month_points: 0,
      current_rank: null,
      last_calculated_at: nowIso,
    };
  }
  return state.summaries[userId];
};

const appendAudit = (
  state: PointsEngineStoreState,
  entry: Omit<PerformanceAuditLog, 'id' | 'timestamp'>,
  nowIso: string
): PerformanceAuditLog => {
  const full: PerformanceAuditLog = {
    id: makeId('paud'),
    ...entry,
    timestamp: nowIso,
  };
  state.auditLogs.unshift(full);
  return full;
};

const findActiveRule = (
  state: PointsEngineStoreState,
  activityType: string
): PerformancePointRule | null => {
  const matches = Object.values(state.rules)
    .filter((r) => r.active && r.activity_type === activityType)
    .sort((a, b) => String(b.effective_from).localeCompare(String(a.effective_from)));
  return matches[0] || null;
};

const countApprovedInWindow = (
  state: PointsEngineStoreState,
  userId: string,
  activityType: string,
  keyPrefix: string,
  mode: 'day' | 'month'
): number => {
  return Object.values(state.transactions).filter((tx) => {
    if (tx.user_id !== userId) return false;
    if (tx.activity_type !== activityType) return false;
    if (tx.status !== PointTransactionStatus.APPROVED) return false;
    if (tx.is_admin_adjustment) return false;
    const txIso = String(tx.created_at);
    return (mode === 'day' ? getDayKey(txIso) : getMonthKey(txIso)) === keyPrefix;
  }).length;
};

const sumStoryPointsAwarded = (
  state: PointsEngineStoreState,
  storyId: string
): number => {
  return Object.values(state.transactions)
    .filter(
      (tx) =>
        tx.story_id === storyId &&
        tx.status === PointTransactionStatus.APPROVED &&
        tx.points_awarded > 0
    )
    .reduce((acc, tx) => acc + tx.points_awarded, 0);
};

const hasDuplicateStoryFormat = (
  state: PointsEngineStoreState,
  storyId: string,
  activityType: string,
  contentFormat?: ContentFormat
): boolean => {
  return Object.values(state.transactions).some((tx) => {
    if (tx.story_id !== storyId) return false;
    if (tx.status !== PointTransactionStatus.APPROVED) return false;
    if (tx.activity_type === activityType) return true;
    // Prevent awarding same format twice for the same story unless follow-up
    if (
      contentFormat &&
      contentFormat !== 'none' &&
      tx.content_format === contentFormat &&
      activityType !== PerformanceActivityType.FOLLOW_UP_REPORT_APPROVED
    ) {
      return true;
    }
    return false;
  });
};

const buildRejectedResult = (
  state: PointsEngineStoreState,
  actor: ScoringActor,
  input: ActivityEventInput,
  code: string,
  reason: string,
  nowIso: string,
  lockReference: boolean = false
): EngineEvaluationResult => {
  const tx: PerformancePointTransaction = {
    id: makeId('ptx_rej'),
    user_id: input.user_id,
    activity_id: input.activity_id,
    activity_type: input.activity_type,
    points_awarded: 0,
    status: PointTransactionStatus.REJECTED,
    verification_status:
      code === 'SPAM_DETECTED' || code === 'COPIED_CONTENT' || code === 'FRAUD_FLAGGED'
        ? VerificationStatus.FLAGGED
        : VerificationStatus.UNVERIFIED,
    approved_by: actor.uid,
    transaction_reference: input.transaction_reference,
    created_at: nowIso,
    story_id: input.story_id ?? null,
    content_format: input.content_format ?? 'none',
    rejection_reason: `${code}: ${reason}`,
    is_admin_adjustment: false,
    net_amount_inr: input.net_collected_inr ?? null,
  };

  state.transactions[tx.id] = tx;
  if (lockReference) {
    state.txLocks[input.transaction_reference] = tx.id;
  }

  const summary = getOrCreateSummary(state, input.user_id, nowIso);
  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.POINTS_REJECTED,
      affected_user_id: input.user_id,
      reference_id: tx.id,
      old_value: null,
      new_value: { activity_type: input.activity_type, rejection_code: code, reason },
    },
    nowIso
  );

  return {
    accepted: false,
    points_awarded: 0,
    transaction: tx,
    summary,
    rejection_code: code,
    rejection_reason: reason,
  };
};

// -----------------------------------------------------------------------------
// CORE AUTHORITATIVE POINT EVALUATION & AWARDING
// -----------------------------------------------------------------------------
export const processActivityEvent = (
  state: PointsEngineStoreState,
  actor: ScoringActor,
  input: ActivityEventInput
): EngineEvaluationResult => {
  const nowIso = input.occurred_at || new Date().toISOString();

  // Rule 14: Prevent users from awarding or manipulating their own points
  if (!isPrivilegedApprover(actor.role)) {
    throw new Error('FORBIDDEN: Only editor, admin, or super_admin may trigger authoritative scoring events.');
  }
  if (actor.uid === input.user_id && !isAdminRole(actor.role)) {
    return buildRejectedResult(
      state,
      actor,
      input,
      'SELF_APPROVAL_BLOCKED',
      'Contributors and editors cannot approve or award points to themselves.',
      nowIso
    );
  }

  // Validate required identifiers
  if (!input.user_id || !input.activity_id || !input.activity_type || !input.transaction_reference) {
    throw new Error('INVALID_INPUT: user_id, activity_id, activity_type, and transaction_reference are required.');
  }

  // Rule 4: Duplicate transaction_reference idempotency check
  const existingTxId = state.txLocks[input.transaction_reference];
  if (existingTxId && state.transactions[existingTxId]) {
    const existingTx = state.transactions[existingTxId];
    return {
      accepted: existingTx.status === PointTransactionStatus.APPROVED,
      duplicate: true,
      points_awarded: existingTx.points_awarded,
      transaction: existingTx,
      summary: getOrCreateSummary(state, input.user_id, nowIso),
      rejection_code: existingTx.status === PointTransactionStatus.REJECTED ? 'DUPLICATE_TRANSACTION' : undefined,
      rejection_reason: existingTx.rejection_reason || undefined,
    };
  }

  // Rule 1: Load active configurable rule from store (never trust frontend points)
  const rule = findActiveRule(state, input.activity_type);
  if (!rule) {
    return buildRejectedResult(
      state,
      actor,
      input,
      'RULE_NOT_ACTIVE',
      `No active scoring rule configured for activity_type "${input.activity_type}".`,
      nowIso
    );
  }

  // Rule 6: Reject spam, copied content, and fraudulent submissions immediately
  if (input.is_spam) {
    return buildRejectedResult(
      state,
      actor,
      input,
      'SPAM_DETECTED',
      'Submission rejected: flagged as spam.',
      nowIso,
      true
    );
  }
  if (input.is_copied) {
    return buildRejectedResult(
      state,
      actor,
      input,
      'COPIED_CONTENT',
      'Submission rejected: detected as copied or plagiarized content.',
      nowIso,
      true
    );
  }
  if (input.is_fraud) {
    return buildRejectedResult(
      state,
      actor,
      input,
      'FRAUD_FLAGGED',
      'Submission rejected: flagged for fraudulent activity.',
      nowIso,
      true
    );
  }

  // Rule 2 & Rule 3: Never award points for merely uploading content; journalism requires editorial approval
  if (input.uploaded_only) {
    return buildRejectedResult(
      state,
      actor,
      input,
      'CONTENT_NOT_APPROVED',
      'Points are not awarded for merely uploading or drafting content. Editorial approval is required.',
      nowIso
    );
  }

  if (JOURNALISM_ACTIVITY_TYPES.has(input.activity_type)) {
    if (input.editorial_approved !== true) {
      return buildRejectedResult(
        state,
        actor,
        input,
        'EDITORIAL_APPROVAL_REQUIRED',
        'Journalism points require explicit editorial approval.',
        nowIso
      );
    }

    // Rule 4: Prevent duplicate points for the same underlying news story & format
    if (input.story_id && hasDuplicateStoryFormat(state, input.story_id, input.activity_type, input.content_format)) {
      return buildRejectedResult(
        state,
        actor,
        input,
        'DUPLICATE_STORY_FORMAT',
        `Points have already been awarded for story "${input.story_id}" in this activity/format.`,
        nowIso,
        true
      );
    }
  }

  // Rule 7: Team development requires verified active participation, training & retention (not raw registrations)
  if (TEAM_DEVELOPMENT_ACTIVITY_TYPES.has(input.activity_type)) {
    if (input.is_raw_registration) {
      return buildRejectedResult(
        state,
        actor,
        input,
        'RAW_REGISTRATION_NOT_ELIGIBLE',
        'Raw registrations do not earn team growth points. Verified training and active participation are required.',
        nowIso,
        true
      );
    }
    if (input.training_completed !== true || input.verified_active_participation !== true) {
      return buildRejectedResult(
        state,
        actor,
        input,
        'TEAM_VERIFICATION_REQUIRED',
        'Team development points require both completed training and verified active participation.',
        nowIso
      );
    }
    const minRetention = rule.min_retention_days ?? 0;
    if ((input.retention_days ?? 0) < minRetention) {
      return buildRejectedResult(
        state,
        actor,
        input,
        'RETENTION_THRESHOLD_NOT_MET',
        `Minimum active retention of ${minRetention} days is required before awarding team development points.`,
        nowIso
      );
    }
  }

  // Rule 8: Advertising points strictly require verified collected payments (not proposed bookings)
  let computedPoints = rule.points;
  if (ADVERTISING_ACTIVITY_TYPES.has(input.activity_type)) {
    if (input.payment_status === 'proposed' || input.payment_status === 'pending') {
      return buildRejectedResult(
        state,
        actor,
        input,
        'BOOKING_NOT_COLLECTED',
        'Advertising points require verified collected payment, not proposed or pending bookings.',
        nowIso
      );
    }
    if (input.payment_status === 'cancelled' || input.payment_status === 'refunded') {
      return buildRejectedResult(
        state,
        actor,
        input,
        'PAYMENT_CANCELLED_OR_REFUNDED',
        'Cancelled or refunded advertising bookings are ineligible for points.',
        nowIso,
        true
      );
    }
    if (input.payment_status !== 'collected' || input.payment_verified !== true) {
      return buildRejectedResult(
        state,
        actor,
        input,
        'PAYMENT_VERIFICATION_REQUIRED',
        'Advertising points require verified net collected payment status.',
        nowIso
      );
    }

    if (input.activity_type === PerformanceActivityType.ADVERTISING_REVENUE_VERIFIED) {
      const unitInr = rule.unit_amount_inr && rule.unit_amount_inr > 0
        ? rule.unit_amount_inr
        : DEFAULT_AD_REVENUE_UNIT_INR;
      const netAmount = Number(input.net_collected_inr ?? 0);
      if (!Number.isFinite(netAmount) || netAmount < unitInr) {
        return buildRejectedResult(
          state,
          actor,
          input,
          'BELOW_MINIMUM_REVENUE_UNIT',
          `Minimum Rs. ${unitInr} verified net collected revenue is required to earn revenue points.`,
          nowIso
        );
      }
      const eligibleUnits = Math.floor(netAmount / unitInr);
      computedPoints = eligibleUnits * rule.points;
    }
  }

  // Community impact requires verified completion/resolution
  if (COMMUNITY_IMPACT_ACTIVITY_TYPES.has(input.activity_type)) {
    if (input.impact_verified !== true) {
      return buildRejectedResult(
        state,
        actor,
        input,
        'IMPACT_VERIFICATION_REQUIRED',
        'Community impact points require verified campaign approval or issue resolution confirmation.',
        nowIso
      );
    }
  }

  // Rule 13: Daily and Monthly scoring limits per user + activity_type
  const dailyCount = countApprovedInWindow(state, input.user_id, input.activity_type, getDayKey(nowIso), 'day');
  if (rule.maximum_daily_limit > 0 && dailyCount >= rule.maximum_daily_limit) {
    return buildRejectedResult(
      state,
      actor,
      input,
      'DAILY_LIMIT_EXCEEDED',
      `Daily limit (${rule.maximum_daily_limit}) reached for "${input.activity_type}".`,
      nowIso
    );
  }

  const monthlyCount = countApprovedInWindow(state, input.user_id, input.activity_type, getMonthKey(nowIso), 'month');
  if (rule.maximum_monthly_limit > 0 && monthlyCount >= rule.maximum_monthly_limit) {
    return buildRejectedResult(
      state,
      actor,
      input,
      'MONTHLY_LIMIT_EXCEEDED',
      `Monthly limit (${rule.maximum_monthly_limit}) reached for "${input.activity_type}".`,
      nowIso
    );
  }

  // Rule 5: Story-level shared cap across related article, video, and social formats
  let storyCapApplied = false;
  if (input.story_id && rule.story_point_cap && rule.story_point_cap > 0) {
    const alreadyOnStory = sumStoryPointsAwarded(state, input.story_id);
    const remaining = Math.max(0, rule.story_point_cap - alreadyOnStory);
    if (remaining <= 0) {
      return buildRejectedResult(
        state,
        actor,
        input,
        'STORY_POINT_CAP_REACHED',
        `Shared story-level cap (${rule.story_point_cap} pts) already reached for story "${input.story_id}".`,
        nowIso,
        true
      );
    }
    if (computedPoints > remaining) {
      computedPoints = remaining;
      storyCapApplied = true;
    }
  }

  // Commit transaction, lock, summary update, and immutable audit log atomically
  const txId = makeId('ptx');
  const prevSummary = getOrCreateSummary(state, input.user_id, nowIso);
  const oldSnapshot = {
    total_lifetime_points: prevSummary.total_lifetime_points,
    current_month_points: prevSummary.current_month_points,
  };

  const tx: PerformancePointTransaction = {
    id: txId,
    user_id: input.user_id,
    activity_id: input.activity_id,
    activity_type: input.activity_type,
    points_awarded: computedPoints,
    status: PointTransactionStatus.APPROVED,
    verification_status: VerificationStatus.VERIFIED,
    approved_by: actor.uid,
    transaction_reference: input.transaction_reference,
    created_at: nowIso,
    story_id: input.story_id ?? null,
    content_format: input.content_format ?? 'none',
    rejection_reason: storyCapApplied
      ? `STORY_CAP_PARTIAL: Capped to remaining story-level allowance (${rule.story_point_cap} pts max).`
      : null,
    is_admin_adjustment: false,
    net_amount_inr: input.net_collected_inr ?? null,
  };

  state.transactions[txId] = tx;
  state.txLocks[input.transaction_reference] = txId;

  const updatedSummary: UserPerformanceSummary = {
    ...prevSummary,
    total_lifetime_points: prevSummary.total_lifetime_points + computedPoints,
    current_month_points: prevSummary.current_month_points + computedPoints,
    last_calculated_at: nowIso,
  };
  state.summaries[input.user_id] = updatedSummary;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.POINTS_AWARDED,
      affected_user_id: input.user_id,
      reference_id: txId,
      old_value: oldSnapshot,
      new_value: {
        activity_type: input.activity_type,
        points_awarded: computedPoints,
        transaction_reference: input.transaction_reference,
        story_cap_applied: storyCapApplied,
      },
    },
    nowIso
  );

  return {
    accepted: true,
    points_awarded: computedPoints,
    transaction: tx,
    summary: updatedSummary,
    story_cap_applied: storyCapApplied,
  };
};

// -----------------------------------------------------------------------------
// RULE 9: CANCELLED & REFUNDED TRANSACTION ADJUSTMENTS (NO DELETION)
// -----------------------------------------------------------------------------
export const processRefundOrCancellation = (
  state: PointsEngineStoreState,
  actor: ScoringActor,
  input: RefundAdjustmentInput
): { original: PerformancePointTransaction; adjustment: PerformancePointTransaction; summary: UserPerformanceSummary } => {
  if (!isAdminRole(actor.role)) {
    throw new Error('FORBIDDEN: Only admin or super_admin may process refund/cancellation point adjustments.');
  }
  const orig = state.transactions[input.original_transaction_id];
  if (!orig) {
    throw new Error(`NOT_FOUND: Transaction "${input.original_transaction_id}" not found.`);
  }
  if (orig.activity_type === PerformanceActivityType.REVENUE_REFUND_ADJUSTMENT) {
    throw new Error('INVALID_STATE: Cannot refund a refund adjustment transaction.');
  }
  if (orig.status === PointTransactionStatus.REJECTED) {
    throw new Error('INVALID_STATE: Cannot refund a rejected transaction.');
  }
  if (orig.status === PointTransactionStatus.REVERSED && input.refund_type !== 'partial_refund') {
    throw new Error('ALREADY_REVERSED: Full cancellation/refund already processed for this transaction.');
  }
  if (state.txLocks[input.refund_reference]) {
    throw new Error('DUPLICATE_REFUND_REFERENCE: Refund adjustment already recorded.');
  }
  if (
    input.refund_type !== 'full_refund' &&
    input.refund_type !== 'partial_refund' &&
    input.refund_type !== 'cancelled'
  ) {
    throw new Error('INVALID_REFUND_TYPE: Must be full_refund, partial_refund, or cancelled.');
  }

  const nowIso = new Date().toISOString();
  const alreadyDeducted = Object.values(state.transactions)
    .filter(
      (tx) =>
        tx.activity_type === PerformanceActivityType.REVENUE_REFUND_ADJUSTMENT &&
        tx.activity_id === orig.activity_id &&
        tx.user_id === orig.user_id &&
        tx.status === PointTransactionStatus.APPROVED
    )
    .reduce((sum, tx) => sum + Math.abs(tx.points_awarded), 0);
  const remainingRefundable = Math.max(0, orig.points_awarded - alreadyDeducted);
  if (remainingRefundable <= 0) {
    throw new Error('ALREADY_REVERSED: Original awarded points have already been fully refunded.');
  }

  let deductPoints = remainingRefundable;

  if (
    input.refund_type === 'partial_refund' &&
    typeof input.refunded_amount_inr === 'number' &&
    orig.activity_type === PerformanceActivityType.ADVERTISING_REVENUE_VERIFIED
  ) {
    const rule = findActiveRule(state, orig.activity_type);
    const unitInr = rule?.unit_amount_inr || DEFAULT_AD_REVENUE_UNIT_INR;
    const ptsPerUnit = rule?.points ?? 5;
    const rawUnits = Math.floor(Math.max(0, input.refunded_amount_inr) / unitInr);
    deductPoints = Math.min(remainingRefundable, rawUnits * ptsPerUnit);
  }

  if (input.refund_type !== 'partial_refund' || deductPoints >= remainingRefundable) {
    orig.status = PointTransactionStatus.REVERSED;
    orig.verification_status = VerificationStatus.FLAGGED;
    orig.approved_by = actor.uid;
    orig.rejection_reason = `${input.refund_type.toUpperCase()}: ${input.reason}`;
  }

  const adjTx: PerformancePointTransaction = {
    id: makeId('ptx_refund'),
    user_id: orig.user_id,
    activity_id: orig.activity_id,
    activity_type: PerformanceActivityType.REVENUE_REFUND_ADJUSTMENT,
    points_awarded: -Math.abs(deductPoints),
    status: PointTransactionStatus.APPROVED,
    verification_status: VerificationStatus.VERIFIED,
    approved_by: actor.uid,
    transaction_reference: input.refund_reference,
    created_at: nowIso,
    story_id: orig.story_id ?? null,
    content_format: orig.content_format ?? 'none',
    is_admin_adjustment: false,
    adjustment_reason: `${input.refund_type}: ${input.reason}`,
    net_amount_inr: typeof input.refunded_amount_inr === 'number' ? -Math.abs(input.refunded_amount_inr) : null,
  };

  state.transactions[adjTx.id] = adjTx;
  state.txLocks[input.refund_reference] = adjTx.id;

  const prevSummary = getOrCreateSummary(state, orig.user_id, nowIso);
  const oldSnapshot = {
    total_lifetime_points: prevSummary.total_lifetime_points,
    current_month_points: prevSummary.current_month_points,
  };

  const nextSummary: UserPerformanceSummary = {
    ...prevSummary,
    total_lifetime_points: prevSummary.total_lifetime_points - Math.abs(deductPoints),
    current_month_points: prevSummary.current_month_points - Math.abs(deductPoints),
    last_calculated_at: nowIso,
  };
  state.summaries[orig.user_id] = nextSummary;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.POINTS_REVERSED,
      affected_user_id: orig.user_id,
      reference_id: orig.id,
      old_value: oldSnapshot,
      new_value: {
        refund_type: input.refund_type,
        points_deducted: Math.abs(deductPoints),
        adjustment_tx_id: adjTx.id,
        reason: input.reason,
      },
    },
    nowIso
  );

  return { original: orig, adjustment: adjTx, summary: nextSummary };
};

// -----------------------------------------------------------------------------
// RULE 15: SEPARATE ADMIN ADJUSTMENTS WITH MANDATORY REASON & AUDIT LOG
// -----------------------------------------------------------------------------
export const applyAdminAdjustment = (
  state: PointsEngineStoreState,
  actor: ScoringActor,
  input: AdminAdjustmentInput
): { transaction: PerformancePointTransaction; summary: UserPerformanceSummary } => {
  if (!isAdminRole(actor.role)) {
    throw new Error('FORBIDDEN: Only admin or super_admin may issue manual point adjustments.');
  }
  if (!input.reason || input.reason.trim().length < 10) {
    throw new Error('INVALID_REASON: Admin adjustments require a clear reason (at least 10 characters).');
  }
  if (!Number.isFinite(input.points_delta) || input.points_delta === 0) {
    throw new Error('INVALID_POINTS: points_delta must be a non-zero finite number.');
  }
  if (Math.abs(input.points_delta) > 5000) {
    throw new Error('OUT_OF_BOUNDS: Manual adjustment cannot exceed +/-5000 points per transaction.');
  }

  const nowIso = new Date().toISOString();
  const txRef = input.reference_id || `admin_adj:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;
  if (state.txLocks[txRef]) {
    throw new Error('DUPLICATE_TRANSACTION: Adjustment reference already exists.');
  }

  const tx: PerformancePointTransaction = {
    id: makeId('ptx_adj'),
    user_id: input.user_id,
    activity_id: input.reference_id || 'manual_adjustment',
    activity_type: PerformanceActivityType.ADMIN_MANUAL_ADJUSTMENT,
    points_awarded: input.points_delta,
    status: PointTransactionStatus.APPROVED,
    verification_status: VerificationStatus.VERIFIED,
    approved_by: actor.uid,
    transaction_reference: txRef,
    created_at: nowIso,
    is_admin_adjustment: true,
    adjustment_reason: input.reason.trim(),
  };

  state.transactions[tx.id] = tx;
  state.txLocks[txRef] = tx.id;

  const prevSummary = getOrCreateSummary(state, input.user_id, nowIso);
  const oldSnapshot = {
    total_lifetime_points: prevSummary.total_lifetime_points,
    current_month_points: prevSummary.current_month_points,
  };
  const nextSummary: UserPerformanceSummary = {
    ...prevSummary,
    total_lifetime_points: prevSummary.total_lifetime_points + input.points_delta,
    current_month_points: prevSummary.current_month_points + input.points_delta,
    last_calculated_at: nowIso,
  };
  state.summaries[input.user_id] = nextSummary;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.ADMIN_ADJUSTMENT,
      affected_user_id: input.user_id,
      reference_id: tx.id,
      old_value: oldSnapshot,
      new_value: {
        points_delta: input.points_delta,
        reason: input.reason.trim(),
        is_admin_adjustment: true,
      },
    },
    nowIso
  );

  return { transaction: tx, summary: nextSummary };
};

// -----------------------------------------------------------------------------
// RULE 1: ADMIN CONFIGURABLE SCORING RULES
// -----------------------------------------------------------------------------
export const updatePointRule = (
  state: PointsEngineStoreState,
  actor: ScoringActor,
  ruleId: string,
  patch: Partial<
    Pick<
      PerformancePointRule,
      | 'points'
      | 'maximum_daily_limit'
      | 'maximum_monthly_limit'
      | 'active'
      | 'approval_required'
      | 'story_point_cap'
      | 'unit_amount_inr'
      | 'min_retention_days'
      | 'description'
    >
  >
): PerformancePointRule => {
  if (!isAdminRole(actor.role)) {
    throw new Error('FORBIDDEN: Only admin or super_admin may update scoring rules.');
  }
  const existing = state.rules[ruleId];
  if (!existing) {
    throw new Error(`NOT_FOUND: Rule "${ruleId}" not found.`);
  }
  if (patch.points !== undefined && (!Number.isFinite(patch.points) || patch.points < -10000 || patch.points > 10000)) {
    throw new Error('INVALID_POINTS: Rule points must be between -10000 and 10000.');
  }
  if (patch.maximum_daily_limit !== undefined && (!Number.isFinite(patch.maximum_daily_limit) || patch.maximum_daily_limit < 0)) {
    throw new Error('INVALID_LIMIT: maximum_daily_limit must be a non-negative finite number.');
  }
  if (patch.maximum_monthly_limit !== undefined && (!Number.isFinite(patch.maximum_monthly_limit) || patch.maximum_monthly_limit < 0)) {
    throw new Error('INVALID_LIMIT: maximum_monthly_limit must be a non-negative finite number.');
  }
  if (
    patch.story_point_cap !== undefined &&
    patch.story_point_cap !== null &&
    (!Number.isFinite(patch.story_point_cap) || patch.story_point_cap < 0)
  ) {
    throw new Error('INVALID_LIMIT: story_point_cap must be a non-negative finite number or null.');
  }
  if (
    patch.unit_amount_inr !== undefined &&
    patch.unit_amount_inr !== null &&
    (!Number.isFinite(patch.unit_amount_inr) || patch.unit_amount_inr <= 0)
  ) {
    throw new Error('INVALID_LIMIT: unit_amount_inr must be a positive finite number or null.');
  }
  if (
    patch.min_retention_days !== undefined &&
    patch.min_retention_days !== null &&
    (!Number.isFinite(patch.min_retention_days) || patch.min_retention_days < 0)
  ) {
    throw new Error('INVALID_LIMIT: min_retention_days must be a non-negative finite number or null.');
  }

  const nowIso = new Date().toISOString();
  const oldVal = { ...existing };
  const updated: PerformancePointRule = {
    ...existing,
    ...patch,
    effective_from: nowIso,
  };
  state.rules[ruleId] = updated;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.RULE_UPDATED,
      affected_user_id: null,
      reference_id: ruleId,
      old_value: oldVal,
      new_value: updated,
    },
    nowIso
  );

  return updated;
};

// -----------------------------------------------------------------------------
// RULE 12: AUTHORIZED APPEALS / DISPUTES WORKFLOW
// -----------------------------------------------------------------------------
export const submitDisputeAppeal = (
  state: PointsEngineStoreState,
  actor: ScoringActor,
  input: { transaction_id: string; dispute_reason: string; evidence?: string | null }
): PerformanceDispute => {
  const tx = state.transactions[input.transaction_id];
  if (!tx) throw new Error(`NOT_FOUND: Transaction "${input.transaction_id}" not found.`);
  if (tx.user_id !== actor.uid && !isAdminRole(actor.role)) {
    throw new Error('FORBIDDEN: You can only appeal your own point transactions.');
  }
  if (!input.dispute_reason || input.dispute_reason.trim().length < 5) {
    throw new Error('INVALID_REASON: Dispute reason must be at least 5 characters.');
  }

  const nowIso = new Date().toISOString();
  const dispute: PerformanceDispute = {
    id: makeId('pdisp'),
    user_id: tx.user_id,
    transaction_id: tx.id,
    dispute_reason: input.dispute_reason.trim(),
    evidence: input.evidence?.trim() || null,
    status: DisputeStatus.OPEN,
    resolution: null,
    reviewed_by: null,
    created_at: nowIso,
  };
  state.disputes[dispute.id] = dispute;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.DISPUTE_OPENED,
      affected_user_id: tx.user_id,
      reference_id: dispute.id,
      old_value: null,
      new_value: { transaction_id: tx.id, dispute_reason: dispute.dispute_reason },
    },
    nowIso
  );

  return dispute;
};

export const reviewDisputeAppeal = (
  state: PointsEngineStoreState,
  actor: ScoringActor,
  input: {
    dispute_id: string;
    decision: 'approve' | 'reject';
    resolution: string;
    award_points_override?: number;
  }
): { dispute: PerformanceDispute; adjustment?: PerformancePointTransaction } => {
  if (!isAdminRole(actor.role)) {
    throw new Error('FORBIDDEN: Only admin or super_admin may resolve performance appeals.');
  }
  const dispute = state.disputes[input.dispute_id];
  if (!dispute) throw new Error(`NOT_FOUND: Dispute "${input.dispute_id}" not found.`);
  if (dispute.status !== DisputeStatus.OPEN && dispute.status !== DisputeStatus.UNDER_REVIEW) {
    throw new Error('INVALID_STATE: Dispute is already closed.');
  }
  if (!input.resolution || input.resolution.trim().length < 5) {
    throw new Error('INVALID_RESOLUTION: Resolution explanation is required.');
  }

  const nowIso = new Date().toISOString();
  let adjustment: PerformancePointTransaction | undefined;

  if (input.decision === 'approve' && typeof input.award_points_override === 'number' && input.award_points_override !== 0) {
    const res = applyAdminAdjustment(state, actor, {
      user_id: dispute.user_id,
      points_delta: input.award_points_override,
      reason: `Appeal approved (${dispute.id}): ${input.resolution.trim()}`,
      reference_id: `appeal:${dispute.id}`,
    });
    adjustment = res.transaction;
  }

  const oldStatus = dispute.status;
  dispute.status =
    input.decision === 'approve' ? DisputeStatus.RESOLVED_APPROVED : DisputeStatus.RESOLVED_REJECTED;
  dispute.resolution = input.resolution.trim();
  dispute.reviewed_by = actor.uid;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.DISPUTE_RESOLVED,
      affected_user_id: dispute.user_id,
      reference_id: dispute.id,
      old_value: { status: oldStatus },
      new_value: {
        status: dispute.status,
        resolution: dispute.resolution,
        adjustment_tx_id: adjustment?.id || null,
      },
    },
    nowIso
  );

  return { dispute, adjustment };
};
