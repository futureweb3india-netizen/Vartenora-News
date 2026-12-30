/**
 * Authoritative Trust Score Engine (Core Domain Logic)
 *
 * Strictly separate from Performance Points:
 *   - High activity, upload volume, revenue, or point totals NEVER influence Trust Score.
 *   - All calculations execute exclusively on the authoritative backend (`server.ts`).
 *
 * 100-Point Weighted Model:
 *   1. Factual Accuracy (accuracy_score): 35%
 *   2. Source & Evidence Quality (source_quality_score): 20%
 *   3. Editorial & Ethical Compliance (editorial_compliance_score): 20%
 *   4. Timeliness & Professional Responsibility (responsibility_score): 10%
 *   5. Verified Grievance Resolution & Accountability (grievance_resolution_score): 10%
 *   6. Corrections & Transparency (correction_transparency_score): 5%
 *
 * Levels:
 *   90–100: Excellent Trust
 *   80–89:  Very Good
 *   70–79:  Good
 *   60–69:  Needs Improvement
 *   < 60:   Review Required
 *   New user (< MIN_VERIFIED_REPORTS_FOR_TRUST verified activities):
 *           "Provisional / Not Enough History" (never displays a fake 100 score!)
 */

import {
  PerformanceAuditAction,
  PerformanceAuditLog,
  TrustAppealStatus,
  TrustAssessmentType,
  TrustGrievanceCase,
  TrustGrievanceStatus,
  TrustIndicatorItem,
  TrustPillarScores,
  TrustScoreAppeal,
  TrustScoreCorrectionEntry,
  TrustScoreDashboardView,
  TrustScoreHistoryEntry,
  TrustScoreLevel,
  TrustScorePillarKey,
  TrustScoreRecord,
} from '../../types/performance';

export type TrustActorRole =
  | 'super_admin'
  | 'admin'
  | 'editor'
  | 'correspondent'
  | 'reporter'
  | 'user'
  | 'franchise'
  | 'franchise_owner';

export interface TrustActor {
  uid: string;
  role: TrustActorRole;
}

export const MIN_VERIFIED_REPORTS_FOR_TRUST = 3;
export const DEFAULT_REPORTER_RESPONSE_WINDOW_HOURS = 72;

export const TRUST_ENGINE_WEIGHTS: TrustPillarScores = {
  accuracy_score: 0.35,
  source_quality_score: 0.2,
  editorial_compliance_score: 0.2,
  responsibility_score: 0.1,
  grievance_resolution_score: 0.1,
  correction_transparency_score: 0.05,
};

export const TRUST_PILLAR_META: ReadonlyArray<{
  key: TrustScorePillarKey;
  label: string;
  weightPercent: number;
  description: string;
}> = [
  {
    key: 'accuracy_score',
    label: 'Factual Accuracy',
    weightPercent: 35,
    description: 'Verified factual precision, zero fabricated claims, accurate names/figures/dates.',
  },
  {
    key: 'source_quality_score',
    label: 'Source & Evidence Quality',
    weightPercent: 20,
    description: 'Primary source corroboration, documented records, and transparent attribution.',
  },
  {
    key: 'editorial_compliance_score',
    label: 'Editorial & Ethical Compliance',
    weightPercent: 20,
    description: 'Adherence to ethics, defamation safety, privacy, and non-sensational reporting.',
  },
  {
    key: 'responsibility_score',
    label: 'Timeliness & Professional Responsibility',
    weightPercent: 10,
    description: 'Dependable filing discipline, assignment ownership, and professional conduct.',
  },
  {
    key: 'grievance_resolution_score',
    label: 'Verified Grievance Resolution & Accountability',
    weightPercent: 10,
    description: 'Accountable responses and cooperative resolution on verified complaints.',
  },
  {
    key: 'correction_transparency_score',
    label: 'Corrections & Transparency',
    weightPercent: 5,
    description: 'Prompt, honest disclosure and verified corrections whenever errors occur.',
  },
];

export const TRUST_LEVEL_LABELS: Record<TrustScoreLevel, string> = {
  [TrustScoreLevel.PROVISIONAL]: 'Provisional / Not Enough History',
  [TrustScoreLevel.EXCELLENT_TRUST]: 'Excellent Trust',
  [TrustScoreLevel.VERY_GOOD]: 'Very Good',
  [TrustScoreLevel.GOOD]: 'Good',
  [TrustScoreLevel.NEEDS_IMPROVEMENT]: 'Needs Improvement',
  [TrustScoreLevel.REVIEW_REQUIRED]: 'Review Required',
};

export const TRUST_LEVEL_BANDS = [
  { min: 90, max: 100, level: TrustScoreLevel.EXCELLENT_TRUST, label: 'Excellent Trust' },
  { min: 80, max: 89.99, level: TrustScoreLevel.VERY_GOOD, label: 'Very Good' },
  { min: 70, max: 79.99, level: TrustScoreLevel.GOOD, label: 'Good' },
  { min: 60, max: 69.99, level: TrustScoreLevel.NEEDS_IMPROVEMENT, label: 'Needs Improvement' },
  { min: 0, max: 59.99, level: TrustScoreLevel.REVIEW_REQUIRED, label: 'Review Required' },
] as const;

export interface TrustScoreStoreState {
  records: Record<string, TrustScoreRecord>;
  verifiedActivityCounts: Record<string, number>;
  history: Record<string, TrustScoreHistoryEntry>;
  grievances: Record<string, TrustGrievanceCase>;
  corrections: Record<string, TrustScoreCorrectionEntry>;
  appeals: Record<string, TrustScoreAppeal>;
  auditLogs: PerformanceAuditLog[];
}

export const createEmptyTrustStoreState = (): TrustScoreStoreState => ({
  records: {},
  verifiedActivityCounts: {},
  history: {},
  grievances: {},
  corrections: {},
  appeals: {},
  auditLogs: [],
});

// -----------------------------------------------------------------------------
// INTERNAL HELPERS
// -----------------------------------------------------------------------------
const makeId = (prefix: string): string =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const clampPillar = (val: number): number => {
  const n = Number(val);
  if (!Number.isFinite(n)) throw new Error('INVALID_SCORE: Pillar score must be a finite number.');
  return Math.round(Math.max(0, Math.min(100, n)) * 100) / 100;
};

export const calculateWeightedTrustScore = (pillars: TrustPillarScores): number => {
  const total =
    clampPillar(pillars.accuracy_score) * TRUST_ENGINE_WEIGHTS.accuracy_score +
    clampPillar(pillars.source_quality_score) * TRUST_ENGINE_WEIGHTS.source_quality_score +
    clampPillar(pillars.editorial_compliance_score) * TRUST_ENGINE_WEIGHTS.editorial_compliance_score +
    clampPillar(pillars.responsibility_score) * TRUST_ENGINE_WEIGHTS.responsibility_score +
    clampPillar(pillars.grievance_resolution_score) * TRUST_ENGINE_WEIGHTS.grievance_resolution_score +
    clampPillar(pillars.correction_transparency_score) * TRUST_ENGINE_WEIGHTS.correction_transparency_score;
  return Math.round(Math.max(0, Math.min(100, total)) * 100) / 100;
};

export const classifyTrustScore = (
  score: number | null,
  verifiedActivityCount: number
): { level: TrustScoreLevel; label: string; is_provisional: boolean } => {
  if (verifiedActivityCount < MIN_VERIFIED_REPORTS_FOR_TRUST || score === null) {
    return {
      level: TrustScoreLevel.PROVISIONAL,
      label: TRUST_LEVEL_LABELS[TrustScoreLevel.PROVISIONAL],
      is_provisional: true,
    };
  }
  if (score >= 90) {
    return { level: TrustScoreLevel.EXCELLENT_TRUST, label: 'Excellent Trust', is_provisional: false };
  }
  if (score >= 80) {
    return { level: TrustScoreLevel.VERY_GOOD, label: 'Very Good', is_provisional: false };
  }
  if (score >= 70) {
    return { level: TrustScoreLevel.GOOD, label: 'Good', is_provisional: false };
  }
  if (score >= 60) {
    return { level: TrustScoreLevel.NEEDS_IMPROVEMENT, label: 'Needs Improvement', is_provisional: false };
  }
  return { level: TrustScoreLevel.REVIEW_REQUIRED, label: 'Review Required', is_provisional: false };
};

export const isAuthorizedEditorialReviewer = (role: TrustActorRole): boolean =>
  role === 'editor' || role === 'admin' || role === 'super_admin';

export const isAdminReviewer = (role: TrustActorRole): boolean =>
  role === 'admin' || role === 'super_admin';

const assertAuthorizedReviewer = (actor: TrustActor, targetUserId: string): void => {
  if (actor.role === 'franchise' || actor.role === 'franchise_owner') {
    throw new Error('FORBIDDEN: Franchise owners cannot modify or reduce a reporter Trust Score.');
  }
  if (!isAuthorizedEditorialReviewer(actor.role)) {
    throw new Error('FORBIDDEN: Only authorized editorial reviewers (editor, admin, super_admin) may evaluate Trust Scores.');
  }
  if (actor.uid === targetUserId && !isAdminReviewer(actor.role)) {
    throw new Error('FORBIDDEN: Reviewers cannot evaluate or alter their own Trust Score.');
  }
};

const getDefaultBaselinePillars = (): TrustPillarScores => ({
  accuracy_score: 75,
  source_quality_score: 75,
  editorial_compliance_score: 80,
  responsibility_score: 75,
  grievance_resolution_score: 80,
  correction_transparency_score: 80,
});

const extractPillars = (record: TrustScoreRecord): TrustPillarScores => ({
  accuracy_score: record.accuracy_score,
  source_quality_score: record.source_quality_score,
  editorial_compliance_score: record.editorial_compliance_score,
  responsibility_score: record.responsibility_score,
  grievance_resolution_score: record.grievance_resolution_score,
  correction_transparency_score: record.correction_transparency_score,
});

const getOrInitRecord = (state: TrustScoreStoreState, userId: string, nowIso: string): TrustScoreRecord => {
  if (!state.records[userId]) {
    const base = getDefaultBaselinePillars();
    state.records[userId] = {
      id: userId,
      user_id: userId,
      ...base,
      total_trust_score: calculateWeightedTrustScore(base),
      calculated_at: nowIso,
      reviewed_by: null,
    };
  }
  return state.records[userId];
};

const appendAudit = (
  state: TrustScoreStoreState,
  entry: Omit<PerformanceAuditLog, 'id' | 'timestamp'>,
  nowIso: string
): PerformanceAuditLog => {
  const full: PerformanceAuditLog = {
    id: makeId('taud'),
    ...entry,
    timestamp: nowIso,
  };
  state.auditLogs.unshift(full);
  return full;
};

// -----------------------------------------------------------------------------
// 1. VERIFIED EVIDENCE EVALUATION (Authorized Editorial Reviewers Only)
// -----------------------------------------------------------------------------
export interface SubmitEvidenceEvaluationInput {
  user_id: string;
  pillar_updates?: Partial<TrustPillarScores>;
  pillar_deltas?: Partial<TrustPillarScores>;
  assessment_type?: TrustAssessmentType;
  evidence_verified: boolean;
  evidence_reference: string;
  explanation: string;
  confidential_note?: string | null;
  occurred_at?: string;
}

export const submitEvidenceEvaluation = (
  state: TrustScoreStoreState,
  actor: TrustActor,
  input: SubmitEvidenceEvaluationInput
): {
  record: TrustScoreRecord;
  history: TrustScoreHistoryEntry;
  classification: { level: TrustScoreLevel; label: string; is_provisional: boolean };
  verified_activity_count: number;
} => {
  if (!input.user_id) throw new Error('INVALID_INPUT: user_id is required.');
  assertAuthorizedReviewer(actor, input.user_id);

  if (input.evidence_verified !== true) {
    throw new Error('UNVERIFIED_EVIDENCE: Only documented and verified evidence may adjust a Trust Score.');
  }
  if (!input.evidence_reference || input.evidence_reference.trim().length < 4) {
    throw new Error('INVALID_EVIDENCE: A documented evidence_reference is required.');
  }
  if (!input.explanation || input.explanation.trim().length < 10) {
    throw new Error('INVALID_REASON: A transparent explanation (min 10 characters) is required.');
  }

  const nowIso = input.occurred_at || new Date().toISOString();
  const prevRecord = getOrInitRecord(state, input.user_id, nowIso);
  const prevPillars = extractPillars(prevRecord);
  const prevScore = prevRecord.total_trust_score;

  const nextPillars: TrustPillarScores = { ...prevPillars };
  const keys = Object.keys(TRUST_ENGINE_WEIGHTS) as TrustScorePillarKey[];

  for (const k of keys) {
    if (input.pillar_updates && input.pillar_updates[k] !== undefined) {
      nextPillars[k] = clampPillar(input.pillar_updates[k]!);
    } else if (input.pillar_deltas && input.pillar_deltas[k] !== undefined) {
      const delta = Number(input.pillar_deltas[k]);
      if (!Number.isFinite(delta) || Math.abs(delta) > 40) {
        throw new Error(`INVALID_DELTA: Delta for ${k} must be finite and within +/-40.`);
      }
      nextPillars[k] = clampPillar(nextPillars[k] + delta);
    }
  }

  const newTotal = calculateWeightedTrustScore(nextPillars);
  const isAdverse = newTotal < prevScore;

  const nextCount = (state.verifiedActivityCounts[input.user_id] || 0) + 1;
  state.verifiedActivityCounts[input.user_id] = nextCount;

  const updatedRecord: TrustScoreRecord = {
    id: input.user_id,
    user_id: input.user_id,
    ...nextPillars,
    total_trust_score: newTotal,
    calculated_at: nowIso,
    reviewed_by: actor.uid,
  };
  state.records[input.user_id] = updatedRecord;

  const actualDeltas: Partial<TrustPillarScores> = {};
  for (const k of keys) {
    const diff = Math.round((nextPillars[k] - prevPillars[k]) * 100) / 100;
    if (diff !== 0) actualDeltas[k] = diff;
  }

  const historyEntry: TrustScoreHistoryEntry = {
    id: makeId('tsh'),
    user_id: input.user_id,
    previous_score: prevScore,
    new_score: newTotal,
    reason: input.explanation.trim(),
    evidence_reference: input.evidence_reference.trim(),
    reviewer_id: actor.uid,
    created_at: nowIso,
    assessment_type: input.assessment_type || (isAdverse ? TrustAssessmentType.VERIFIED_EVIDENCE : TrustAssessmentType.POSITIVE_INDICATOR),
    pillar_deltas: actualDeltas,
    previous_pillars: prevPillars,
    new_pillars: nextPillars,
    is_adverse: isAdverse,
    is_restored: false,
    confidential_note: input.confidential_note?.trim() || null,
  };
  state.history[historyEntry.id] = historyEntry;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.TRUST_CALCULATED,
      affected_user_id: input.user_id,
      reference_id: historyEntry.id,
      old_value: { total_trust_score: prevScore, pillars: prevPillars },
      new_value: {
        total_trust_score: newTotal,
        pillars: nextPillars,
        evidence_reference: historyEntry.evidence_reference,
        verified_activity_count: nextCount,
      },
    },
    nowIso
  );

  return {
    record: updatedRecord,
    history: historyEntry,
    classification: classifyTrustScore(newTotal, nextCount),
    verified_activity_count: nextCount,
  };
};

// -----------------------------------------------------------------------------
// 2. VERIFIED CORRECTIONS & TRANSPARENCY (5% Pillar)
// -----------------------------------------------------------------------------
export interface RecordVerifiedCorrectionInput {
  user_id: string;
  story_id: string;
  summary: string;
  proactive_disclosure: boolean;
  evidence_reference: string;
  confidential_note?: string | null;
  occurred_at?: string;
}

export const recordVerifiedCorrection = (
  state: TrustScoreStoreState,
  actor: TrustActor,
  input: RecordVerifiedCorrectionInput
): {
  correction: TrustScoreCorrectionEntry;
  record: TrustScoreRecord;
  history: TrustScoreHistoryEntry;
} => {
  assertAuthorizedReviewer(actor, input.user_id);
  if (!input.story_id || !input.summary || input.summary.trim().length < 10) {
    throw new Error('INVALID_INPUT: story_id and clear summary (min 10 chars) are required.');
  }
  if (!input.evidence_reference || input.evidence_reference.trim().length < 4) {
    throw new Error('INVALID_EVIDENCE: Verified correction requires an evidence_reference.');
  }

  const nowIso = input.occurred_at || new Date().toISOString();
  const correction: TrustScoreCorrectionEntry = {
    id: makeId('tcor'),
    user_id: input.user_id,
    story_id: input.story_id.trim(),
    summary: input.summary.trim(),
    proactive_disclosure: Boolean(input.proactive_disclosure),
    evidence_reference: input.evidence_reference.trim(),
    verified_by: actor.uid,
    created_at: nowIso,
  };
  state.corrections[correction.id] = correction;

  // Proactive transparent correction rewards transparency modestly; undisclosed error deducts slightly
  const evalRes = submitEvidenceEvaluation(state, actor, {
    user_id: input.user_id,
    assessment_type: TrustAssessmentType.VERIFIED_CORRECTION,
    pillar_deltas: input.proactive_disclosure
      ? { correction_transparency_score: 4 }
      : { correction_transparency_score: -5, accuracy_score: -3 },
    evidence_verified: true,
    evidence_reference: input.evidence_reference.trim(),
    explanation: input.proactive_disclosure
      ? `Proactive verified correction disclosed on story ${input.story_id}: ${input.summary.trim()}`
      : `Undisclosed error corrected after review on story ${input.story_id}: ${input.summary.trim()}`,
    confidential_note: input.confidential_note,
    occurred_at: nowIso,
  });

  return { correction, record: evalRes.record, history: evalRes.history };
};

// -----------------------------------------------------------------------------
// 3. GRIEVANCE WORKFLOW: NO RAW-COMPLAINT PENALTY, MANDATORY INVESTIGATION & RESPONSE
// -----------------------------------------------------------------------------
export interface FileGrievanceInput {
  user_id: string;
  complaint_summary: string;
  alleged_pillar: TrustScorePillarKey;
  evidence_reference?: string | null;
  occurred_at?: string;
}

export const fileGrievanceComplaint = (
  state: TrustScoreStoreState,
  actor: TrustActor,
  input: FileGrievanceInput
): TrustGrievanceCase => {
  if (!input.user_id || !input.complaint_summary || input.complaint_summary.trim().length < 10) {
    throw new Error('INVALID_INPUT: Target user_id and complaint_summary (min 10 chars) are required.');
  }
  if (!(input.alleged_pillar in TRUST_ENGINE_WEIGHTS)) {
    throw new Error('INVALID_PILLAR: alleged_pillar must be one of the 6 trust pillars.');
  }

  const nowIso = input.occurred_at || new Date().toISOString();
  const grievance: TrustGrievanceCase = {
    id: makeId('tgrv'),
    user_id: input.user_id,
    complainant_id: actor.uid,
    complaint_summary: input.complaint_summary.trim(),
    alleged_pillar: input.alleged_pillar,
    status: TrustGrievanceStatus.REPORTED,
    investigation_started_at: null,
    investigation_completed: false,
    investigator_id: null,
    evidence_verified: false,
    evidence_reference: input.evidence_reference?.trim() || null,
    reporter_response_due_at: null,
    reporter_response: null,
    reporter_counter_evidence: null,
    reporter_responded_at: null,
    resolution_explanation: null,
    score_delta_applied: 0, // Zero penalty on raw complaint!
    history_entry_id: null,
    confidential_note: null,
    created_at: nowIso,
    updated_at: nowIso,
  };
  state.grievances[grievance.id] = grievance;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.DISPUTE_OPENED,
      affected_user_id: input.user_id,
      reference_id: grievance.id,
      old_value: null,
      new_value: {
        type: 'grievance_filed_no_penalty',
        alleged_pillar: input.alleged_pillar,
        score_delta_applied: 0,
      },
    },
    nowIso
  );

  return grievance;
};

export const startGrievanceInvestigation = (
  state: TrustScoreStoreState,
  actor: TrustActor,
  input: {
    case_id: string;
    response_window_hours?: number;
    confidential_note?: string | null;
    occurred_at?: string;
  }
): TrustGrievanceCase => {
  const grievance = state.grievances[input.case_id];
  if (!grievance) throw new Error(`NOT_FOUND: Grievance case "${input.case_id}" not found.`);
  assertAuthorizedReviewer(actor, grievance.user_id);

  if (
    grievance.status !== TrustGrievanceStatus.REPORTED &&
    grievance.status !== TrustGrievanceStatus.UNDER_INVESTIGATION
  ) {
    throw new Error('INVALID_STATE: Investigation can only be started on an open grievance.');
  }

  const nowIso = input.occurred_at || new Date().toISOString();
  const windowHours =
    typeof input.response_window_hours === 'number' && input.response_window_hours > 0
      ? Math.min(336, input.response_window_hours)
      : DEFAULT_REPORTER_RESPONSE_WINDOW_HOURS;
  const dueIso = new Date(Date.parse(nowIso) + windowHours * 3600 * 1000).toISOString();

  grievance.status = TrustGrievanceStatus.AWAITING_REPORTER_RESPONSE;
  grievance.investigation_started_at = nowIso;
  grievance.investigator_id = actor.uid;
  grievance.reporter_response_due_at = dueIso;
  if (input.confidential_note) {
    grievance.confidential_note = input.confidential_note.trim();
  }
  grievance.updated_at = nowIso;
  return grievance;
};

export const submitReporterGrievanceResponse = (
  state: TrustScoreStoreState,
  actor: TrustActor,
  input: {
    case_id: string;
    response_text: string;
    counter_evidence?: string | null;
    occurred_at?: string;
  }
): TrustGrievanceCase => {
  const grievance = state.grievances[input.case_id];
  if (!grievance) throw new Error(`NOT_FOUND: Grievance case "${input.case_id}" not found.`);
  if (grievance.user_id !== actor.uid && !isAdminReviewer(actor.role)) {
    throw new Error('FORBIDDEN: Only the subject reporter (or admin) may submit a response.');
  }
  if (!input.response_text || input.response_text.trim().length < 10) {
    throw new Error('INVALID_INPUT: Reporter response must be at least 10 characters.');
  }
  if (
    grievance.status === TrustGrievanceStatus.RESOLVED_ADVERSE_ACTION ||
    grievance.status === TrustGrievanceStatus.RESOLVED_NO_ACTION ||
    grievance.status === TrustGrievanceStatus.DISMISSED
  ) {
    throw new Error('INVALID_STATE: Grievance case is already closed.');
  }

  const nowIso = input.occurred_at || new Date().toISOString();
  grievance.reporter_response = input.response_text.trim();
  grievance.reporter_counter_evidence = input.counter_evidence?.trim() || null;
  grievance.reporter_responded_at = nowIso;
  grievance.status = TrustGrievanceStatus.UNDER_INVESTIGATION;
  grievance.updated_at = nowIso;
  return grievance;
};

export interface ResolveGrievanceInput {
  case_id: string;
  outcome: 'dismissed' | 'resolved_no_action' | 'resolved_adverse_action';
  investigation_completed: boolean;
  evidence_verified: boolean;
  evidence_reference?: string | null;
  resolution_explanation: string;
  adverse_pillar_deltas?: Partial<TrustPillarScores>;
  response_window_expired_override?: boolean;
  confidential_note?: string | null;
  occurred_at?: string;
}

export const resolveGrievanceCase = (
  state: TrustScoreStoreState,
  actor: TrustActor,
  input: ResolveGrievanceInput
): {
  grievance: TrustGrievanceCase;
  record?: TrustScoreRecord;
  history?: TrustScoreHistoryEntry;
} => {
  const grievance = state.grievances[input.case_id];
  if (!grievance) throw new Error(`NOT_FOUND: Grievance case "${input.case_id}" not found.`);
  assertAuthorizedReviewer(actor, grievance.user_id);

  if (
    grievance.status === TrustGrievanceStatus.RESOLVED_ADVERSE_ACTION ||
    grievance.status === TrustGrievanceStatus.RESOLVED_NO_ACTION ||
    grievance.status === TrustGrievanceStatus.DISMISSED ||
    grievance.status === TrustGrievanceStatus.OVERTURNED_RESTORED
  ) {
    throw new Error('INVALID_STATE: Grievance case has already been resolved.');
  }

  if (!input.resolution_explanation || input.resolution_explanation.trim().length < 10) {
    throw new Error('INVALID_REASON: Transparent resolution explanation (min 10 chars) is required.');
  }

  const nowIso = input.occurred_at || new Date().toISOString();

  // Adverse adjustment STRICTLY requires:
  //  1) Completed investigation
  //  2) Documented verified evidence
  //  3) Reporter given opportunity to respond (either responded OR response window expired)
  if (input.outcome === 'resolved_adverse_action') {
    if (!grievance.investigation_started_at || input.investigation_completed !== true) {
      throw new Error(
        'INVESTIGATION_REQUIRED: Complaints must be formally investigated before any adverse Trust Score adjustment.'
      );
    }
    if (input.evidence_verified !== true || !input.evidence_reference || input.evidence_reference.trim().length < 4) {
      throw new Error(
        'UNVERIFIED_EVIDENCE: Adverse score adjustments require documented, verified evidence.'
      );
    }
    const windowExpired =
      Boolean(input.response_window_expired_override) ||
      (grievance.reporter_response_due_at !== null &&
        Date.parse(nowIso) >= Date.parse(grievance.reporter_response_due_at));

    if (!grievance.reporter_responded_at && !windowExpired) {
      throw new Error(
        'REPORTER_RESPONSE_REQUIRED: Reporter must be given an opportunity to respond before applying an adverse adjustment.'
      );
    }

    const deltas = input.adverse_pillar_deltas || { [grievance.alleged_pillar]: -10 };
    const evalRes = submitEvidenceEvaluation(state, actor, {
      user_id: grievance.user_id,
      assessment_type: TrustAssessmentType.INVESTIGATION_FINDING,
      pillar_deltas: deltas,
      evidence_verified: true,
      evidence_reference: input.evidence_reference.trim(),
      explanation: `Investigation finding (${grievance.id}): ${input.resolution_explanation.trim()}`,
      confidential_note: input.confidential_note,
      occurred_at: nowIso,
    });

    evalRes.history.grievance_case_id = grievance.id;
    grievance.investigation_completed = true;
    grievance.evidence_verified = true;
    grievance.evidence_reference = input.evidence_reference.trim();
    grievance.investigator_id = actor.uid;
    grievance.resolution_explanation = input.resolution_explanation.trim();
    grievance.status = TrustGrievanceStatus.RESOLVED_ADVERSE_ACTION;
    grievance.score_delta_applied = Math.round((evalRes.history.new_score - evalRes.history.previous_score) * 100) / 100;
    grievance.history_entry_id = evalRes.history.id;
    grievance.confidential_note = input.confidential_note?.trim() || grievance.confidential_note || null;
    grievance.updated_at = nowIso;

    return { grievance, record: evalRes.record, history: evalRes.history };
  }

  // Dismissed or resolved_no_action => strictly ZERO penalty!
  grievance.investigation_completed = Boolean(input.investigation_completed);
  grievance.evidence_verified = Boolean(input.evidence_verified);
  if (input.evidence_reference) grievance.evidence_reference = input.evidence_reference.trim();
  grievance.investigator_id = actor.uid;
  grievance.resolution_explanation = input.resolution_explanation.trim();
  grievance.status =
    input.outcome === 'dismissed'
      ? TrustGrievanceStatus.DISMISSED
      : TrustGrievanceStatus.RESOLVED_NO_ACTION;
  grievance.score_delta_applied = 0;
  grievance.confidential_note = input.confidential_note?.trim() || grievance.confidential_note || null;
  grievance.updated_at = nowIso;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.DISPUTE_RESOLVED,
      affected_user_id: grievance.user_id,
      reference_id: grievance.id,
      old_value: { status: TrustGrievanceStatus.UNDER_INVESTIGATION },
      new_value: {
        status: grievance.status,
        score_delta_applied: 0,
        resolution_explanation: grievance.resolution_explanation,
      },
    },
    nowIso
  );

  return { grievance };
};

// -----------------------------------------------------------------------------
// 4. APPEALS & SCORE RESTORATION ON OVERTURN
// -----------------------------------------------------------------------------
export const submitTrustAppeal = (
  state: TrustScoreStoreState,
  actor: TrustActor,
  input: {
    history_entry_id: string;
    reason: string;
    evidence_reference?: string | null;
    occurred_at?: string;
  }
): TrustScoreAppeal => {
  const entry = state.history[input.history_entry_id];
  if (!entry) throw new Error(`NOT_FOUND: Trust history entry "${input.history_entry_id}" not found.`);
  if (entry.user_id !== actor.uid && !isAdminReviewer(actor.role)) {
    throw new Error('FORBIDDEN: You can only appeal your own Trust Score assessments.');
  }
  if (!input.reason || input.reason.trim().length < 10) {
    throw new Error('INVALID_REASON: Appeal reason must be at least 10 characters.');
  }

  const nowIso = input.occurred_at || new Date().toISOString();
  const appeal: TrustScoreAppeal = {
    id: makeId('tapl'),
    user_id: entry.user_id,
    history_entry_id: entry.id,
    grievance_case_id: entry.grievance_case_id || null,
    reason: input.reason.trim(),
    evidence_reference: input.evidence_reference?.trim() || null,
    status: TrustAppealStatus.OPEN,
    reviewer_id: null,
    resolution: null,
    restoration_history_id: null,
    confidential_note: null,
    created_at: nowIso,
    resolved_at: null,
  };
  state.appeals[appeal.id] = appeal;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.DISPUTE_OPENED,
      affected_user_id: entry.user_id,
      reference_id: appeal.id,
      old_value: { history_entry_id: entry.id },
      new_value: { status: TrustAppealStatus.OPEN },
    },
    nowIso
  );

  return appeal;
};

export const reviewTrustAppeal = (
  state: TrustScoreStoreState,
  actor: TrustActor,
  input: {
    appeal_id: string;
    decision: 'approve_restore' | 'reject';
    resolution: string;
    confidential_note?: string | null;
    occurred_at?: string;
  }
): {
  appeal: TrustScoreAppeal;
  record?: TrustScoreRecord;
  restoration_history?: TrustScoreHistoryEntry;
} => {
  const appeal = state.appeals[input.appeal_id];
  if (!appeal) throw new Error(`NOT_FOUND: Trust appeal "${input.appeal_id}" not found.`);
  assertAuthorizedReviewer(actor, appeal.user_id);

  if (appeal.status !== TrustAppealStatus.OPEN && appeal.status !== TrustAppealStatus.UNDER_REVIEW) {
    throw new Error('INVALID_STATE: Appeal has already been resolved.');
  }
  if (!input.resolution || input.resolution.trim().length < 10) {
    throw new Error('INVALID_REASON: Appeal resolution explanation (min 10 chars) is required.');
  }

  const nowIso = input.occurred_at || new Date().toISOString();
  appeal.reviewer_id = actor.uid;
  appeal.resolution = input.resolution.trim();
  appeal.resolved_at = nowIso;
  if (input.confidential_note) appeal.confidential_note = input.confidential_note.trim();

  if (input.decision === 'reject') {
    appeal.status = TrustAppealStatus.REJECTED;
    appendAudit(
      state,
      {
        actor_id: actor.uid,
        action: PerformanceAuditAction.DISPUTE_RESOLVED,
        affected_user_id: appeal.user_id,
        reference_id: appeal.id,
        old_value: { status: TrustAppealStatus.OPEN },
        new_value: { status: TrustAppealStatus.REJECTED, resolution: appeal.resolution },
      },
      nowIso
    );
    return { appeal };
  }

  // Approve & restore original pillar values (append-only restoration record, NEVER deletes history)
  const targetHistory = state.history[appeal.history_entry_id];
  if (!targetHistory) {
    throw new Error(`NOT_FOUND: Original history entry "${appeal.history_entry_id}" not found.`);
  }

  const currentRecord = getOrInitRecord(state, appeal.user_id, nowIso);
  const currentPillars = extractPillars(currentRecord);
  const prevScore = currentRecord.total_trust_score;

  // Restore exact pillar deltas taken by the overturned assessment
  const restoredPillars: TrustPillarScores = { ...currentPillars };
  const keys = Object.keys(TRUST_ENGINE_WEIGHTS) as TrustScorePillarKey[];
  for (const k of keys) {
    if (targetHistory.pillar_deltas && targetHistory.pillar_deltas[k] !== undefined) {
      restoredPillars[k] = clampPillar(restoredPillars[k] - targetHistory.pillar_deltas[k]!);
    } else if (targetHistory.previous_pillars && targetHistory.previous_pillars[k] !== undefined) {
      restoredPillars[k] = clampPillar(targetHistory.previous_pillars[k]!);
    }
  }

  const restoredTotal = calculateWeightedTrustScore(restoredPillars);
  const updatedRecord: TrustScoreRecord = {
    id: appeal.user_id,
    user_id: appeal.user_id,
    ...restoredPillars,
    total_trust_score: restoredTotal,
    calculated_at: nowIso,
    reviewed_by: actor.uid,
  };
  state.records[appeal.user_id] = updatedRecord;

  targetHistory.is_restored = true;

  const restoreHistory: TrustScoreHistoryEntry = {
    id: makeId('tsh_restore'),
    user_id: appeal.user_id,
    previous_score: prevScore,
    new_score: restoredTotal,
    reason: `Score restored — appeal ${appeal.id} overturned assessment ${targetHistory.id}: ${input.resolution.trim()}`,
    evidence_reference: appeal.evidence_reference || targetHistory.evidence_reference,
    reviewer_id: actor.uid,
    created_at: nowIso,
    assessment_type: TrustAssessmentType.APPEAL_RESTORATION,
    previous_pillars: currentPillars,
    new_pillars: restoredPillars,
    appeal_id: appeal.id,
    grievance_case_id: appeal.grievance_case_id,
    is_adverse: false,
    is_restored: false,
    confidential_note: input.confidential_note?.trim() || null,
  };
  state.history[restoreHistory.id] = restoreHistory;

  if (appeal.grievance_case_id && state.grievances[appeal.grievance_case_id]) {
    state.grievances[appeal.grievance_case_id].status = TrustGrievanceStatus.OVERTURNED_RESTORED;
    state.grievances[appeal.grievance_case_id].updated_at = nowIso;
  }

  appeal.status = TrustAppealStatus.APPROVED_RESTORED;
  appeal.restoration_history_id = restoreHistory.id;

  appendAudit(
    state,
    {
      actor_id: actor.uid,
      action: PerformanceAuditAction.TRUST_OVERRIDDEN,
      affected_user_id: appeal.user_id,
      reference_id: appeal.id,
      old_value: { total_trust_score: prevScore, overturned_history_id: targetHistory.id },
      new_value: {
        total_trust_score: restoredTotal,
        restoration_history_id: restoreHistory.id,
        status: TrustAppealStatus.APPROVED_RESTORED,
      },
    },
    nowIso
  );

  return { appeal, record: updatedRecord, restoration_history: restoreHistory };
};

// -----------------------------------------------------------------------------
// 5. CONFIDENTIALITY-SAFE DASHBOARD & PUBLIC BADGE BUILDERS
// -----------------------------------------------------------------------------
const redactGrievance = (g: TrustGrievanceCase, canSeeConfidential: boolean): TrustGrievanceCase => {
  if (canSeeConfidential) return { ...g };
  const { confidential_note: _omitted, ...safe } = g;
  return safe;
};

const redactAppeal = (a: TrustScoreAppeal, canSeeConfidential: boolean): TrustScoreAppeal => {
  if (canSeeConfidential) return { ...a };
  const { confidential_note: _omitted, ...safe } = a;
  return safe;
};

const redactHistory = (h: TrustScoreHistoryEntry, canSeeConfidential: boolean): TrustScoreHistoryEntry => {
  if (canSeeConfidential) return { ...h };
  const { confidential_note: _omitted, ...safe } = h;
  return safe;
};

export const getPublicTrustBadge = (
  state: TrustScoreStoreState,
  userId: string
): {
  user_id: string;
  is_provisional: boolean;
  level: TrustScoreLevel;
  display_label: string;
} => {
  const count = state.verifiedActivityCounts[userId] || 0;
  const record = state.records[userId];
  const score = record ? record.total_trust_score : null;
  const info = classifyTrustScore(score, count);
  return {
    user_id: userId,
    is_provisional: info.is_provisional,
    level: info.level,
    display_label: info.label,
  };
};

export const buildTrustDashboardView = (
  state: TrustScoreStoreState,
  actor: TrustActor,
  targetUserId: string
): TrustScoreDashboardView => {
  const isAuthorizedReviewer = isAuthorizedEditorialReviewer(actor.role);
  const isOwner = actor.uid === targetUserId;

  if (!isAuthorizedReviewer && !isOwner) {
    throw new Error('FORBIDDEN: Sensitive Trust Score records are restricted to the reporter and authorized reviewers.');
  }

  const canSeeConfidential = isAuthorizedReviewer && (actor.uid !== targetUserId || isAdminReviewer(actor.role));
  const verifiedCount = state.verifiedActivityCounts[targetUserId] || 0;
  const record = state.records[targetUserId] || null;
  const score = record ? record.total_trust_score : null;
  const info = classifyTrustScore(score, verifiedCount);

  const history = Object.values(state.history)
    .filter((h) => h.user_id === targetUserId)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .map((h) => redactHistory(h, canSeeConfidential));

  const grievances = Object.values(state.grievances)
    .filter((g) => g.user_id === targetUserId)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .map((g) => redactGrievance(g, canSeeConfidential));

  const appeals = Object.values(state.appeals)
    .filter((a) => a.user_id === targetUserId)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .map((a) => redactAppeal(a, canSeeConfidential));

  const verifiedCorrections = Object.values(state.corrections)
    .filter((c) => c.user_id === targetUserId)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));

  const positiveIndicators: TrustIndicatorItem[] = history
    .filter((h) => !h.is_adverse && h.assessment_type !== TrustAssessmentType.APPEAL_RESTORATION)
    .slice(0, 10)
    .map((h) => {
      const topPillar = (Object.entries(h.pillar_deltas || {})[0]?.[0] ||
        'accuracy_score') as TrustScorePillarKey;
      return {
        id: h.id,
        pillar: topPillar,
        label: h.assessment_type === TrustAssessmentType.VERIFIED_CORRECTION
          ? 'Proactive Transparency'
          : 'Verified Positive Indicator',
        detail: h.reason,
        evidence_reference: h.evidence_reference,
        recorded_at: String(h.created_at),
      };
    });

  const improvementAreas: TrustIndicatorItem[] = [];
  if (record && !info.is_provisional) {
    for (const meta of TRUST_PILLAR_META) {
      const val = record[meta.key];
      if (val < 75) {
        improvementAreas.push({
          id: `imp_${meta.key}`,
          pillar: meta.key,
          label: `${meta.label} (${val}/100)`,
          detail: meta.description,
          evidence_reference: null,
          recorded_at: String(record.calculated_at),
        });
      }
    }
  }
  for (const h of history) {
    if (h.is_adverse && !h.is_restored && improvementAreas.length < 10) {
      const affectedPillar = (Object.entries(h.pillar_deltas || {})
        .sort((a, b) => (a[1] || 0) - (b[1] || 0))[0]?.[0] || 'accuracy_score') as TrustScorePillarKey;
      improvementAreas.push({
        id: `adv_${h.id}`,
        pillar: affectedPillar,
        label: 'Documented Improvement Note',
        detail: h.reason,
        evidence_reference: h.evidence_reference,
        recorded_at: String(h.created_at),
      });
    }
  }

  return {
    user_id: targetUserId,
    is_provisional: info.is_provisional,
    display_label: info.label,
    level: info.level,
    current_trust_score: info.is_provisional ? null : score,
    evaluated_at: record ? String(record.calculated_at) : null,
    verified_activity_count: verifiedCount,
    minimum_required_activity: MIN_VERIFIED_REPORTS_FOR_TRUST,
    weights: { ...TRUST_ENGINE_WEIGHTS },
    pillars: info.is_provisional || !record ? null : extractPillars(record),
    positive_indicators: positiveIndicators,
    improvement_areas: improvementAreas,
    verified_corrections: verifiedCorrections,
    grievances,
    appeals,
    score_history: history,
    review_history: history.filter((h) => h.reviewer_id !== null),
    confidential_fields_redacted: !canSeeConfidential,
  };
};
