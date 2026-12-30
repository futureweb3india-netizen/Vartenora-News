import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAdminAdjustment,
  createEmptyPointsStoreState,
  processActivityEvent,
  processRefundOrCancellation,
  reviewDisputeAppeal,
  ScoringActor,
  submitDisputeAppeal,
  updatePointRule,
} from '../src/services/performance/pointsEngine';
import {
  DisputeStatus,
  PerformanceActivityType,
  PointTransactionStatus,
} from '../src/types/performance';

const editor: ScoringActor = { uid: 'editor_01', role: 'editor' };
const admin: ScoringActor = { uid: 'admin_01', role: 'admin' };
const reporter: ScoringActor = { uid: 'reporter_01', role: 'reporter' };

describe('Performance Points Engine — All Categories & Scoring Rules', () => {
  // ---------------------------------------------------------------------------
  // A. JOURNALISM
  // ---------------------------------------------------------------------------
  it('awards exact default points for all 8 approved Journalism activity types', () => {
    const state = createEmptyPointsStoreState();
    const cases: [PerformanceActivityType, number][] = [
      [PerformanceActivityType.NEWS_ARTICLE_APPROVED, 20],
      [PerformanceActivityType.GROUND_REPORT_APPROVED, 40],
      [PerformanceActivityType.VIDEO_REPORT_APPROVED, 25],
      [PerformanceActivityType.DOCUMENTARY_APPROVED, 50],
      [PerformanceActivityType.PHOTO_STORY_APPROVED, 10],
      [PerformanceActivityType.FACT_CHECK_VERIFIED, 20],
      [PerformanceActivityType.PUBLIC_ISSUE_REPORT_APPROVED, 25],
      [PerformanceActivityType.FOLLOW_UP_REPORT_APPROVED, 20],
    ];

    let expectedTotal = 0;
    cases.forEach(([activityType, expectedPts], idx) => {
      const res = processActivityEvent(state, editor, {
        user_id: reporter.uid,
        activity_id: `act_j_${idx}`,
        activity_type: activityType,
        transaction_reference: `tx_j_${idx}`,
        editorial_approved: true,
        occurred_at: '2026-12-10T10:00:00.000Z',
      });
      assert.equal(res.accepted, true, `Expected ${activityType} to be accepted`);
      assert.equal(res.points_awarded, expectedPts, `Expected ${expectedPts} pts for ${activityType}`);
      expectedTotal += expectedPts;
    });

    assert.equal(state.summaries[reporter.uid].total_lifetime_points, expectedTotal);
  });

  it('rejects upload-only and unapproved journalism submissions with 0 points', () => {
    const state = createEmptyPointsStoreState();

    const uploadRes = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'draft_1',
      activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED,
      transaction_reference: 'tx_upload_1',
      uploaded_only: true,
    });
    assert.equal(uploadRes.accepted, false);
    assert.equal(uploadRes.points_awarded, 0);
    assert.equal(uploadRes.rejection_code, 'CONTENT_NOT_APPROVED');

    const unapprovedRes = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'draft_2',
      activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED,
      transaction_reference: 'tx_unapproved_2',
      editorial_approved: false,
    });
    assert.equal(unapprovedRes.accepted, false);
    assert.equal(unapprovedRes.points_awarded, 0);
    assert.equal(unapprovedRes.rejection_code, 'EDITORIAL_APPROVAL_REQUIRED');
  });

  it('prevents duplicate story points and enforces shared story-level cap across article/video/social formats', () => {
    const state = createEmptyPointsStoreState();

    // Ground report on story_100 -> 40 pts
    const r1 = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'art_100',
      story_id: 'story_100',
      content_format: 'article',
      activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED,
      transaction_reference: 'tx_story_100_art',
      editorial_approved: true,
      occurred_at: '2026-12-10T10:00:00.000Z',
    });
    assert.equal(r1.accepted, true);
    assert.equal(r1.points_awarded, 40);

    // Duplicate same article format on story_100 -> rejected
    const dup = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'art_100_b',
      story_id: 'story_100',
      content_format: 'article',
      activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED,
      transaction_reference: 'tx_story_100_dup',
      editorial_approved: true,
      occurred_at: '2026-12-10T11:00:00.000Z',
    });
    assert.equal(dup.accepted, false);
    assert.equal(dup.rejection_code, 'DUPLICATE_STORY_FORMAT');

    // Related video format on story_100 -> default 25 pts, capped to remaining 20 pts (60 story cap)
    const r2 = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'vid_100',
      story_id: 'story_100',
      content_format: 'video',
      activity_type: PerformanceActivityType.VIDEO_REPORT_APPROVED,
      transaction_reference: 'tx_story_100_vid',
      editorial_approved: true,
      occurred_at: '2026-12-10T12:00:00.000Z',
    });
    assert.equal(r2.accepted, true);
    assert.equal(r2.points_awarded, 20);
    assert.equal(r2.story_cap_applied, true);

    // Social photo story on story_100 -> cap already hit (60/60)
    const r3 = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'soc_100',
      story_id: 'story_100',
      content_format: 'social',
      activity_type: PerformanceActivityType.PHOTO_STORY_APPROVED,
      transaction_reference: 'tx_story_100_soc',
      editorial_approved: true,
      occurred_at: '2026-12-10T13:00:00.000Z',
    });
    assert.equal(r3.accepted, false);
    assert.equal(r3.rejection_code, 'STORY_POINT_CAP_REACHED');
  });

  it('rejects spam, copied content, and fraudulent submissions with clear reasons', () => {
    const state = createEmptyPointsStoreState();
    const flags: Array<[Partial<{ is_spam: boolean; is_copied: boolean; is_fraud: boolean }>, string]> = [
      [{ is_spam: true }, 'SPAM_DETECTED'],
      [{ is_copied: true }, 'COPIED_CONTENT'],
      [{ is_fraud: true }, 'FRAUD_FLAGGED'],
    ];

    flags.forEach(([flag, code], idx) => {
      const res = processActivityEvent(state, editor, {
        user_id: reporter.uid,
        activity_id: `bad_${idx}`,
        activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED,
        transaction_reference: `tx_bad_${idx}`,
        editorial_approved: true,
        ...flag,
      });
      assert.equal(res.accepted, false);
      assert.equal(res.points_awarded, 0);
      assert.equal(res.rejection_code, code);
      assert.ok(res.transaction.rejection_reason?.includes(code));
    });
  });

  // ---------------------------------------------------------------------------
  // B. TEAM DEVELOPMENT
  // ---------------------------------------------------------------------------
  it('awards verified Team Development points and blocks raw registrations & unretained members', () => {
    const state = createEmptyPointsStoreState();

    // Raw registration rejected
    const raw = processActivityEvent(state, admin, {
      user_id: reporter.uid,
      activity_id: 'reg_1',
      activity_type: PerformanceActivityType.ACTIVE_TRAINED_MEMBER_DEVELOPED,
      transaction_reference: 'tx_team_raw_1',
      is_raw_registration: true,
    });
    assert.equal(raw.accepted, false);
    assert.equal(raw.rejection_code, 'RAW_REGISTRATION_NOT_ELIGIBLE');

    // Insufficient retention rejected
    const unretained = processActivityEvent(state, admin, {
      user_id: reporter.uid,
      activity_id: 'mem_2',
      activity_type: PerformanceActivityType.MENTORSHIP_SUCCESSFUL,
      transaction_reference: 'tx_team_ret_2',
      training_completed: true,
      verified_active_participation: true,
      retention_days: 10,
    });
    assert.equal(unretained.accepted, false);
    assert.equal(unretained.rejection_code, 'RETENTION_THRESHOLD_NOT_MET');

    // Valid training (15), mentorship (20), active trained member (15), target (configurable 50 -> 65)
    updatePointRule(state, admin, 'rule_team_development_target_completed', { points: 65 });

    const t1 = processActivityEvent(state, admin, {
      user_id: reporter.uid,
      activity_id: 'trn_1',
      activity_type: PerformanceActivityType.TRAINING_COMPLETED_VERIFIED,
      transaction_reference: 'tx_team_trn_1',
      training_completed: true,
      verified_active_participation: true,
      retention_days: 0,
    });
    const t2 = processActivityEvent(state, admin, {
      user_id: reporter.uid,
      activity_id: 'men_1',
      activity_type: PerformanceActivityType.MENTORSHIP_SUCCESSFUL,
      transaction_reference: 'tx_team_men_1',
      training_completed: true,
      verified_active_participation: true,
      retention_days: 45,
    });
    const t3 = processActivityEvent(state, admin, {
      user_id: reporter.uid,
      activity_id: 'dev_1',
      activity_type: PerformanceActivityType.ACTIVE_TRAINED_MEMBER_DEVELOPED,
      transaction_reference: 'tx_team_dev_1',
      training_completed: true,
      verified_active_participation: true,
      retention_days: 30,
    });
    const t4 = processActivityEvent(state, admin, {
      user_id: reporter.uid,
      activity_id: 'tgt_1',
      activity_type: PerformanceActivityType.TEAM_DEVELOPMENT_TARGET_COMPLETED,
      transaction_reference: 'tx_team_tgt_1',
      training_completed: true,
      verified_active_participation: true,
      retention_days: 60,
    });

    assert.equal(t1.points_awarded, 15);
    assert.equal(t2.points_awarded, 20);
    assert.equal(t3.points_awarded, 15);
    assert.equal(t4.points_awarded, 65);
    assert.equal(state.summaries[reporter.uid].total_lifetime_points, 115);
  });

  // ---------------------------------------------------------------------------
  // C. ADVERTISING
  // ---------------------------------------------------------------------------
  it('awards Advertising points only on verified collected payments and adjusts for refunds/cancellations', () => {
    const state = createEmptyPointsStoreState();

    // Proposed booking rejected
    const proposed = processActivityEvent(state, admin, {
      user_id: 'partner_01',
      activity_id: 'ad_prop_1',
      activity_type: PerformanceActivityType.ADVERTISING_REVENUE_VERIFIED,
      transaction_reference: 'tx_ad_prop_1',
      payment_status: 'proposed',
      payment_verified: false,
      net_collected_inr: 10000,
    });
    assert.equal(proposed.accepted, false);
    assert.equal(proposed.rejection_code, 'BOOKING_NOT_COLLECTED');

    // Rs. 5,700 net collected -> floor(5700/1000) * 5 = 25 points
    const rev = processActivityEvent(state, admin, {
      user_id: 'partner_01',
      activity_id: 'ad_rev_1',
      activity_type: PerformanceActivityType.ADVERTISING_REVENUE_VERIFIED,
      transaction_reference: 'tx_ad_rev_1',
      payment_status: 'collected',
      payment_verified: true,
      net_collected_inr: 5700,
    });
    assert.equal(rev.accepted, true);
    assert.equal(rev.points_awarded, 25);

    // Renewal (20 pts) & configurable campaign (updated 30 -> 40 pts)
    updatePointRule(state, admin, 'rule_advertising_campaign_approved', { points: 40 });
    const ren = processActivityEvent(state, admin, {
      user_id: 'partner_01',
      activity_id: 'ad_ren_1',
      activity_type: PerformanceActivityType.ADVERTISER_RENEWAL_SUCCESSFUL,
      transaction_reference: 'tx_ad_ren_1',
      payment_status: 'collected',
      payment_verified: true,
    });
    const camp = processActivityEvent(state, admin, {
      user_id: 'partner_01',
      activity_id: 'ad_cmp_1',
      activity_type: PerformanceActivityType.ADVERTISING_CAMPAIGN_APPROVED,
      transaction_reference: 'tx_ad_cmp_1',
      payment_status: 'collected',
      payment_verified: true,
    });
    assert.equal(ren.points_awarded, 20);
    assert.equal(camp.points_awarded, 40);
    assert.equal(state.summaries['partner_01'].total_lifetime_points, 85);

    // Partial refund of Rs. 2,000 -> deducts 10 pts without deleting original tx
    const partial = processRefundOrCancellation(state, admin, {
      original_transaction_id: rev.transaction.id,
      refund_reference: 'ref_partial_1',
      refund_type: 'partial_refund',
      refunded_amount_inr: 2000,
      reason: 'Client adjusted banner duration',
    });
    assert.equal(partial.adjustment.points_awarded, -10);
    assert.equal(state.summaries['partner_01'].total_lifetime_points, 75);

    // Full cancellation of renewal -> marks reversed and deducts -20 pts
    const cancel = processRefundOrCancellation(state, admin, {
      original_transaction_id: ren.transaction.id,
      refund_reference: 'ref_cancel_2',
      refund_type: 'cancelled',
      reason: 'Advertiser cancelled renewal invoice',
    });
    assert.equal(cancel.original.status, PointTransactionStatus.REVERSED);
    assert.equal(cancel.adjustment.points_awarded, -20);
    assert.equal(state.summaries['partner_01'].total_lifetime_points, 55);
  });

  // ---------------------------------------------------------------------------
  // D. COMMUNITY IMPACT
  // ---------------------------------------------------------------------------
  it('awards Community Impact points only when verified and honors configurable point values', () => {
    const state = createEmptyPointsStoreState();

    const unverified = processActivityEvent(state, admin, {
      user_id: 'citizen_01',
      activity_id: 'comm_1',
      activity_type: PerformanceActivityType.COMMUNITY_CAMPAIGN_APPROVED,
      transaction_reference: 'tx_comm_unv_1',
      impact_verified: false,
    });
    assert.equal(unverified.accepted, false);
    assert.equal(unverified.rejection_code, 'IMPACT_VERIFICATION_REQUIRED');

    updatePointRule(state, admin, 'rule_public_issue_resolution_verified', { points: 55 });
    updatePointRule(state, admin, 'rule_awareness_initiative_completed', { points: 38 });

    const c1 = processActivityEvent(state, admin, {
      user_id: 'citizen_01',
      activity_id: 'comm_ok_1',
      activity_type: PerformanceActivityType.COMMUNITY_CAMPAIGN_APPROVED,
      transaction_reference: 'tx_comm_ok_1',
      impact_verified: true,
    });
    const c2 = processActivityEvent(state, admin, {
      user_id: 'citizen_01',
      activity_id: 'res_ok_2',
      activity_type: PerformanceActivityType.PUBLIC_ISSUE_RESOLUTION_VERIFIED,
      transaction_reference: 'tx_comm_ok_2',
      impact_verified: true,
    });
    const c3 = processActivityEvent(state, admin, {
      user_id: 'citizen_01',
      activity_id: 'awa_ok_3',
      activity_type: PerformanceActivityType.AWARENESS_INITIATIVE_COMPLETED,
      transaction_reference: 'tx_comm_ok_3',
      impact_verified: true,
    });

    assert.equal(c1.points_awarded, 30);
    assert.equal(c2.points_awarded, 55);
    assert.equal(c3.points_awarded, 38);
    assert.equal(state.summaries['citizen_01'].total_lifetime_points, 123);
  });

  // ---------------------------------------------------------------------------
  // CROSS-CUTTING RULES: LIMITS, SELF-MANIPULATION, ADJUSTMENTS, APPEALS, IDEMPOTENCY
  // ---------------------------------------------------------------------------
  it('enforces daily and monthly limits, blocks self-approval, and prevents duplicate transactions', () => {
    const state = createEmptyPointsStoreState();
    updatePointRule(state, admin, 'rule_photo_story_approved', {
      maximum_daily_limit: 2,
      maximum_monthly_limit: 2,
    });

    // Self-approval by editor blocked
    const selfRes = processActivityEvent(state, editor, {
      user_id: editor.uid,
      activity_id: 'self_1',
      activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED,
      transaction_reference: 'tx_self_1',
      editorial_approved: true,
    });
    assert.equal(selfRes.accepted, false);
    assert.equal(selfRes.rejection_code, 'SELF_APPROVAL_BLOCKED');

    // Reporter cannot trigger scoring event directly
    assert.throws(() => {
      processActivityEvent(state, reporter, {
        user_id: reporter.uid,
        activity_id: 'cheat_1',
        activity_type: PerformanceActivityType.DOCUMENTARY_APPROVED,
        transaction_reference: 'tx_cheat_1',
        editorial_approved: true,
      });
    }, /FORBIDDEN/);

    // Daily limit = 2
    const p1 = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'ph_1',
      activity_type: PerformanceActivityType.PHOTO_STORY_APPROVED,
      transaction_reference: 'tx_ph_1',
      editorial_approved: true,
      occurred_at: '2026-12-12T08:00:00.000Z',
    });
    const dup = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'ph_1',
      activity_type: PerformanceActivityType.PHOTO_STORY_APPROVED,
      transaction_reference: 'tx_ph_1',
      editorial_approved: true,
      occurred_at: '2026-12-12T08:05:00.000Z',
    });
    const p2 = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'ph_2',
      activity_type: PerformanceActivityType.PHOTO_STORY_APPROVED,
      transaction_reference: 'tx_ph_2',
      editorial_approved: true,
      occurred_at: '2026-12-12T09:00:00.000Z',
    });
    const p3 = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'ph_3',
      activity_type: PerformanceActivityType.PHOTO_STORY_APPROVED,
      transaction_reference: 'tx_ph_3',
      editorial_approved: true,
      occurred_at: '2026-12-12T10:00:00.000Z',
    });

    assert.equal(p1.accepted, true);
    assert.equal(dup.duplicate, true);
    assert.equal(p2.accepted, true);
    assert.equal(p3.accepted, false);
    assert.equal(p3.rejection_code, 'DAILY_LIMIT_EXCEEDED');
    assert.equal(state.summaries[reporter.uid].total_lifetime_points, 20);
  });

  it('keeps manual admin adjustments separate with mandatory reasons and supports authorized appeals', () => {
    const state = createEmptyPointsStoreState();

    // Short reason rejected
    assert.throws(() => {
      applyAdminAdjustment(state, admin, {
        user_id: reporter.uid,
        points_delta: 25,
        reason: 'fix',
      });
    }, /INVALID_REASON/);

    const adj = applyAdminAdjustment(state, admin, {
      user_id: reporter.uid,
      points_delta: 15,
      reason: 'Special editorial commendation for flood coverage',
    });
    assert.equal(adj.transaction.is_admin_adjustment, true);
    assert.equal(state.summaries[reporter.uid].total_lifetime_points, 15);

    // Rejected transaction -> contributor opens appeal -> admin approves with override points
    const rejected = processActivityEvent(state, editor, {
      user_id: reporter.uid,
      activity_id: 'art_rej_1',
      activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED,
      transaction_reference: 'tx_rej_appeal_1',
      editorial_approved: false,
    });
    const dispute = submitDisputeAppeal(state, reporter, {
      transaction_id: rejected.transaction.id,
      dispute_reason: 'Story was approved verbally by desk chief; email screenshot attached.',
      evidence: 'evidence://mail-ref-102',
    });
    assert.equal(dispute.status, DisputeStatus.OPEN);

    const reviewed = reviewDisputeAppeal(state, admin, {
      dispute_id: dispute.id,
      decision: 'approve',
      resolution: 'Verified approval email and granted 20 points.',
      award_points_override: 20,
    });
    assert.equal(reviewed.dispute.status, DisputeStatus.RESOLVED_APPROVED);
    assert.equal(state.summaries[reporter.uid].total_lifetime_points, 35);
    assert.ok(state.auditLogs.length >= 4);
  });
});
