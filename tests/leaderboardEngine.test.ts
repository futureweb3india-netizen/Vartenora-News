import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PerformanceActivityType,
  PointTransactionStatus,
  VerificationStatus,
} from '../src/types/performance';
import {
  PointsEngineStoreState,
  createEmptyPointsStoreState,
} from '../src/services/performance/pointsEngine';
import {
  TrustScoreStoreState,
  createEmptyTrustStoreState,
} from '../src/services/performance/trustScoreEngine';
import {
  LEADERBOARD_CATEGORIES,
  applyDocumentedPeriodCorrection,
  createEmptyLeaderboardStoreState,
  ensureMonthlyPeriod,
  finalizeMonthlyPeriod,
  queryLeaderboard,
  upsertParticipantProfile,
} from '../src/services/performance/leaderboardEngine';

const ADMIN = { uid: 'admin-1', role: 'admin' };

const addTx = (
  pointsState: PointsEngineStoreState,
  opts: {
    id: string;
    user_id: string;
    activity_type: PerformanceActivityType;
    points_awarded: number;
    created_at: string;
    status?: PointTransactionStatus;
    is_admin_adjustment?: boolean;
  }
) => {
  pointsState.transactions[opts.id] = {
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
    is_admin_adjustment: opts.is_admin_adjustment ?? false,
    net_revenue_amount: null,
  } as any;
};

const setTrust = (
  trustState: TrustScoreStoreState,
  userId: string,
  total: number,
  verifiedCount: number,
  qualityComponents = { accuracy: 30, source: 16, compliance: 16 }
) => {
  trustState.verifiedActivityCounts[userId] = verifiedCount;
  trustState.records[userId] = {
    id: `ts_${userId}`,
    user_id: userId,
    accuracy_score: qualityComponents.accuracy,
    source_quality_score: qualityComponents.source,
    editorial_compliance_score: qualityComponents.compliance,
    responsibility_score: 8,
    grievance_resolution_score: 8,
    correction_transparency_score: 4,
    total_trust_score: total,
    calculated_at: '2026-12-10T00:00:00.000Z',
    reviewed_by: 'editor-1',
  };
};

test('1. All 18 categories exist and empty database returns zero sample rows', () => {
  assert.equal(LEADERBOARD_CATEGORIES.length, 18);
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();

  const res = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_reporters',
    timeframe: 'monthly',
    now: new Date('2026-12-15T00:00:00.000Z'),
  });

  assert.deepEqual(res.entries, []);
  assert.deepEqual(res.previous_month_winners, []);
  assert.equal(res.total_eligible_candidates, 0);
  assert.equal(res.period_id, 'monthly_2026_12');
  assert.equal(res.period_status, 'open');
});

test('2. Strict role separation prevents unrelated roles from competing together', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();

  upsertParticipantProfile(lb, ADMIN, {
    user_id: 'rep-1',
    name: 'Asha Reporter',
    designation: 'Field Reporter',
    role_bucket: 'reporter',
    state: 'Madhya Pradesh',
    district: 'Bhopal',
  });
  upsertParticipantProfile(lb, ADMIN, {
    user_id: 'fran-1',
    name: 'Ravi Franchise',
    designation: 'District Franchise Owner',
    role_bucket: 'franchise_owner',
    state: 'Madhya Pradesh',
    district: 'Bhopal',
    franchise_level: 'District Bureau',
  });

  addTx(pts, {
    id: 'tx1',
    user_id: 'rep-1',
    activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED,
    points_awarded: 40,
    created_at: '2026-12-05T10:00:00.000Z',
  });
  addTx(pts, {
    id: 'tx2',
    user_id: 'fran-1',
    activity_type: PerformanceActivityType.ADVERTISING_REVENUE_VERIFIED,
    points_awarded: 200,
    created_at: '2026-12-05T10:00:00.000Z',
  });
  setTrust(ts, 'rep-1', 85, 5);
  setTrust(ts, 'fran-1', 90, 5);

  const repBoard = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_reporters',
    now: new Date('2026-12-15T00:00:00.000Z'),
  });
  assert.deepEqual(repBoard.entries.map((e) => e.user_id), ['rep-1']);

  const franBoard = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_franchise_owners',
    now: new Date('2026-12-15T00:00:00.000Z'),
  });
  assert.deepEqual(franBoard.entries.map((e) => e.user_id), ['fran-1']);
  assert.equal(franBoard.entries[0].franchise_level, 'District Bureau');
});

test('3. Exact ranking order & all 3 tie-breakers (Trust -> Quality -> Active Days)', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();

  for (const id of ['u-trust-high', 'u-quality-high', 'u-days-high', 'u-days-low']) {
    upsertParticipantProfile(lb, ADMIN, {
      user_id: id,
      name: `Reporter ${id}`,
      designation: 'Reporter',
      role_bucket: 'reporter',
      state: 'Maharashtra',
    });
  }

  // All 4 have exactly 40 points
  addTx(pts, { id: 't1', user_id: 'u-trust-high', activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED, points_awarded: 40, created_at: '2026-12-01T09:00:00.000Z' });
  addTx(pts, { id: 't2', user_id: 'u-quality-high', activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED, points_awarded: 40, created_at: '2026-12-01T09:00:00.000Z' });
  // u-days-high: 2 distinct active days (20 + 20)
  addTx(pts, { id: 't3', user_id: 'u-days-high', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-01T09:00:00.000Z' });
  addTx(pts, { id: 't4', user_id: 'u-days-high', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-02T09:00:00.000Z' });
  // u-days-low: 1 active day (20 + 20 same day)
  addTx(pts, { id: 't5', user_id: 'u-days-low', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-01T09:00:00.000Z' });
  addTx(pts, { id: 't6', user_id: 'u-days-low', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-01T14:00:00.000Z' });

  setTrust(ts, 'u-trust-high', 92, 5, { accuracy: 30, source: 15, compliance: 15 });
  setTrust(ts, 'u-quality-high', 80, 5, { accuracy: 34, source: 19, compliance: 19 });
  setTrust(ts, 'u-days-high', 80, 5, { accuracy: 25, source: 15, compliance: 15 });
  setTrust(ts, 'u-days-low', 80, 5, { accuracy: 25, source: 15, compliance: 15 });

  const res = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_reporters',
    now: new Date('2026-12-15T00:00:00.000Z'),
  });

  assert.deepEqual(
    res.entries.map((e) => e.user_id),
    ['u-trust-high', 'u-quality-high', 'u-days-high', 'u-days-low']
  );
  assert.deepEqual(res.entries.map((e) => e.rank), [1, 2, 3, 4]);
});

test('4. Trust Score safeguard blocks low-trust & provisional users from Overall Excellence', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();

  for (const id of ['u-good', 'u-low-trust', 'u-provisional']) {
    upsertParticipantProfile(lb, ADMIN, {
      user_id: id,
      name: id,
      designation: 'Reporter',
      role_bucket: 'reporter',
      state: 'Uttar Pradesh',
    });
    addTx(pts, {
      id: `tx_${id}`,
      user_id: id,
      activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED,
      points_awarded: 80,
      created_at: '2026-12-03T10:00:00.000Z',
    });
  }

  setTrust(ts, 'u-good', 82, 5);
  setTrust(ts, 'u-low-trust', 52, 5);
  // u-provisional has only 1 verified activity -> provisional
  setTrust(ts, 'u-provisional', 98, 1);

  const repBoard = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_reporters',
    now: new Date('2026-12-15T00:00:00.000Z'),
  });
  assert.deepEqual(repBoard.entries.map((e) => e.user_id), ['u-good', 'u-provisional']);
  assert.equal(repBoard.entries[1].trust_score, null);
  assert.equal(repBoard.entries[1].trust_is_provisional, true);

  const excellence = queryLeaderboard(lb, pts, ts, {
    category_id: 'overall_media_excellence',
    now: new Date('2026-12-15T00:00:00.000Z'),
  });
  assert.deepEqual(excellence.entries.map((e) => e.user_id), ['u-good']);
});

test('5. All 6 geographical filters & all 5 timeframes work accurately', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();

  upsertParticipantProfile(lb, ADMIN, {
    user_id: 'v-1',
    name: 'Gram Reporter',
    designation: 'Village Contributor',
    role_bucket: 'freelancer',
    state: 'Madhya Pradesh',
    division: 'Bhopal Division',
    district: 'Sehore',
    block: 'Ashta',
    village: 'Rampur',
  });
  upsertParticipantProfile(lb, ADMIN, {
    user_id: 'v-2',
    name: 'Other Village Reporter',
    designation: 'Village Contributor',
    role_bucket: 'freelancer',
    state: 'Madhya Pradesh',
    division: 'Bhopal Division',
    district: 'Sehore',
    block: 'Ashta',
    village: 'Kheri',
  });

  // 2025 tx (lifetime only)
  addTx(pts, { id: 'old-2025', user_id: 'v-1', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2025-05-10T10:00:00.000Z' });
  // Jan 2026 tx (annual + lifetime)
  addTx(pts, { id: 'jan-2026', user_id: 'v-1', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-01-10T10:00:00.000Z' });
  // Oct 2026 tx (Q4 + annual + lifetime)
  addTx(pts, { id: 'oct-2026', user_id: 'v-1', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-10-10T10:00:00.000Z' });
  // Dec 15 2026 tx (weekly + monthly + Q4 + annual + lifetime)
  addTx(pts, { id: 'dec-2026', user_id: 'v-1', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-15T10:00:00.000Z' });
  addTx(pts, { id: 'dec-v2', user_id: 'v-2', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-15T10:00:00.000Z' });

  setTrust(ts, 'v-1', 80, 4);
  setTrust(ts, 'v-2', 80, 4);

  const now = new Date('2026-12-16T12:00:00.000Z');
  assert.equal(queryLeaderboard(lb, pts, ts, { category_id: 'village_top_contributors', timeframe: 'weekly', geo: { geo_level: 'village', state: 'Madhya Pradesh', district: 'Sehore', block: 'Ashta', village: 'Rampur' }, now }).entries[0].period_points, 20);
  assert.equal(queryLeaderboard(lb, pts, ts, { category_id: 'village_top_contributors', timeframe: 'monthly', geo: { geo_level: 'block', state: 'Madhya Pradesh', district: 'Sehore', block: 'Ashta' }, now }).entries.length, 2);
  assert.equal(queryLeaderboard(lb, pts, ts, { category_id: 'village_top_contributors', timeframe: 'quarterly', geo: { geo_level: 'district', state: 'Madhya Pradesh', district: 'Sehore' }, now }).entries[0].period_points, 40);
  assert.equal(queryLeaderboard(lb, pts, ts, { category_id: 'village_top_contributors', timeframe: 'annual', geo: { geo_level: 'division', state: 'Madhya Pradesh', division: 'Bhopal Division' }, now }).entries[0].period_points, 60);
  assert.equal(queryLeaderboard(lb, pts, ts, { category_id: 'village_top_contributors', timeframe: 'lifetime', geo: { geo_level: 'state', state: 'Madhya Pradesh' }, now }).entries[0].period_points, 80);
  assert.equal(queryLeaderboard(lb, pts, ts, { category_id: 'national_top_freelancers', timeframe: 'lifetime', geo: { geo_level: 'national' }, now }).entries.length, 2);
});

test('6. Monthly finalization locks snapshot, tracks movement/winners, and supports documented correction', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();

  upsertParticipantProfile(lb, ADMIN, { user_id: 'r1', name: 'One', designation: 'Reporter', role_bucket: 'reporter', state: 'Delhi' });
  upsertParticipantProfile(lb, ADMIN, { user_id: 'r2', name: 'Two', designation: 'Reporter', role_bucket: 'reporter', state: 'Delhi' });
  setTrust(ts, 'r1', 85, 5);
  setTrust(ts, 'r2', 85, 5);

  // November 2026: r1 beats r2
  addTx(pts, { id: 'nov1', user_id: 'r1', activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED, points_awarded: 60, created_at: '2026-11-10T10:00:00.000Z' });
  addTx(pts, { id: 'nov2', user_id: 'r2', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-11-10T10:00:00.000Z' });

  // December 2026: r2 overtakes r1
  addTx(pts, { id: 'dec1', user_id: 'r1', activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED, points_awarded: 20, created_at: '2026-12-05T10:00:00.000Z' });
  addTx(pts, { id: 'dec2', user_id: 'r2', activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED, points_awarded: 80, created_at: '2026-12-05T10:00:00.000Z' });

  // Auto-open December period
  const decOpen = ensureMonthlyPeriod(lb, new Date('2026-12-10T00:00:00.000Z'));
  assert.equal(decOpen.status, 'open');

  // Finalize November
  const fin = finalizeMonthlyPeriod(lb, pts, ts, ADMIN, 'monthly_2026_11', new Date('2026-12-01T00:00:00.000Z'));
  assert.equal(fin.snapshots_created, 18);
  assert.equal(fin.period.status, 'finalized');

  // Re-finalization rejected
  assert.throws(
    () => finalizeMonthlyPeriod(lb, pts, ts, ADMIN, 'monthly_2026_11'),
    /PERIOD_ALREADY_FINALIZED/
  );

  // Late November tx does NOT alter finalized snapshot
  addTx(pts, { id: 'nov-late', user_id: 'r2', activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED, points_awarded: 100, created_at: '2026-11-20T10:00:00.000Z' });
  const novSnap = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_reporters',
    timeframe: 'monthly',
    period_id: 'monthly_2026_11',
  });
  assert.equal(novSnap.from_snapshot, true);
  assert.equal(novSnap.entries[0].user_id, 'r1');

  // December compares against finalized November winners
  const decRes = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_reporters',
    timeframe: 'monthly',
    period_id: 'monthly_2026_12',
    now: new Date('2026-12-15T00:00:00.000Z'),
  });
  assert.equal(decRes.previous_month_winners[0].user_id, 'r1');
  assert.equal(decRes.entries[0].user_id, 'r2');
  assert.equal(decRes.entries[0].rank_movement, 1); // moved #2 -> #1
  assert.equal(decRes.entries[0].points_gained, 60); // 80 - 20

  // Documented correction updates finalized snapshot version with reason & evidence
  assert.throws(
    () =>
      applyDocumentedPeriodCorrection(lb, pts, ts, ADMIN, {
        period_id: 'monthly_2026_11',
        category_id: 'national_top_reporters',
        reason: 'too short',
        evidence_reference: 'REF-1',
      }),
    /INVALID_REASON/
  );

  const corrected = applyDocumentedPeriodCorrection(lb, pts, ts, ADMIN, {
    period_id: 'monthly_2026_11',
    category_id: 'national_top_reporters',
    reason: 'Verified late ground report audit approval for November',
    evidence_reference: 'AUDIT-NOV-2026-09',
  });
  assert.equal(corrected.snapshot.version, 2);
  assert.equal(corrected.snapshot.entries[0].user_id, 'r2');
});

test('7. Privacy & authorization: zero PII emitted, non-admin cannot self-verify or edit others', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();

  // Non-admin self-profile cannot grant verified_badge
  const selfProfile = upsertParticipantProfile(
    lb,
    { uid: 'u-self', role: 'reporter' },
    {
      user_id: 'u-self',
      name: 'Self Reporter',
      designation: 'Field Reporter',
      role_bucket: 'reporter',
      state: 'Gujarat',
      verified_badge: true,
      photo_url: 'javascript:alert(1)',
    }
  );
  assert.equal(selfProfile.verified_badge, false);
  assert.equal(selfProfile.photo_url, null);

  // Non-admin cannot modify another user
  assert.throws(
    () =>
      upsertParticipantProfile(
        lb,
        { uid: 'u-other', role: 'reporter' },
        {
          user_id: 'u-self',
          name: 'Hijack',
          designation: 'Admin',
          role_bucket: 'state_partner',
          state: 'Gujarat',
        }
      ),
    /FORBIDDEN/
  );

  // Non-admin cannot finalize period
  assert.throws(
    () => finalizeMonthlyPeriod(lb, pts, ts, { uid: 'u-self', role: 'editor' }, 'monthly_2026_12'),
    /FORBIDDEN/
  );

  addTx(pts, {
    id: 'pub1',
    user_id: 'u-self',
    activity_type: PerformanceActivityType.NEWS_ARTICLE_APPROVED,
    points_awarded: 20,
    created_at: '2026-12-05T10:00:00.000Z',
  });
  const res = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_reporters',
    now: new Date('2026-12-15T00:00:00.000Z'),
  });
  const row = res.entries[0] as unknown as Record<string, unknown>;
  assert.equal('email' in row, false);
  assert.equal('phone' in row, false);
  assert.equal('address' in row, false);
  assert.equal('confidential_note' in row, false);
});

test('8. Five new categories (photographers, women opt-in, business providers, district/state teams) and pagination work', () => {
  const lb = createEmptyLeaderboardStoreState();
  const pts = createEmptyPointsStoreState();
  const ts = createEmptyTrustStoreState();

  const ids = LEADERBOARD_CATEGORIES.map((c) => c.id);
  for (const required of [
    'top_photographers',
    'top_women_contributors',
    'top_business_providers',
    'top_district_teams',
    'top_state_teams',
  ] as const) {
    assert.equal(ids.includes(required), true, `Missing category ${required}`);
  }

  // Register 4 reporters (2 opted in as women contributors) to test opt-in guard & pagination
  for (let i = 1; i <= 4; i++) {
    upsertParticipantProfile(lb, ADMIN, {
      user_id: `rep-pg-${i}`,
      name: `Contributor ${i}`,
      designation: 'Reporter',
      role_bucket: 'reporter',
      state: 'Madhya Pradesh',
      is_women_contributor: i <= 2,
    });
    addTx(pts, {
      id: `tx-pg-${i}`,
      user_id: `rep-pg-${i}`,
      activity_type: PerformanceActivityType.GROUND_REPORT_APPROVED,
      points_awarded: 100 - i * 10,
      created_at: '2026-12-10T10:00:00.000Z',
    });
    setTrust(ts, `rep-pg-${i}`, 85, 5);
  }

  const now = new Date('2026-12-15T00:00:00.000Z');
  const womenBoard = queryLeaderboard(lb, pts, ts, {
    category_id: 'top_women_contributors',
    now,
  });
  assert.deepEqual(womenBoard.entries.map((e) => e.user_id), ['rep-pg-1', 'rep-pg-2']);

  const page1 = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_reporters',
    page: 1,
    page_size: 2,
    now,
  });
  const page2 = queryLeaderboard(lb, pts, ts, {
    category_id: 'national_top_reporters',
    page: 2,
    page_size: 2,
    now,
  });
  assert.equal(page1.page, 1);
  assert.equal(page1.page_size, 2);
  assert.equal(page1.total_pages, 2);
  assert.deepEqual(page1.entries.map((e) => e.user_id), ['rep-pg-1', 'rep-pg-2']);
  assert.equal(page2.page, 2);
  assert.deepEqual(page2.entries.map((e) => e.user_id), ['rep-pg-3', 'rep-pg-4']);
});
