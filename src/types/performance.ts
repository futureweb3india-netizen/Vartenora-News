/**
 * Media Performance, Trust Score & Leaderboard System — Database Types
 * Additive Schema Migration v1 (Reuses existing Firebase Firestore + Auth User UIDs)
 *
 * Naming follows snake_case field conventions requested by the database specification
 * while referencing existing `/users/{uid}` and location hierarchy IDs.
 */

export type FirestoreTimestampValue = any; // Timestamp | FieldValue | ISO string (local fallback)

/**
 * Shared validation bounds synchronized with `firebase-blueprint.json` and `firestore.rules`.
 */
export const PERFORMANCE_VALIDATION_BOUNDS = {
  ID_REGEX: /^[a-zA-Z0-9_-]{3,128}$/,
  TX_REF_REGEX: /^[a-zA-Z0-9_:.-]{6,160}$/,
  PERIOD_KEY_REGEX: /^\d{4}-(0[1-9]|1[0-2])(-Q[1-4])?$/,
  MAX_SHORT_TEXT: 200,
  MAX_DESCRIPTION_TEXT: 2000,
  MAX_EVIDENCE_TEXT: 1500,
  MAX_POINTS_PER_RULE: 10000,
  MIN_POINTS_PER_TX: -10000,
  MAX_POINTS_PER_TX: 10000,
  MIN_TRUST_SCORE: 0,
  MAX_TRUST_SCORE: 100,
} as const;

// -----------------------------------------------------------------------------
// ENUMS & DOMAIN UNIONS
// -----------------------------------------------------------------------------

export enum ActivityCategory {
  EDITORIAL = 'editorial',
  JOURNALISM = 'journalism',
  TEAM_DEVELOPMENT = 'team_development',
  CIVIC_IMPACT = 'civic_impact',
  COMMUNITY_IMPACT = 'community_impact',
  ADVERTISING = 'advertising',
  FRANCHISE = 'franchise',
  FREELANCE = 'freelance',
  COMMUNITY = 'community',
  PENALTY = 'penalty',
}

export enum PerformanceActivityType {
  // A. JOURNALISM
  NEWS_ARTICLE_APPROVED = 'news_article_approved',
  GROUND_REPORT_APPROVED = 'ground_report_approved',
  VIDEO_REPORT_APPROVED = 'video_report_approved',
  DOCUMENTARY_APPROVED = 'documentary_approved',
  PHOTO_STORY_APPROVED = 'photo_story_approved',
  FACT_CHECK_VERIFIED = 'fact_check_verified',
  PUBLIC_ISSUE_REPORT_APPROVED = 'public_issue_report_approved',
  FOLLOW_UP_REPORT_APPROVED = 'follow_up_report_approved',

  // B. TEAM DEVELOPMENT
  TRAINING_COMPLETED_VERIFIED = 'training_completed_verified',
  MENTORSHIP_SUCCESSFUL = 'mentorship_successful',
  ACTIVE_TRAINED_MEMBER_DEVELOPED = 'active_trained_member_developed',
  TEAM_DEVELOPMENT_TARGET_COMPLETED = 'team_development_target_completed',

  // C. ADVERTISING
  ADVERTISING_REVENUE_VERIFIED = 'advertising_revenue_verified',
  ADVERTISER_RENEWAL_SUCCESSFUL = 'advertiser_renewal_successful',
  ADVERTISING_CAMPAIGN_APPROVED = 'advertising_campaign_approved',

  // D. COMMUNITY IMPACT
  COMMUNITY_CAMPAIGN_APPROVED = 'community_campaign_approved',
  PUBLIC_ISSUE_RESOLUTION_VERIFIED = 'public_issue_resolution_verified',
  AWARENESS_INITIATIVE_COMPLETED = 'awareness_initiative_completed',

  // Admin / System
  ADMIN_MANUAL_ADJUSTMENT = 'admin_manual_adjustment',
  REVENUE_REFUND_ADJUSTMENT = 'revenue_refund_adjustment',
}

export type ContentFormat = 'article' | 'video' | 'social' | 'documentary' | 'photo' | 'none';

export enum PointTransactionStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  REVERSED = 'reversed',
}

export enum VerificationStatus {
  UNVERIFIED = 'unverified',
  PENDING_REVIEW = 'pending_review',
  VERIFIED = 'verified',
  FLAGGED = 'flagged',
}

export enum LeaderboardPeriodType {
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  ANNUAL = 'annual',
}

export enum LeaderboardPeriodStatus {
  OPEN = 'open',
  CLOSED = 'closed',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

export enum LeaderboardRoleCategory {
  ALL = 'all',
  FRANCHISE = 'franchise',
  REPORTER = 'reporter',
  CORRESPONDENT = 'correspondent',
  FREELANCER = 'freelancer',
  ADVERTISING = 'advertising',
}

export enum GeographicalLevel {
  NATIONAL = 'national',
  STATE = 'state',
  DISTRICT = 'district',
  BLOCK = 'block',
  VILLAGE = 'village',
}

export enum RewardType {
  CASH_STIPEND = 'cash_stipend',
  AD_CREDIT = 'ad_credit',
  VERIFIED_BADGE = 'verified_badge',
  CERTIFICATE = 'certificate',
  HOMEPAGE_SPOTLIGHT = 'homepage_spotlight',
  TROPHY = 'trophy',
}

export enum RewardAllocationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  AWARDED = 'awarded',
  ON_HOLD = 'on_hold',
  REJECTED = 'rejected',
}

export enum DisputeStatus {
  OPEN = 'open',
  UNDER_REVIEW = 'under_review',
  RESOLVED_APPROVED = 'resolved_approved',
  RESOLVED_REJECTED = 'resolved_rejected',
  WITHDRAWN = 'withdrawn',
}

export enum PerformanceAuditAction {
  RULE_CREATED = 'rule_created',
  RULE_UPDATED = 'rule_updated',
  RULE_DEACTIVATED = 'rule_deactivated',
  POINTS_AWARDED = 'points_awarded',
  POINTS_APPROVED = 'points_approved',
  POINTS_REJECTED = 'points_rejected',
  POINTS_REVERSED = 'points_reversed',
  ADMIN_ADJUSTMENT = 'admin_adjustment',
  SUMMARY_RECALCULATED = 'summary_recalculated',
  TRUST_CALCULATED = 'trust_calculated',
  TRUST_OVERRIDDEN = 'trust_overridden',
  PERIOD_CREATED = 'period_created',
  PERIOD_CLOSED = 'period_closed',
  PERIOD_PUBLISHED = 'period_published',
  REWARD_DEFINED = 'reward_defined',
  REWARD_ALLOCATED = 'reward_allocated',
  REWARD_APPROVED = 'reward_approved',
  REWARD_AWARDED = 'reward_awarded',
  DISPUTE_OPENED = 'dispute_opened',
  DISPUTE_RESOLVED = 'dispute_resolved',
  MIGRATION_APPLIED = 'migration_applied',
  MIGRATION_ROLLED_BACK = 'migration_rolled_back',
}

// -----------------------------------------------------------------------------
// 1. performance_point_rules
// -----------------------------------------------------------------------------
export interface PerformancePointRule {
  id: string;
  activity_type: string;
  activity_category: ActivityCategory;
  points: number;
  maximum_daily_limit: number;
  maximum_monthly_limit: number;
  approval_required: boolean;
  active: boolean;
  effective_from: FirestoreTimestampValue;
  /** FK -> users/{uid} */
  created_by: string;
  created_at: FirestoreTimestampValue;
  /** Additive rollback marker (optional, set only on seeded migration records) */
  migration_version?: string | null;
  /** Optional shared point cap across article/video/social formats for the same underlying story */
  story_point_cap?: number | null;
  /** Optional billing unit for revenue rules (e.g., 1000 for "5 pts per Rs. 1,000 net collected") */
  unit_amount_inr?: number | null;
  /** Optional retention requirement in days for team development verification */
  min_retention_days?: number | null;
  /** Optional human-readable description shown in Admin Scoring Config */
  description?: string | null;
  /** Whether points can be configured freely by admin */
  is_configurable?: boolean;
}

// -----------------------------------------------------------------------------
// 2. performance_point_transactions (Append-only ledger; duplicate-guarded)
// -----------------------------------------------------------------------------
export interface PerformancePointTransaction {
  id: string;
  /** FK -> users/{uid} */
  user_id: string;
  /** Logical FK -> news/{id} | civic_issues/{id} | advertisements/{id} | assignments/{id} */
  activity_id: string;
  activity_type: string;
  points_awarded: number;
  status: PointTransactionStatus;
  verification_status: VerificationStatus;
  /** FK -> users/{uid} (nullable until approved) */
  approved_by: string | null;
  /** Unique idempotency key preventing duplicate point transactions */
  transaction_reference: string;
  created_at: FirestoreTimestampValue;
  /** Optional underlying news story ID shared across article/video/social formats */
  story_id?: string | null;
  /** Optional format tied to story_id for shared story-level cap tracking */
  content_format?: ContentFormat | null;
  /** Clear human/code reason when transaction is rejected or reversed */
  rejection_reason?: string | null;
  /** True only for explicit admin manual adjustments (kept distinct from earned points) */
  is_admin_adjustment?: boolean;
  /** Mandatory explanation for admin adjustments or refund reversals */
  adjustment_reason?: string | null;
  /** Verified net collected revenue in INR (for advertising transactions) */
  net_amount_inr?: number | null;
}

// Duplicate-prevention sentinel doc stored in `performance_tx_locks/{lockKey}`
export interface PerformanceTxLock {
  id: string;
  transaction_id: string;
  transaction_reference: string;
  user_id: string;
  created_at: FirestoreTimestampValue;
}

// -----------------------------------------------------------------------------
// 3. user_performance_summaries (Doc ID == user_id for 1:1 relation)
// -----------------------------------------------------------------------------
export interface UserPerformanceSummary {
  /** PK / FK -> users/{uid} */
  user_id: string;
  total_lifetime_points: number;
  current_month_points: number;
  previous_month_points: number;
  current_rank: number | null;
  last_calculated_at: FirestoreTimestampValue;
}

// -----------------------------------------------------------------------------
// 4. trust_score_records (Doc ID == user_id for 1:1 relation with users/{uid})
// -----------------------------------------------------------------------------
export interface TrustScoreRecord {
  id: string;
  /** FK -> users/{uid} */
  user_id: string;
  accuracy_score: number;                 // 0 - 100
  source_quality_score: number;           // 0 - 100
  editorial_compliance_score: number;     // 0 - 100
  responsibility_score: number;           // 0 - 100
  grievance_resolution_score: number;     // 0 - 100
  correction_transparency_score: number;  // 0 - 100
  total_trust_score: number;              // Weighted composite 0 - 100
  calculated_at: FirestoreTimestampValue;
  /** FK -> users/{uid} (nullable for automated recalculation) */
  reviewed_by: string | null;
}

// -----------------------------------------------------------------------------
// 5. trust_score_history (Immutable history trail)
// -----------------------------------------------------------------------------
export interface TrustScoreHistory {
  id: string;
  /** FK -> users/{uid} */
  user_id: string;
  previous_score: number;
  new_score: number;
  reason: string;
  evidence_reference: string | null;
  /** FK -> users/{uid} */
  reviewer_id: string | null;
  created_at: FirestoreTimestampValue;
}

// -----------------------------------------------------------------------------
// 6. leaderboard_periods
// -----------------------------------------------------------------------------
export interface LeaderboardPeriod {
  id: string; // e.g. 'monthly_2026_12'
  period_type: LeaderboardPeriodType;
  start_date: FirestoreTimestampValue;
  end_date: FirestoreTimestampValue;
  status: LeaderboardPeriodStatus;
  published_at: FirestoreTimestampValue | null;
  migration_version?: string | null;
}

// -----------------------------------------------------------------------------
// 7. leaderboard_entries (Preserved historical snapshot rows)
// -----------------------------------------------------------------------------
export interface LeaderboardEntry {
  /** Deterministic key: {leaderboard_period_id}_{geographical_level}_{geographical_id}_{role_category}_{user_id} */
  id: string;
  /** FK -> leaderboard_periods/{id} */
  leaderboard_period_id: string;
  /** FK -> users/{uid} */
  user_id: string;
  role_category: LeaderboardRoleCategory;
  geographical_level: GeographicalLevel;
  /** Logical FK -> countries/states/districts/talukas/villages ID (or 'india' for national) */
  geographical_id: string;
  total_points: number;
  trust_score: number;
  rank: number;
  eligible: boolean;
  calculated_at: FirestoreTimestampValue;
}

// -----------------------------------------------------------------------------
// 8. reward_definitions
// -----------------------------------------------------------------------------
export interface RewardEligibilityRules {
  min_rank: number;
  max_rank: number;
  min_trust_score: number;
  min_points: number;
  role_categories: LeaderboardRoleCategory[];
  geographical_levels: GeographicalLevel[];
  amount_inr?: number | null;
}

export interface RewardDefinition {
  id: string;
  reward_name: string;
  reward_type: RewardType;
  reward_description: string;
  eligibility_rules: RewardEligibilityRules;
  active: boolean;
  migration_version?: string | null;
}

// -----------------------------------------------------------------------------
// 9. reward_allocations
// -----------------------------------------------------------------------------
export interface RewardAllocation {
  /** Deterministic key prevents duplicate rewards per period/reward/user */
  id: string;
  /** FK -> users/{uid} */
  user_id: string;
  /** FK -> reward_definitions/{id} */
  reward_id: string;
  /** FK -> leaderboard_periods/{id} */
  leaderboard_period_id: string;
  status: RewardAllocationStatus;
  /** FK -> users/{uid} */
  approved_by: string | null;
  awarded_at: FirestoreTimestampValue | null;
}

// -----------------------------------------------------------------------------
// 10. performance_disputes
// -----------------------------------------------------------------------------
export interface PerformanceDispute {
  id: string;
  /** FK -> users/{uid} */
  user_id: string;
  /** FK -> performance_point_transactions/{id} */
  transaction_id: string;
  dispute_reason: string;
  evidence: string | null;
  status: DisputeStatus;
  resolution: string | null;
  /** FK -> users/{uid} */
  reviewed_by: string | null;
  created_at: FirestoreTimestampValue;
}

// -----------------------------------------------------------------------------
// 11. performance_audit_logs (Strictly immutable append-only audit trail)
// -----------------------------------------------------------------------------
export interface PerformanceAuditLog {
  id: string;
  /** FK -> users/{uid} */
  actor_id: string;
  action: PerformanceAuditAction;
  /** FK -> users/{uid} (nullable for global rule/period changes) */
  affected_user_id: string | null;
  /** Related document ID (rule, tx, trust record, period, reward, dispute) */
  reference_id: string;
  old_value: Record<string, any> | null;
  new_value: Record<string, any> | null;
  timestamp: FirestoreTimestampValue;
}

// -----------------------------------------------------------------------------
// Additive Migration Ledger (`performance_migrations`)
// -----------------------------------------------------------------------------
export type MigrationStatus = 'applied' | 'rolled_back' | 'failed';

export interface PerformanceMigrationRecord {
  id: string; // e.g. '20261222_001_media_performance_schema'
  version: string;
  description: string;
  status: MigrationStatus;
  collections_created: string[];
  seeded_doc_refs: { collection: string; id: string }[];
  applied_by: string;
  applied_at: FirestoreTimestampValue;
  rolled_back_at: FirestoreTimestampValue | null;
  rolled_back_by: string | null;
}

// -----------------------------------------------------------------------------
// TRUST SCORE ENGINE — Additive Domain Types (100-Point Weighted Model)
// -----------------------------------------------------------------------------

export type TrustScorePillarKey =
  | 'accuracy_score'
  | 'source_quality_score'
  | 'editorial_compliance_score'
  | 'responsibility_score'
  | 'grievance_resolution_score'
  | 'correction_transparency_score';

export enum TrustScoreLevel {
  PROVISIONAL = 'provisional',
  EXCELLENT_TRUST = 'excellent_trust',
  VERY_GOOD = 'very_good',
  GOOD = 'good',
  NEEDS_IMPROVEMENT = 'needs_improvement',
  REVIEW_REQUIRED = 'review_required',
}

export enum TrustAssessmentType {
  VERIFIED_EVIDENCE = 'verified_evidence',
  POSITIVE_INDICATOR = 'positive_indicator',
  VERIFIED_CORRECTION = 'verified_correction',
  INVESTIGATION_FINDING = 'investigation_finding',
  APPEAL_RESTORATION = 'appeal_restoration',
  BASELINE_RECALCULATION = 'baseline_recalculation',
}

export enum TrustGrievanceStatus {
  REPORTED = 'reported',
  UNDER_INVESTIGATION = 'under_investigation',
  AWAITING_REPORTER_RESPONSE = 'awaiting_reporter_response',
  RESOLVED_NO_ACTION = 'resolved_no_action',
  RESOLVED_ADVERSE_ACTION = 'resolved_adverse_action',
  OVERTURNED_RESTORED = 'overturned_restored',
  DISMISSED = 'dismissed',
}

export enum TrustAppealStatus {
  OPEN = 'open',
  UNDER_REVIEW = 'under_review',
  APPROVED_RESTORED = 'approved_restored',
  REJECTED = 'rejected',
}

export type TrustPillarScores = Record<TrustScorePillarKey, number>;

export interface TrustScoreHistoryEntry extends TrustScoreHistory {
  assessment_type: TrustAssessmentType;
  pillar_deltas?: Partial<TrustPillarScores>;
  previous_pillars?: TrustPillarScores;
  new_pillars?: TrustPillarScores;
  grievance_case_id?: string | null;
  appeal_id?: string | null;
  is_adverse?: boolean;
  is_restored?: boolean;
  /** Strictly redacted from non-authorized viewers and never published */
  confidential_note?: string | null;
}

export interface TrustGrievanceCase {
  id: string;
  user_id: string;
  complainant_id: string;
  complaint_summary: string;
  alleged_pillar: TrustScorePillarKey;
  status: TrustGrievanceStatus;
  investigation_started_at: string | null;
  investigation_completed: boolean;
  investigator_id: string | null;
  evidence_verified: boolean;
  evidence_reference: string | null;
  reporter_response_due_at: string | null;
  reporter_response: string | null;
  reporter_counter_evidence: string | null;
  reporter_responded_at: string | null;
  resolution_explanation: string | null;
  score_delta_applied: number;
  history_entry_id: string | null;
  /** Confidential internal reviewer notes; NEVER returned to unauthorized viewers or published */
  confidential_note?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrustScoreCorrectionEntry {
  id: string;
  user_id: string;
  story_id: string;
  summary: string;
  proactive_disclosure: boolean;
  evidence_reference: string;
  verified_by: string;
  created_at: string;
}

export interface TrustScoreAppeal {
  id: string;
  user_id: string;
  history_entry_id: string;
  grievance_case_id: string | null;
  reason: string;
  evidence_reference: string | null;
  status: TrustAppealStatus;
  reviewer_id: string | null;
  resolution: string | null;
  restoration_history_id: string | null;
  /** Confidential internal reviewer note; NEVER returned to unauthorized viewers */
  confidential_note?: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface TrustIndicatorItem {
  id: string;
  pillar: TrustScorePillarKey;
  label: string;
  detail: string;
  evidence_reference: string | null;
  recorded_at: string;
}

export interface TrustScoreDashboardView {
  user_id: string;
  is_provisional: boolean;
  display_label: string;
  level: TrustScoreLevel;
  current_trust_score: number | null;
  evaluated_at: string | null;
  verified_activity_count: number;
  minimum_required_activity: number;
  weights: TrustPillarScores;
  pillars: TrustPillarScores | null;
  positive_indicators: TrustIndicatorItem[];
  improvement_areas: TrustIndicatorItem[];
  verified_corrections: TrustScoreCorrectionEntry[];
  grievances: TrustGrievanceCase[];
  appeals: TrustScoreAppeal[];
  score_history: TrustScoreHistoryEntry[];
  review_history: TrustScoreHistoryEntry[];
  confidential_fields_redacted: boolean;
}

// -----------------------------------------------------------------------------
// DYNAMIC LEADERBOARD SYSTEM — Additive Domain Types (13 Categories)
// -----------------------------------------------------------------------------

export type LeaderboardCategoryId =
  | 'national_top_reporters'
  | 'national_top_freelancers'
  | 'national_top_franchise_owners'
  | 'national_top_state_partners'
  | 'state_top_media_partners'
  | 'district_top_reporters'
  | 'block_top_contributors'
  | 'village_top_contributors'
  | 'top_video_journalists'
  | 'top_photographers'
  | 'top_women_contributors'
  | 'top_business_providers'
  | 'top_district_teams'
  | 'top_state_teams'
  | 'top_advertising_performers'
  | 'top_team_leaders'
  | 'top_emerging_talents'
  | 'overall_media_excellence';

export type LeaderboardGeoFilterLevel =
  | 'national'
  | 'state'
  | 'division'
  | 'district'
  | 'block'
  | 'village';

export type LeaderboardTimeframe =
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'annual'
  | 'lifetime';

export type LeaderboardRoleBucket =
  | 'reporter'
  | 'freelancer'
  | 'franchise_owner'
  | 'state_partner'
  | 'media_partner'
  | 'advertiser'
  | 'team_leader'
  | 'management';

export interface LeaderboardCategoryConfig {
  id: LeaderboardCategoryId;
  title: string;
  titleHi: string;
  description: string;
  defaultGeoLevel: LeaderboardGeoFilterLevel;
  allowedRoles: LeaderboardRoleBucket[];
  allowedActivityTypes: string[] | 'all_verified';
  minTrustScore: number;
  requiresEstablishedTrust: boolean;
  requiresWomenContributorFlag?: boolean;
  emergingMaxMonths?: number;
  showFranchiseLevel: boolean;
  limit: number;
}

/** Public-safe display metadata only — NEVER stores or returns emails, phones, addresses, or confidential notes */
export interface LeaderboardParticipantProfile {
  user_id: string;
  name: string;
  photo_url: string | null;
  designation: string;
  role_bucket: LeaderboardRoleBucket;
  state: string;
  division?: string | null;
  district?: string | null;
  block?: string | null;
  village?: string | null;
  franchise_level?: string | null;
  verified_badge: boolean;
  is_women_contributor?: boolean;
  joined_at: string;
  updated_at: string;
}

export interface LeaderboardDisplayRow {
  rank: number;
  user_id: string;
  name: string;
  photo_url: string | null;
  designation: string;
  role_bucket: LeaderboardRoleBucket;
  location_label: string;
  state: string;
  division: string | null;
  district: string | null;
  block: string | null;
  village: string | null;
  franchise_level: string | null;
  period_points: number;
  points_gained: number;
  trust_score: number | null;
  trust_level_label: string;
  trust_is_provisional: boolean;
  verified_quality_score: number | null;
  active_days_count: number;
  published_contributions: number;
  rank_movement: number | null;
  is_new_entry: boolean;
  verified_badge: boolean;
  eligible: boolean;
}

export interface LeaderboardPeriodRecord {
  id: string; // e.g., 'monthly_2026_12'
  period_type: 'monthly';
  year: number;
  month: number;
  start_date: string;
  end_date: string;
  status: 'open' | 'finalized';
  finalized_at: string | null;
  finalized_by: string | null;
  correction_count: number;
}

export interface LeaderboardSnapshot {
  id: string;
  period_id: string;
  category_id: LeaderboardCategoryId;
  geo_scope_key: string;
  version: number;
  entries: LeaderboardDisplayRow[];
  finalized_at: string;
  finalized_by: string;
  correction_reason?: string | null;
  evidence_reference?: string | null;
}

export interface LeaderboardCorrectionRecord {
  id: string;
  period_id: string;
  category_id: LeaderboardCategoryId;
  reason: string;
  evidence_reference: string;
  corrected_by: string;
  previous_version: number;
  new_version: number;
  created_at: string;
}

export interface LeaderboardQueryResult {
  category: LeaderboardCategoryConfig;
  timeframe: LeaderboardTimeframe;
  period_id: string;
  period_status: 'open' | 'finalized' | 'dynamic';
  geo_level: LeaderboardGeoFilterLevel;
  geo_label: string;
  entries: LeaderboardDisplayRow[];
  previous_month_winners: LeaderboardDisplayRow[];
  total_eligible_candidates: number;
  calculated_at: string;
  from_snapshot: boolean;
  page?: number;
  page_size?: number;
  total_pages?: number;
}

// -----------------------------------------------------------------------------
// MONTHLY REWARDS & RECOGNITION MANAGEMENT SYSTEM — Additive Domain Types
// -----------------------------------------------------------------------------

export type RewardCategoryId =
  | 'monthly_performance_champion'
  | 'best_reporter'
  | 'best_freelancer'
  | 'best_franchise_owner'
  | 'best_district_media_unit'
  | 'best_state_media_partner'
  | 'best_video_journalist'
  | 'best_advertising_performer'
  | 'best_team_leader'
  | 'emerging_talent_award';

export type RewardOptionType =
  | 'monetary_award'
  | 'digital_certificate'
  | 'physical_trophy'
  | 'recognition_badge'
  | 'featured_profile_story'
  | 'exclusive_training'
  | 'mentorship'
  | 'priority_assignments'
  | 'annual_recognition_award';

export type RewardProgrammeStatus =
  | 'draft'
  | 'open'
  | 'under_review'
  | 'approved'
  | 'completed'
  | 'cancelled';

export type MonthlyRewardAllocationStatus =
  | 'nominated'
  | 'under_review'
  | 'approved'
  | 'disqualified'
  | 'appealed'
  | 'reinstated'
  | 'disbursed';

export interface RewardCategoryMeta {
  id: RewardCategoryId;
  title: string;
  titleHi: string;
  description: string;
  linkedLeaderboardCategory: LeaderboardCategoryId;
  defaultMinTrustScore: number;
  defaultMinVerifiedActivities: number;
  defaultMinActiveDays: number;
  requiresEstablishedTrust: boolean;
  defaultPrizeInr: number;
  defaultRewardOptions: RewardOptionType[];
}

export interface RewardOptionMeta {
  id: RewardOptionType;
  label: string;
  labelHi: string;
  isMonetary: boolean;
}

export interface MonthlyRewardEligibilityRules {
  min_trust_score: number;
  min_verified_activities: number;
  min_active_days: number;
  requires_established_trust: boolean;
  disallow_recruitment_only: true;
  max_publish_spam_flags: 0;
  required_geo_scope?: string | null;
  summary: string;
}

export interface RewardProgramme {
  id: string;
  period_id: string; // e.g., 'monthly_2026_12'
  category_id: RewardCategoryId;
  leaderboard_category_id: LeaderboardCategoryId;
  title: string;
  title_hi: string;
  description: string;
  reward_options: RewardOptionType[];
  prize_amount_inr: number;
  budget_cap_inr: number;
  winner_count: number;
  announcement_date: string;
  eligibility_rules: MonthlyRewardEligibilityRules;
  status: RewardProgrammeStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface MonthlyRewardBudget {
  period_id: string;
  total_budget_inr: number;
  updated_by: string;
  updated_at: string;
}

export interface RewardWinnerAllocation {
  id: string;
  programme_id: string;
  period_id: string;
  category_id: RewardCategoryId;
  programme_title: string;
  user_id: string;
  recipient_name: string;
  recipient_designation: string;
  recipient_location: string;
  rank: number;
  period_points: number;
  trust_score: number | null;
  trust_is_provisional: boolean;
  reward_options: RewardOptionType[];
  prize_amount_inr: number;
  status: MonthlyRewardAllocationStatus;
  nominated_at: string;
  nominated_by: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  disqualification_reason: string | null;
  disqualification_evidence: string | null;
  disqualified_by: string | null;
  disqualified_at: string | null;
  disbursement_reference: string | null;
  disbursement_method: string | null;
  disbursed_by: string | null;
  disbursed_at: string | null;
  certificate_code: string | null;
  notes: string | null;
  updated_at: string;
}

export interface RewardDisqualificationAppeal {
  id: string;
  allocation_id: string;
  programme_id: string;
  user_id: string;
  reason: string;
  evidence_reference: string;
  status: 'open' | 'approved_reinstated' | 'rejected';
  reviewer_id: string | null;
  resolution: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface RewardNotification {
  id: string;
  user_id: string;
  allocation_id: string;
  type: 'nominated' | 'approved' | 'disbursed' | 'disqualified' | 'appeal_resolved';
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

export type RewardAuditAction =
  | 'BUDGET_SET'
  | 'PROGRAMME_CREATED'
  | 'PROGRAMME_UPDATED'
  | 'NOMINEES_GENERATED'
  | 'REWARD_UNDER_REVIEW'
  | 'REWARD_APPROVED'
  | 'REWARD_DISBURSED'
  | 'REWARD_DISQUALIFIED'
  | 'APPEAL_SUBMITTED'
  | 'APPEAL_RESOLVED';

export interface RewardAuditLogEntry {
  id: string;
  actor_id: string;
  actor_role: string;
  action: RewardAuditAction;
  reference_id: string;
  affected_user_id: string | null;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  reason: string | null;
  timestamp: string;
}

export interface RewardReportSummary {
  period_id: string;
  total_budget_inr: number;
  programmes_count: number;
  total_committed_budget_inr: number;
  total_allocated_inr: number;
  total_approved_inr: number;
  total_disbursed_inr: number;
  remaining_budget_inr: number;
  status_counts: Record<MonthlyRewardAllocationStatus, number>;
  category_breakdown: Array<{
    category_id: RewardCategoryId;
    title: string;
    programme_status: RewardProgrammeStatus;
    budget_cap_inr: number;
    winners_approved_or_disbursed: number;
    disbursed_inr: number;
    disqualified_count: number;
  }>;
  safeguards_enforced: {
    no_auto_distribution: true;
    recruitment_only_blocked: true;
    zero_spam_policy: true;
    documented_disqualification_with_appeal: true;
  };
  generated_at: string;
}
