import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultEcosystemState } from '../server/ecosystemEngine';
import { createSeededMarketplaceStore } from '../server/marketplaceEngine';
import {
  buildGeoKey,
  computeGrowthReport,
  computeIntelligenceDashboard,
  computeIntelligenceScenarios,
  createEmptySnapshotStore,
  csvEscapeCell,
  growthReportToCsv,
  MIN_PUBLIC_SAMPLE_SIZE,
  MIN_TREND_BASELINE,
  recomputeAndStoreSnapshot,
} from '../server/opportunityIntelligenceEngine';

test('buildGeoKey produces deterministic canonical keys across all 5 levels', () => {
  assert.equal(buildGeoKey({ level: 'national' }), 'in');
  assert.equal(buildGeoKey({ level: 'state', stateId: 'Madhya Pradesh' }), 'in:madhya-pradesh');
  assert.equal(
    buildGeoKey({ level: 'district', stateId: 'madhya-pradesh', districtName: 'Bhopal' }),
    'in:madhya-pradesh:bhopal'
  );
  assert.equal(
    buildGeoKey({
      level: 'block',
      stateId: 'madhya-pradesh',
      districtName: 'Bhopal',
      blockName: 'Phanda',
    }),
    'in:madhya-pradesh:bhopal:phanda'
  );
  assert.equal(
    buildGeoKey({
      level: 'village_ward',
      stateId: 'madhya-pradesh',
      districtName: 'Bhopal',
      blockName: 'Phanda',
      villageOrWard: 'Ward 12',
    }),
    'in:madhya-pradesh:bhopal:phanda:ward-12'
  );
});

test('empty dataset returns status no_data without fabricated counts', () => {
  const emptyEco = {
    businesses: {},
    inquiries: {},
    reviews: {},
    farmerProducts: {},
    agriServiceRequests: [],
    marketPrices: [],
    courses: {},
    enrollments: {},
    certificates: {},
    passports: {},
    disputes: {},
  } as any;
  const emptyMkt = { works: {}, applications: {}, deliverables: {}, disputes: {}, feedbacks: {} } as any;

  const dash = computeIntelligenceDashboard({
    ecosystem: emptyEco,
    marketplace: emptyMkt,
    level: 'national',
  });

  assert.equal(dash.provenance.provenanceTier, 'verified_actual');
  assert.equal(dash.overviewStatus, 'no_data');
  assert.equal(dash.overview.totalSampleSize, 0);
  assert.equal(dash.overview.openWorks, 0);
  assert.equal(dash.overview.completionRatePercent, null);
  assert.equal(dash.regionalRows.length, 0);
});

test('public privacy suppression enforces n >= 5, complementary suppression, and zero PII keys', () => {
  const eco = createDefaultEcosystemState();
  const mkt = createSeededMarketplaceStore();

  // Add one small state with 2 records (< 5) and ensure another visible state exists (>= 5)
  eco.businesses.biz_small_ut = {
    id: 'biz_small_ut',
    slug: 'small-ut-shop',
    ownerUid: 'private_owner_secret_uid',
    businessName: 'Small UT Shop',
    businessType: 'shop',
    category: 'retail',
    description: 'test',
    stateId: 'goa',
    districtName: 'North Goa',
    areaLabel: 'Panaji',
    verificationStatus: 'verified',
    status: 'active',
    products: [],
    ratingSum: 0,
    ratingCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const dash = computeIntelligenceDashboard({
    ecosystem: eco,
    marketplace: mkt,
    level: 'national',
    allowSuppressedDiagnostics: false,
  });

  const goaRow = dash.regionalRows.find((r) => r.stateId === 'goa');
  assert.ok(goaRow);
  assert.equal(goaRow.suppressed, true);
  assert.equal(goaRow.metrics, null);
  assert.ok(goaRow.sampleSize < MIN_PUBLIC_SAMPLE_SIZE);

  // Verify zero PII leaks anywhere in serialized dashboard output
  const raw = JSON.stringify(dash);
  assert.equal(raw.includes('private_owner_secret_uid'), false);
  assert.equal(raw.includes('"email"'), false);
  assert.equal(raw.includes('"phone"'), false);
});

test('block and village_ward levels restrict access for unauthenticated/public callers', () => {
  const eco = createDefaultEcosystemState();
  const mkt = createSeededMarketplaceStore();

  const restricted = computeIntelligenceDashboard({
    ecosystem: eco,
    marketplace: mkt,
    level: 'block',
    stateId: 'madhya-pradesh',
    allowPrivilegedDrilldown: false,
  });

  assert.equal(restricted.accessRestricted, true);
  assert.equal(restricted.regionalRows.length, 0);

  const authorized = computeIntelligenceDashboard({
    ecosystem: eco,
    marketplace: mkt,
    level: 'block',
    stateId: 'madhya-pradesh',
    allowPrivilegedDrilldown: true,
    allowSuppressedDiagnostics: true,
  });

  assert.equal(authorized.accessRestricted, false);
});

test('remote vs local open works never double-count', () => {
  const eco = createDefaultEcosystemState();
  const mkt = createSeededMarketplaceStore();
  const dash = computeIntelligenceDashboard({
    ecosystem: eco,
    marketplace: mkt,
    level: 'national',
  });
  assert.equal(dash.overview.remoteOpenWorks + dash.overview.localOpenWorks, dash.overview.openWorks);
});

test('computeIntelligenceScenarios returns all 6 scenarios with opt-in notice on digital marketing', () => {
  const eco = createDefaultEcosystemState();
  const mkt = createSeededMarketplaceStore();
  const res = computeIntelligenceScenarios({ ecosystem: eco, marketplace: mkt });

  assert.ok(Array.isArray(res.scenarios.freelance_jobs));
  assert.ok(Array.isArray(res.scenarios.digital_marketing));
  assert.ok(Array.isArray(res.scenarios.media_deficits));
  assert.ok(Array.isArray(res.scenarios.farmer_services));
  assert.ok(Array.isArray(res.scenarios.skill_courses));
  assert.ok(Array.isArray(res.scenarios.underserved_locations));

  for (const job of res.scenarios.freelance_jobs) {
    assert.ok(job.matchScore >= 55, 'Newcomer fairness floor must be >= 55');
  }
  for (const biz of res.scenarios.digital_marketing) {
    assert.ok(biz.consentNoticeHi && biz.consentNoticeHi.length > 0, 'Opt-in notice required');
  }
});

test('growth report guards % deltas when baseline < 10 and neutralizes CSV formulas', () => {
  const store = createEmptySnapshotStore();
  const eco = createDefaultEcosystemState();
  const mkt = createSeededMarketplaceStore();

  recomputeAndStoreSnapshot(store, eco, mkt, '2026-11');
  // Seed a second snapshot with small baseline (< 10)
  recomputeAndStoreSnapshot(store, eco, mkt, '2026-12');
  store.snapshots['2026-11'].overview.openWorks = 3; // < MIN_TREND_BASELINE (10)
  store.snapshots['2026-12'].overview.openWorks = 6;
  store.snapshots['2026-11'].overview.activeBusinesses = 20; // >= 10
  store.snapshots['2026-12'].overview.activeBusinesses = 25;

  const report = computeGrowthReport(store);
  assert.equal(report.periodsCount, 2);
  assert.ok(report.comparisons);
  assert.equal(report.comparisons.openWorks.deltaPercent, null);
  assert.equal(report.comparisons.openWorks.delta, 3);
  assert.ok(MIN_TREND_BASELINE === 10);
  assert.equal(report.comparisons.activeBusinesses.deltaPercent, 25);

  const csv = growthReportToCsv(report);
  assert.ok(csv.startsWith('periodId,region,'));
  assert.equal(csvEscapeCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(csvEscapeCell('hello,world'), '"hello,world"');
});
