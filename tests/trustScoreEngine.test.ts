import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTrustDashboardView,
  calculateWeightedTrustScore,
  classifyTrustScore,
  createEmptyTrustStoreState,
  fileGrievanceComplaint,
  getPublicTrustBadge,
  recordVerifiedCorrection,
  resolveGrievanceCase,
  reviewTrustAppeal,
  startGrievanceInvestigation,
  submitEvidenceEvaluation,
  submitReporterGrievanceResponse,
  submitTrustAppeal,
  TRUST_ENGINE_WEIGHTS,
} from '../src/services/performance/trustScoreEngine';
import {
  createDefaultAuthoritativeRules,
  createEmptyPointsStoreState,
  processActivityEvent,
} from '../src/services/performance/pointsEngine';
import {
  PerformanceActivityType,
  TrustAppealStatus,
  TrustGrievanceStatus,
  TrustScoreLevel,
} from '../src/types/performance';

const editor = { uid: 'staff-editor', role: 'editor' as const };
const admin = { uid: 'staff-admin', role: 'admin' as const };
const franchiseOwner = { uid: 'franchise-01', role: 'franchise_owner' as const };
const reporter = { uid: 'reporter-01', role: 'reporter' as const };
const otherReporter = { uid: 'reporter-02', role: 'reporter' as const };

describe('Trust Score Engine — Weighted Model & Due-Process Safeguards', () => {
  it('enforces exact 35/20/20/10/10/5 weights summing to 100%', () => {
    const sum =
      TRUST_ENGINE_WEIGHTS.accuracy_score +
      TRUST_ENGINE_WEIGHTS.source_quality_score +
      TRUST_ENGINE_WEIGHTS.editorial_compliance_score +
      TRUST_ENGINE_WEIGHTS.responsibility_score +
      TRUST_ENGINE_WEIGHTS.grievance_resolution_score +
      TRUST_ENGINE_WEIGHTS.correction_transparency_score;
    assert.equal(Math.round(sum * 100), 100);

    const score = calculateWeightedTrustScore({
      accuracy_score: 100,
      source_quality_score: 80,
      editorial_compliance_score: 90,
      responsibility_score: 70,
      grievance_resolution_score: 60,
      correction_transparency_score: 50,
    });
    // 35 + 16 + 18 + 7 + 6 + 2.5 = 84.5
    assert.equal(score, 84.5);
  });

  it('classifies all 5 Trust Score levels and marks new users as Provisional / Not Enough History', () => {
    assert.equal(classifyTrustScore(100, 0).is_provisional, true);
    assert.equal(classifyTrustScore(100, 2).label, 'Provisional / Not Enough History');

    assert.equal(classifyTrustScore(95, 3).level, TrustScoreLevel.EXCELLENT_TRUST);
    assert.equal(classifyTrustScore(90, 5).label, 'Excellent Trust');
    assert.equal(classifyTrustScore(85, 5).label, 'Very Good');
    assert.equal(classifyTrustScore(75, 5).label, 'Good');
    assert.equal(classifyTrustScore(64, 5).label, 'Needs Improvement');
    assert.equal(classifyTrustScore(52, 5).label, 'Review Required');
  });

  it('keeps Trust Score completely independent from high Performance Points activity', () => {
    const pointsState = createEmptyPointsStoreState(createDefaultAuthoritativeRules('system'));
    const trustState = createEmptyTrustStoreState();

    // High publishing activity earns many performance points
    for (let i = 1; i <= 3; i++) {
      processActivityEvent(pointsState, editor, {
        user_id: reporter.uid,
        activity_id: `art_${i}`,
        activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED,
        transaction_reference: `tx:art:${i}:123`,
        story_id: `story_${i}`,
        content_format: 'article',
        editorial_approved: true,
      });
    }
    assert.equal(pointsState.summaries[reporter.uid].total_lifetime_points, 120);

    // Yet Trust Score remains strictly Provisional with NO score inflated by points
    const view = buildTrustDashboardView(trustState, reporter, reporter.uid);
    assert.equal(view.is_provisional, true);
    assert.equal(view.current_trust_score, null);
    assert.equal(view.display_label, 'Provisional / Not Enough History');
  });

  it('blocks unverified evidence, franchise owners, and editor self-evaluations', () => {
    const state = createEmptyTrustStoreState();

    assert.throws(
      () =>
        submitEvidenceEvaluation(state, franchiseOwner, {
          user_id: reporter.uid,
          pillar_deltas: { accuracy_score: -20 },
          evidence_verified: true,
          evidence_reference: 'fr_note_1',
          explanation: 'Franchise owner attempting arbitrary trust deduction.',
        }),
      /Franchise owners cannot modify/
    );

    assert.throws(
      () =>
        submitEvidenceEvaluation(state, editor, {
          user_id: editor.uid,
          pillar_deltas: { accuracy_score: 10 },
          evidence_verified: true,
          evidence_reference: 'self_eval_1',
          explanation: 'Attempting self-evaluation of trust score.',
        }),
      /cannot evaluate or alter their own/
    );

    assert.throws(
      () =>
        submitEvidenceEvaluation(state, editor, {
          user_id: reporter.uid,
          pillar_deltas: { accuracy_score: -10 },
          evidence_verified: false,
          evidence_reference: 'rumor_01',
          explanation: 'Unverified claim should be rejected by engine.',
        }),
      /UNVERIFIED_EVIDENCE/
    );
  });

  it('never penalizes raw complaints and enforces formal investigation + reporter response before adverse adjustment', () => {
    const state = createEmptyTrustStoreState();

    // Seed 3 verified reviews so reporter exits provisional state
    for (let i = 1; i <= 3; i++) {
      submitEvidenceEvaluation(state, editor, {
        user_id: reporter.uid,
        pillar_updates: {
          accuracy_score: 85,
          source_quality_score: 85,
          editorial_compliance_score: 85,
          responsibility_score: 85,
          grievance_resolution_score: 85,
          correction_transparency_score: 85,
        },
        evidence_verified: true,
        evidence_reference: `factcheck:${i}`,
        explanation: `Verified accurate filing review number ${i}.`,
      });
    }
    const baselineScore = state.records[reporter.uid].total_trust_score;
    assert.equal(baselineScore, 85);

    // 1. Raw complaint has ZERO score penalty
    const grievance = fileGrievanceComplaint(state, otherReporter, {
      user_id: reporter.uid,
      complaint_summary: 'Alleged misquoted figure in municipal water report.',
      alleged_pillar: 'accuracy_score',
    });
    assert.equal(grievance.score_delta_applied, 0);
    assert.equal(state.records[reporter.uid].total_trust_score, baselineScore);

    // 2. Trying adverse resolution without investigation MUST fail
    assert.throws(
      () =>
        resolveGrievanceCase(state, editor, {
          case_id: grievance.id,
          outcome: 'resolved_adverse_action',
          investigation_completed: false,
          evidence_verified: true,
          evidence_reference: 'ev_100',
          resolution_explanation: 'Skipping investigation must be blocked.',
        }),
      /INVESTIGATION_REQUIRED/
    );

    // 3. Start formal investigation (opens response window)
    startGrievanceInvestigation(state, editor, {
      case_id: grievance.id,
      response_window_hours: 72,
      confidential_note: 'Internal legal counsel briefed on source recording.',
    });

    // 4. Trying adverse resolution BEFORE reporter response opportunity MUST fail
    assert.throws(
      () =>
        resolveGrievanceCase(state, editor, {
          case_id: grievance.id,
          outcome: 'resolved_adverse_action',
          investigation_completed: true,
          evidence_verified: true,
          evidence_reference: 'ev_100',
          resolution_explanation: 'Attempting decision before reporter can respond.',
        }),
      /REPORTER_RESPONSE_REQUIRED/
    );

    // 5. Reporter submits response
    submitReporterGrievanceResponse(state, reporter, {
      case_id: grievance.id,
      response_text: 'Original budget document table 4 supports the reported figure.',
      counter_evidence: 'doc:municipal_budget_t4',
    });

    // 6. Now editor resolves with verified evidence & explanation
    const resolved = resolveGrievanceCase(state, editor, {
      case_id: grievance.id,
      outcome: 'resolved_adverse_action',
      investigation_completed: true,
      evidence_verified: true,
      evidence_reference: 'inv:budget_audit_99',
      resolution_explanation: 'One secondary quote required tighter attribution after review.',
      adverse_pillar_deltas: { accuracy_score: -10 },
      confidential_note: 'Restricted disciplinary memo #44.',
    });
    assert.equal(resolved.grievance.status, TrustGrievanceStatus.RESOLVED_ADVERSE_ACTION);
    // 35% of -10 = -3.5 points
    assert.equal(state.records[reporter.uid].total_trust_score, 81.5);

    // 7. Confidential notes MUST be redacted from reporter view and public badge
    const reporterView = buildTrustDashboardView(state, reporter, reporter.uid);
    assert.equal(reporterView.confidential_fields_redacted, true);
    assert.equal(reporterView.grievances[0].confidential_note, undefined);
    assert.equal(reporterView.review_history[0].confidential_note, undefined);

    const reviewerView = buildTrustDashboardView(state, admin, reporter.uid);
    assert.equal(reviewerView.confidential_fields_redacted, false);
    assert.equal(reviewerView.grievances[0].confidential_note, 'Restricted disciplinary memo #44.');

    const badge = getPublicTrustBadge(state, reporter.uid);
    assert.equal(badge.display_label, 'Very Good');
    assert.equal((badge as any).confidential_note, undefined);
  });

  it('supports appeals with exact score restoration and preserves full immutable history', () => {
    const state = createEmptyTrustStoreState();

    for (let i = 1; i <= 3; i++) {
      submitEvidenceEvaluation(state, editor, {
        user_id: reporter.uid,
        pillar_updates: {
          accuracy_score: 90,
          source_quality_score: 90,
          editorial_compliance_score: 90,
          responsibility_score: 90,
          grievance_resolution_score: 90,
          correction_transparency_score: 90,
        },
        evidence_verified: true,
        evidence_reference: `rev:${i}`,
        explanation: `Consistent verified accuracy review ${i}.`,
      });
    }
    assert.equal(state.records[reporter.uid].total_trust_score, 90);

    const adverse = submitEvidenceEvaluation(state, editor, {
      user_id: reporter.uid,
      pillar_deltas: { accuracy_score: -20 },
      evidence_verified: true,
      evidence_reference: 'rev:erroneous_check',
      explanation: 'Initial mismatch flagged in draft table.',
    });
    assert.equal(state.records[reporter.uid].total_trust_score, 83);

    const appeal = submitTrustAppeal(state, reporter, {
      history_entry_id: adverse.history.id,
      reason: 'Updated official corrigendum confirms the original figure was exact.',
      evidence_reference: 'official:corrigendum_2026',
    });
    assert.equal(appeal.status, TrustAppealStatus.OPEN);

    const overturned = reviewTrustAppeal(state, admin, {
      appeal_id: appeal.id,
      decision: 'approve_restore',
      resolution: 'Official corrigendum verified; prior accuracy deduction overturned.',
    });
    assert.equal(overturned.appeal.status, TrustAppealStatus.APPROVED_RESTORED);
    assert.equal(state.records[reporter.uid].total_trust_score, 90);
    assert.equal(state.history[adverse.history.id].is_restored, true);
    assert.ok(overturned.restoration_history);
  });

  it('records proactive verified corrections separately from undisclosed errors and blocks unauthorized reads', () => {
    const state = createEmptyTrustStoreState();

    const proactive = recordVerifiedCorrection(state, editor, {
      user_id: reporter.uid,
      story_id: 'story_404',
      summary: 'Reporter promptly corrected spelling of ward number within 10 minutes.',
      proactive_disclosure: true,
      evidence_reference: 'corr:404:log',
    });
    assert.equal(proactive.correction.proactive_disclosure, true);
    assert.equal(proactive.record.correction_transparency_score, 84);

    assert.throws(
      () => buildTrustDashboardView(state, otherReporter, reporter.uid),
      /FORBIDDEN/
    );
  });
});
