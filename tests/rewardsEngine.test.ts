import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PerformanceActivityType,
  PointTransactionStatus,
  VerificationStatus,
} from '../src/types/performance';
import {
  createEmptyPointsStoreState,
  PointsEngineStoreState,
} from '../src/services/performance/pointsEngine';
import {
  createEmptyTrustStoreState,
  TrustScoreStoreState,
} from '../src/services/performance/trustScoreEngine';
import {
  CATEGORY_MAP,
  createEmptyLeaderboardStoreState,
  upsertParticipantProfile,
} from '../src/services/performance/leaderboardEngine';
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
  reviewWinnerAllocation,
  setMonthlyRewardBudget,
  submitDisqualificationAppeal,
} from '../src/services/performance/rewardsEngine';

const ADMIN = { uid: 'admin-1', role: 'admin' };
const ADMIN_2 = { uid: 'admin-2', role: 'super_admin' };
const USER_A = { uid: 'rep-a', role: 'reporter' };
const USER_B = { uid: 'rep-b', role: 'reporter' };

const addTx = (
  pts: PointsEngineStoreState,
  opts: {
    id: string;
    user_id: string;
    activity_type: PerformanceActivityType;
    points_awarded: number;
    created_at: string;
    status?: PointTransactionStatus;
    rejection_reason?: string;
  }
) => {
  pts.transactions[opts.id] = {
    id: opts.id,
    user_id: opts.user_id,
    activity_id: `act_${opts.id}`,
    activity_type: opts.activity_type,
    points_awarded: opts.points_awarded,
    status: opts.status ?? PointTransactionStatus.APPROVED,
    verification_status: VerificationStatus.VERIFIED,
    approved_by: 'editor-1',
    transaction_reference: `ref_${opts.id}`,
    created_at: opts.created_at,
    story_id: null,
    story_group_id: null,
    is_admin_adjustment: false,
    net_revenue_amount: null,
    rejection_reason: opts.rejection_reason ?? null,
  } as any;
};

const setTrust = (ts: TrustScoreStoreState, userId: string, total: number, verifiedCount: number) => {
  ts.verifiedActivityCounts[userId] = verifiedCount;
  ts.records[userId] = {
    id: `ts_${userId}`,
    user_id: userId,
    accuracy_score: 30,
    source_quality_score: 16,
    editorial_compliance_score: 16,
    responsibility_score: 8,
    grievance_resolution_score: 8,
    correction_transparency_score: 4,
    total_trust_score: total,
    calculated_at: '2026-12-10T00:00:00.000Z',
    reviewed_by: 'editor-1',
  };
};

test('1. All 10 reward categories & 9 reward options are configured and linked to leaderboard boards', () => {
  assert.equal(REWARD_CATEGORIES.length, 10);
  assert.equal(REWARD_OPTIONS_META.length, 9);
  for (const cat of REWARD_CATEGORIES) {
    assert.ok(CATEGORY_MAP[cat.linkedLeaderboardCategory], `Missing leaderboard link for ${cat.id}`);
    assert.ok(cat.defaultMinTrustScore >= 60);
  }
});

test('2. Monthly budget enforcement & anti-gaming programme rules', () => {
  const rw = createEmptyRewardStoreState();
  setMonthlyRewardBudget(rw, ADMIN, 'monthly_2026_12', 25000);

  // Rejects non-admin
  assert.throws(
    () => setMonthlyRewardBudget(rw, USER_A, 'monthly_2026_12', 50000),
    /FORBIDDEN/
  );

  // Rejects low trust score floor < 60
  assert.throws(
    () =>
      createRewardProgramme(rw, ADMIN, {
        period_id: 'monthly_2026_12',
        category_id: 'best_reporter',
        announcement_date: '2026-12-30',
        prize_amount_inr: 10000,
        budget_cap_inr: 10000,
        winner_count: 1,
        min_trust_score: 40,
      }),
    /INVALID_ELIGIBILITY_RULE/
  );

  const prog = createRewardProgramme(rw, ADMIN, {
    period_id: 'monthly_2026_12',
    category_id: 'best_reporter',
    announcement_date: '2026-12-30',
    prize_amount_inr: 10000,
    budget_cap_inr: 15000,
    winner_count: 1,
    reward_options: ['monetary_award', 'digital_certificate', 'recognition_badge'],
  });
  assert.equal(prog.eligibility_rules.disallow_recruitment_only, true);
  assert.equal(prog.eligibility_rules.max_publish_spam_flags, 0);

  // Cannot exceed remaining monthly budget (10000 left)
  assert.throws(
    () =>
      createRewardProgramme(rw, ADMIN, {
        period_id: 'monthly_2026_12',
        category_id: 'best_freelancer',
        announcement_date: '2026-12-30',
        prize_amount_inr: 12000,
        budget_cap_inr: 12000,
        winner_count: 1,
      }),
    /BUDGET_EXCEEDED/
  );

  // Cannot reduce budget below committed caps
  assert.throws(
    () => setMonthlyRewardBudget(rw, ADMIN, 'monthly_2026_12', 10000),
    /BUDGET_EXCEEDED/
  );
});

test('3. Leaderboard nomination never auto-distributes and skips spam/burst accounts', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();
  const rw = createEmptyRewardStoreState();

  for (const id of ['rep-clean', 'rep-burst', 'rep-spam']) {
    upsertParticipantProfile(lb, ADMIN, {
      user_id: id,
      name: `Name ${id}`,
      designation: 'Reporter',
      role_bucket: 'reporter',
      state: 'Madhya Pradesh',
    });
    setTrust(ts, id, 85, 5);
  }

  // rep-clean: 2 distinct active days, 2 verified articles
  addTx(pts, { id: 'c1', user_id: 'rep-clean', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-01T10:00:00.000Z' });
  addTx(pts, { id: 'c2', user_id: 'rep-clean', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-02T10:00:00.000Z' });

  // rep-burst: higher points (60) but all on 1 day -> fails min_active_days=2
  addTx(pts, { id: 'b1', user_id: 'rep-burst', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-03T08:00:00.000Z' });
  addTx(pts, { id: 'b2', user_id: 'rep-burst', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-03T11:00:00.000Z' });
  addTx(pts, { id: 'b3', user_id: 'rep-burst', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-03T15:00:00.000Z' });

  // rep-spam: has rejected spam transaction
  addTx(pts, { id: 's1', user_id: 'rep-spam', activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED, points_awarded: 40, created_at: '2026-12-01T10:00:00.000Z' });
  addTx(pts, { id: 's2', user_id: 'rep-spam', activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED, points_awarded: 40, created_at: '2026-12-02T10:00:00.000Z' });
  addTx(pts, { id: 's3', user_id: 'rep-spam', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 0, status: PointTransactionStatus.REJECTED, rejection_reason: 'spam copied content', created_at: '2026-12-04T10:00:00.000Z' });

  const prog = createRewardProgramme(rw, ADMIN, {
    period_id: 'monthly_2026_12',
    category_id: 'best_reporter',
    announcement_date: '2026-12-30',
    prize_amount_inr: 10000,
    budget_cap_inr: 10000,
    winner_count: 1,
    min_trust_score: 70,
    min_verified_activities: 2,
    min_active_days: 2,
  });

  const res = generateNomineesFromLeaderboard(rw, lb, pts, ts, ADMIN, prog.id, {
    now: new Date('2026-12-15T00:00:00.000Z'),
  });
  assert.equal(res.nominees.length, 1);
  assert.equal(res.nominees[0].user_id, 'rep-clean');
  assert.equal(res.nominees[0].status, 'nominated'); // Never auto-approved or disbursed
  assert.equal(res.skipped_ineligible_count, 2);

  // Public showcase must NOT expose unapproved nominees
  const showcase = getPublicRewardsShowcase(rw, 'monthly_2026_12');
  assert.equal(showcase.winners.length, 0);

  // Recipient receives nomination notification
  const mine = getUserRewardsDashboard(rw, 'rep-clean');
  assert.equal(mine.unread_count, 1);
  markRewardNotificationRead(rw, { uid: 'rep-clean', role: 'reporter' }, mine.notifications[0].id);
  assert.equal(getUserRewardsDashboard(rw, 'rep-clean').unread_count, 0);
});

test('4. Strict approval gate, self-approval block, certificate generation & disbursement', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();
  const rw = createEmptyRewardStoreState();

  setMonthlyRewardBudget(rw, ADMIN, 'monthly_2026_12', 50000);
  upsertParticipantProfile(lb, ADMIN, { user_id: 'admin-1', name: 'Self Admin', designation: 'Reporter', role_bucket: 'reporter', state: 'Delhi' });
  upsertParticipantProfile(lb, ADMIN, { user_id: 'rep-a', name: 'Asha', designation: 'Reporter', role_bucket: 'reporter', state: 'Delhi' });
  setTrust(ts, 'admin-1', 90, 5);
  setTrust(ts, 'rep-a', 90, 5);

  addTx(pts, { id: 'a1', user_id: 'admin-1', activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED, points_awarded: 40, created_at: '2026-12-01T10:00:00.000Z' });
  addTx(pts, { id: 'a2', user_id: 'admin-1', activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED, points_awarded: 40, created_at: '2026-12-02T10:00:00.000Z' });
  addTx(pts, { id: 'b1', user_id: 'rep-a', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-01T10:00:00.000Z' });
  addTx(pts, { id: 'b2', user_id: 'rep-a', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-02T10:00:00.000Z' });

  const prog = createRewardProgramme(rw, ADMIN, {
    period_id: 'monthly_2026_12',
    category_id: 'best_reporter',
    announcement_date: '2026-12-30',
    prize_amount_inr: 10000,
    budget_cap_inr: 20000,
    winner_count: 2,
    min_verified_activities: 2,
    min_active_days: 2,
    reward_options: ['monetary_award', 'digital_certificate', 'recognition_badge'],
  });

  const { nominees } = generateNomineesFromLeaderboard(rw, lb, pts, ts, ADMIN, prog.id, {
    now: new Date('2026-12-15T00:00:00.000Z'),
  });
  const selfAlloc = nominees.find((n) => n.user_id === 'admin-1')!;
  const repAlloc = nominees.find((n) => n.user_id === 'rep-a')!;

  // Disbursement before approval MUST fail
  assert.throws(
    () =>
      recordRewardDisbursement(rw, ADMIN_2, {
        allocation_id: repAlloc.id,
        disbursement_method: 'NEFT',
        disbursement_reference: 'UTR123456',
      }),
    /APPROVAL_REQUIRED/
  );

  // Self-approval MUST fail
  assert.throws(
    () => reviewWinnerAllocation(rw, ADMIN, selfAlloc.id, 'approve'),
    /FORBIDDEN/
  );

  // Approve & disburse rep-a
  const approved = reviewWinnerAllocation(rw, ADMIN, repAlloc.id, 'approve', 'Verified editorial excellence');
  assert.equal(approved.status, 'approved');
  assert.ok(approved.certificate_code?.startsWith('VN-202612-'));

  const disbursed = recordRewardDisbursement(rw, ADMIN, {
    allocation_id: repAlloc.id,
    disbursement_method: 'Bank Transfer (NEFT)',
    disbursement_reference: 'NEFT-2026-99881',
  });
  assert.equal(disbursed.status, 'disbursed');

  // Public showcase now displays rep-a (approved/disbursed), NOT unapproved selfAlloc
  const showcase = getPublicRewardsShowcase(rw, 'monthly_2026_12');
  assert.deepEqual(showcase.winners.map((w) => w.recipient_name), ['Asha']);

  // Report accurately tracks totals
  const report = generateRewardReport(rw, 'monthly_2026_12');
  assert.equal(report.total_budget_inr, 50000);
  assert.equal(report.total_committed_budget_inr, 20000);
  assert.equal(report.total_disbursed_inr, 10000);
  assert.equal(report.remaining_budget_inr, 40000);
  assert.equal(report.safeguards_enforced.no_auto_distribution, true);
  assert.equal(rw.auditLogs.length, 5);
});

test('5. Documented disqualification requires evidence and unlocks recipient-only appeal workflow', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();
  const rw = createEmptyRewardStoreState();

  upsertParticipantProfile(lb, ADMIN, { user_id: 'rep-a', name: 'Asha', designation: 'Reporter', role_bucket: 'reporter', state: 'UP' });
  setTrust(ts, 'rep-a', 85, 5);
  addTx(pts, { id: 'x1', user_id: 'rep-a', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-01T10:00:00.000Z' });
  addTx(pts, { id: 'x2', user_id: 'rep-a', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-02T10:00:00.000Z' });

  const prog = createRewardProgramme(rw, ADMIN, {
    period_id: 'monthly_2026_12',
    category_id: 'best_reporter',
    announcement_date: '2026-12-30',
    prize_amount_inr: 10000,
    budget_cap_inr: 10000,
    winner_count: 1,
    min_verified_activities: 2,
    min_active_days: 2,
  });
  const { nominees } = generateNomineesFromLeaderboard(rw, lb, pts, ts, ADMIN, prog.id, {
    now: new Date('2026-12-15T00:00:00.000Z'),
  });
  const alloc = nominees[0];

  // Missing reason / evidence blocked
  assert.throws(
    () => disqualifyWinnerAllocation(rw, ADMIN, { allocation_id: alloc.id, reason: 'bad', evidence_reference: 'REF1' }),
    /INVALID_REASON/
  );
  assert.throws(
    () => disqualifyWinnerAllocation(rw, ADMIN, { allocation_id: alloc.id, reason: 'Duplicate submission found in audit', evidence_reference: '' }),
    /INVALID_EVIDENCE/
  );

  const disq = disqualifyWinnerAllocation(rw, ADMIN, {
    allocation_id: alloc.id,
    reason: 'Pending source verification audit on submitted ground report',
    evidence_reference: 'AUDIT-2026-12-44',
  });
  assert.equal(disq.status, 'disqualified');

  // Cannot approve while disqualified
  assert.throws(
    () => reviewWinnerAllocation(rw, ADMIN, alloc.id, 'approve'),
    /INVALID_STATE/
  );

  // Another user cannot appeal on rep-a's behalf
  assert.throws(
    () =>
      submitDisqualificationAppeal(rw, USER_B, {
        allocation_id: alloc.id,
        reason: 'Trying to appeal for someone else',
        evidence_reference: 'DOC-999',
      }),
    /FORBIDDEN/
  );

  // Recipient submits valid appeal
  const appeal = submitDisqualificationAppeal(rw, USER_A, {
    allocation_id: alloc.id,
    reason: 'Original timestamps and verified source docs attached for audit review',
    evidence_reference: 'SRC-VERIFIED-771',
  });
  assert.equal(rw.allocations[alloc.id].status, 'appealed');

  // Admin upholds appeal -> reinstated to under_review (must STILL be approved before payout!)
  const resolved = resolveDisqualificationAppeal(rw, ADMIN, {
    appeal_id: appeal.id,
    decision: 'approve_reinstate',
    resolution: 'Counter-evidence verified by senior editorial committee',
  });
  assert.equal(resolved.appeal.status, 'approved_reinstated');
  assert.equal(resolved.allocation.status, 'under_review');

  // Still cannot disburse without explicit approval
  assert.throws(
    () =>
      recordRewardDisbursement(rw, ADMIN, {
        allocation_id: alloc.id,
        disbursement_method: 'UPI',
        disbursement_reference: 'UPI-12345',
      }),
    /APPROVAL_REQUIRED/
  );
});
