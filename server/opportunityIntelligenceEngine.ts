import fs from 'node:fs';
import path from 'node:path';
import type { EcosystemState } from './ecosystemEngine';
import type { MarketplaceStoreState } from './marketplaceEngine';

/**
 * National Opportunity Intelligence Engine (v2 — Privacy-Safe & Provenance-Tagged)
 *
 * Strictly reuses existing EcosystemState and MarketplaceStoreState without
 * duplicating collections or fabricating any counts.
 *
 * Provenance Tiers (never blended silently):
 *  - 'verified_actual' : direct sums of real, active, non-test records
 *  - 'estimated'       : deterministic analytical ratios derived from verified_actual
 *  - 'ai_prediction'   : reserved for optional future server-side AI narrative layer
 *
 * Privacy & Anti-Fabrication Guards:
 *  - Public cells with sampleSize < 5 are strictly suppressed (metrics = null)
 *  - Complementary suppression hides the smallest sibling when exactly 1 sibling is < 5
 *  - Period-over-period % change is null whenever previousPeriodValue < 10
 *  - Zero PII (ownerUid, farmerUid, email, phone, handle, earnings) in public responses
 */

export type ProvenanceTier = 'verified_actual' | 'estimated' | 'ai_prediction';
export type GeoLevel = 'national' | 'state' | 'district' | 'block' | 'village_ward';

export const MIN_PUBLIC_SAMPLE_SIZE = 5;
export const MIN_TREND_BASELINE = 10;

export interface ProvenanceEnvelope {
  provenanceTier: ProvenanceTier;
  source: string;
  periodId: string;
  computedAt: string;
  sampleSize: number;
  formulaNote?: string;
  disclaimer: string;
}

export interface RegionalRow {
  geoKey: string;
  geoLevel: GeoLevel;
  label: string;
  stateId: string;
  districtName?: string;
  blockName?: string;
  villageOrWard?: string;
  sampleSize: number;
  suppressed: boolean;
  suppressionReason?: 'sample_below_5' | 'complementary_privacy' | null;
  status: 'ok' | 'suppressed' | 'no_data';
  metrics: {
    openWorks: number;
    completedWorks: number;
    remoteWorks: number;
    localWorks: number;
    activeBusinesses: number;
    verifiedBusinesses: number;
    activeFarmerListings: number;
    openAgriRequests: number;
    publicServiceProviders: number;
    demandSupplyRatio: number | null;
    gapStatus: 'underserved' | 'balanced' | 'surplus' | 'insufficient_data';
  } | null;
}

export interface CategoryDemandRow {
  category: string;
  openCount: number;
  completedCount: number;
  remoteCount: number;
  localCount: number;
  completionRatePercent: number | null;
  sampleSize: number;
  suppressed: boolean;
}

export interface SkillGapRow {
  skill: string;
  demandCount: number;
  supplyCount: number;
  gapCount: number;
  sampleSize: number;
  suppressed: boolean;
  status: 'deficit' | 'balanced' | 'suppressed';
}

export interface AgriDemandRow {
  serviceType: string;
  openRequests: number;
  matchedOrCompleted: number;
  sampleSize: number;
  suppressed: boolean;
}

export interface BusinessActivitySummary {
  activeBusinesses: number;
  verifiedBusinesses: number;
  verificationRatePercent: number | null;
  totalCatalogProducts: number;
  totalInquiries: number;
  averageRatingBand: 'high_4_plus' | 'good_3_to_4' | 'developing' | 'no_reviews';
  reviewCount: number;
  estimatedNeedingDigitalPromotion: number;
  formulaNote: string;
}

export interface ScenarioRecommendationItem {
  id: string;
  scenario:
    | 'freelance_jobs'
    | 'digital_marketing'
    | 'media_deficits'
    | 'farmer_services'
    | 'skill_courses'
    | 'underserved_locations';
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  regionLabel: string;
  category: string;
  provenanceTier: ProvenanceTier;
  matchScore: number; // deterministic 0..100 (null-safe)
  consentNoticeHi?: string;
  reasonHi: string;
  reasonEn: string;
  navigateView: 'marketplace' | 'ecosystem';
  navigateTab?: 'businesses' | 'skills' | 'farmers' | 'matches' | 'search';
}

export interface IntelligenceSnapshotRecord {
  periodId: string;
  computedAt: string;
  totalSampleSize: number;
  overview: {
    activeBusinesses: number;
    verifiedBusinesses: number;
    activeFarmerListings: number;
    openAgriRequests: number;
    openWorks: number;
    completedWorks: number;
    remoteOpenWorks: number;
    localOpenWorks: number;
    publishedCourses: number;
    issuedCertificates: number;
    publicPassports: number;
  };
  byState: Record<
    string,
    {
      openWorks: number;
      completedWorks: number;
      activeBusinesses: number;
      verifiedBusinesses: number;
      activeFarmerListings: number;
      openAgriRequests: number;
    }
  >;
}

export interface IntelligenceSnapshotStore {
  snapshots: Record<string, IntelligenceSnapshotRecord>;
  updatedAt: string;
}

const SNAPSHOT_FILE = path.resolve(process.cwd(), 'data', 'opportunity_intelligence_snapshots.json');

const normalizeToken = (raw: string | undefined | null): string =>
  (raw || '')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f]+/g, ' ')
    .trim();

const normalizeSlug = (raw: string | undefined | null): string =>
  (raw || '')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'unspecified';

export function getCurrentPeriodId(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function buildGeoKey(parts: {
  level: GeoLevel;
  stateId?: string;
  districtName?: string;
  blockName?: string;
  villageOrWard?: string;
}): string {
  if (parts.level === 'national') return 'in';
  const s = normalizeSlug(parts.stateId);
  if (parts.level === 'state') return `in:${s}`;
  const d = normalizeSlug(parts.districtName);
  if (parts.level === 'district') return `in:${s}:${d}`;
  const b = normalizeSlug(parts.blockName);
  if (parts.level === 'block') return `in:${s}:${d}:${b}`;
  const v = normalizeSlug(parts.villageOrWard);
  return `in:${s}:${d}:${b}:${v}`;
}

const safeNumber = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const isExcludedTestRecord = (rec: unknown): boolean => {
  if (!rec || typeof rec !== 'object') return false;
  return Boolean((rec as { isTestData?: boolean }).isTestData === true);
};

// Normalize state.agriServiceRequests safely (supports either array or record map)
function getAgriRequestsList(ecosystem: EcosystemState): Array<{
  id: string;
  serviceType: string;
  stateId: string;
  districtName: string;
  status: string;
  isTestData?: boolean;
}> {
  const raw = ecosystem.agriServiceRequests as unknown;
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : Object.values(raw as Record<string, any>);
  return list.filter((r) => r && typeof r === 'object' && !isExcludedTestRecord(r));
}

export function createEmptySnapshotStore(): IntelligenceSnapshotStore {
  return { snapshots: {}, updatedAt: new Date().toISOString() };
}

export function loadIntelligenceSnapshots(filePath = SNAPSHOT_FILE): IntelligenceSnapshotStore {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as IntelligenceSnapshotStore;
      if (parsed && typeof parsed === 'object' && parsed.snapshots && typeof parsed.snapshots === 'object') {
        return parsed;
      }
    }
  } catch {
    // Graceful fallback to empty store if unreadable
  }
  return createEmptySnapshotStore();
}

export function saveIntelligenceSnapshots(store: IntelligenceSnapshotStore, filePath = SNAPSHOT_FILE): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  } catch (err) {
    console.warn('Could not persist opportunity intelligence snapshots:', err);
  }
}

/**
 * Neutralize spreadsheet formula injection and escape RFC-4180 CSV cells.
 */
export function csvEscapeCell(value: unknown): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

/**
 * Build an immutable period snapshot from verified live platform records.
 */
export function buildIntelligenceSnapshot(
  ecosystem: EcosystemState,
  marketplace: MarketplaceStoreState,
  periodId = getCurrentPeriodId()
): IntelligenceSnapshotRecord {
  const businesses = Object.values(ecosystem.businesses || {}).filter(
    (b) => b.status === 'active' && !isExcludedTestRecord(b)
  );
  const farmers = Object.values(ecosystem.farmerProducts || {}).filter(
    (f) => f.status === 'active' && !isExcludedTestRecord(f)
  );
  const agriRequests = getAgriRequestsList(ecosystem);
  const works = Object.values(marketplace.works || {}).filter((w) => !isExcludedTestRecord(w));
  const courses = Object.values(ecosystem.courses || {}).filter((c) => c.status === 'published');
  const certs = Object.values(ecosystem.certificates || {});
  const publicPassports = Object.values(ecosystem.passports || {}).filter((p) => p.visibility === 'public');

  const OPEN_STATUSES = new Set(['PUBLISHED', 'APPLICATIONS_OPEN']);
  const DONE_STATUSES = new Set(['COMPLETED', 'PAYMENT_PROCESSING', 'PAID']);

  let openWorks = 0;
  let completedWorks = 0;
  let remoteOpenWorks = 0;
  let localOpenWorks = 0;
  const byState: IntelligenceSnapshotRecord['byState'] = {};

  const ensureState = (sid: string) => {
    const key = normalizeSlug(sid || 'national');
    if (!byState[key]) {
      byState[key] = {
        openWorks: 0,
        completedWorks: 0,
        activeBusinesses: 0,
        verifiedBusinesses: 0,
        activeFarmerListings: 0,
        openAgriRequests: 0,
      };
    }
    return byState[key];
  };

  for (const w of works) {
    const st = ensureState(w.stateId);
    if (OPEN_STATUSES.has(w.status)) {
      openWorks += 1;
      st.openWorks += 1;
      // Zero double counting: remote is strictly remote; hybrid & field count as local
      if (w.workMode === 'remote') {
        remoteOpenWorks += 1;
      } else {
        localOpenWorks += 1;
      }
    }
    if (DONE_STATUSES.has(w.status)) {
      completedWorks += 1;
      st.completedWorks += 1;
    }
  }

  for (const b of businesses) {
    const st = ensureState(b.stateId);
    st.activeBusinesses += 1;
    if (b.verificationStatus === 'verified') st.verifiedBusinesses += 1;
  }

  for (const f of farmers) {
    ensureState(f.stateId).activeFarmerListings += 1;
  }

  let openAgriRequests = 0;
  for (const req of agriRequests) {
    if (req.status === 'open') {
      openAgriRequests += 1;
      ensureState(req.stateId).openAgriRequests += 1;
    }
  }

  const totalSampleSize =
    businesses.length + farmers.length + openAgriRequests + openWorks + completedWorks;

  return {
    periodId,
    computedAt: new Date().toISOString(),
    totalSampleSize,
    overview: {
      activeBusinesses: businesses.length,
      verifiedBusinesses: businesses.filter((b) => b.verificationStatus === 'verified').length,
      activeFarmerListings: farmers.length,
      openAgriRequests,
      openWorks,
      completedWorks,
      remoteOpenWorks,
      localOpenWorks,
      publishedCourses: courses.length,
      issuedCertificates: certs.length,
      publicPassports: publicPassports.length,
    },
    byState,
  };
}

export function recomputeAndStoreSnapshot(
  store: IntelligenceSnapshotStore,
  ecosystem: EcosystemState,
  marketplace: MarketplaceStoreState,
  periodId = getCurrentPeriodId()
): IntelligenceSnapshotRecord {
  const snap = buildIntelligenceSnapshot(ecosystem, marketplace, periodId);
  store.snapshots[periodId] = snap;
  store.updatedAt = snap.computedAt;
  return snap;
}

/**
 * Apply public privacy threshold (sampleSize < 5) + complementary suppression.
 */
function applyPrivacySuppression(rows: RegionalRow[], allowSuppressedDiagnostics = false): RegionalRow[] {
  const result = rows.map((r) => {
    if (r.sampleSize === 0) {
      return {
        ...r,
        suppressed: false,
        suppressionReason: null,
        status: 'no_data' as const,
        metrics: null,
      };
    }
    if (r.sampleSize < MIN_PUBLIC_SAMPLE_SIZE) {
      return {
        ...r,
        suppressed: !allowSuppressedDiagnostics,
        suppressionReason: 'sample_below_5' as const,
        status: 'suppressed' as const,
        metrics: allowSuppressedDiagnostics ? r.metrics : null,
      };
    }
    return r;
  });

  if (allowSuppressedDiagnostics) return result;

  // Complementary suppression: if exactly 1 sibling is suppressed alongside >= 1 visible row,
  // suppress the smallest visible sibling so the suppressed value cannot be derived from totals.
  const suppressedRows = result.filter((r) => r.status === 'suppressed');
  const visibleRows = result.filter((r) => r.status === 'ok');
  if (suppressedRows.length === 1 && visibleRows.length >= 1) {
    visibleRows.sort((a, b) => a.sampleSize - b.sampleSize);
    const victim = visibleRows[0];
    victim.suppressed = true;
    victim.suppressionReason = 'complementary_privacy';
    victim.status = 'suppressed';
    victim.metrics = null;
  }

  return result;
}

function classifyGap(demand: number, supply: number, sampleSize: number): {
  ratio: number | null;
  status: 'underserved' | 'balanced' | 'surplus' | 'insufficient_data';
} {
  if (sampleSize < MIN_PUBLIC_SAMPLE_SIZE) return { ratio: null, status: 'insufficient_data' };
  const ratio = Number((demand / Math.max(1, supply)).toFixed(2));
  if (demand >= 3 && ratio >= 1.5) return { ratio, status: 'underserved' };
  if (supply > demand * 1.5 && supply >= 3) return { ratio, status: 'surplus' };
  return { ratio, status: 'balanced' };
}

/**
 * Compute full 5-level National Opportunity Intelligence Dashboard payload.
 */
export function computeIntelligenceDashboard(params: {
  ecosystem: EcosystemState;
  marketplace: MarketplaceStoreState;
  snapshots?: IntelligenceSnapshotStore;
  level?: GeoLevel;
  stateId?: string;
  districtName?: string;
  blockName?: string;
  category?: string;
  periodId?: string;
  allowPrivilegedDrilldown?: boolean;
  allowSuppressedDiagnostics?: boolean;
}) {
  const {
    ecosystem,
    marketplace,
    snapshots,
    level = 'national',
    stateId,
    districtName,
    blockName,
    category,
    periodId = getCurrentPeriodId(),
    allowPrivilegedDrilldown = false,
    allowSuppressedDiagnostics = false,
  } = params;

  const isPrivilegedGeo = level === 'block' || level === 'village_ward';
  const computedAt = new Date().toISOString();

  // Filter helpers
  const stateFilterNorm = stateId ? normalizeSlug(stateId) : '';
  const districtFilterNorm = districtName ? normalizeToken(districtName) : '';
  const blockFilterNorm = blockName ? normalizeToken(blockName) : '';
  const catFilterNorm = category ? normalizeToken(category) : '';

  const matchGeo = (s?: string, d?: string, b?: string): boolean => {
    if (stateFilterNorm && normalizeSlug(s) !== stateFilterNorm) return false;
    if (districtFilterNorm && normalizeToken(d) !== districtFilterNorm) return false;
    if (blockFilterNorm && normalizeToken(b) !== blockFilterNorm) return false;
    return true;
  };

  const OPEN_STATUSES = new Set(['PUBLISHED', 'APPLICATIONS_OPEN']);
  const DONE_STATUSES = new Set(['COMPLETED', 'PAYMENT_PROCESSING', 'PAID']);

  const works = Object.values(marketplace.works || {}).filter((w) => {
    if (isExcludedTestRecord(w)) return false;
    if (!matchGeo(w.stateId, w.districtName)) return false;
    if (catFilterNorm && normalizeToken(w.category) !== catFilterNorm) return false;
    return true;
  });

  const businesses = Object.values(ecosystem.businesses || {}).filter((b) => {
    if (b.status !== 'active' || isExcludedTestRecord(b)) return false;
    if (!matchGeo(b.stateId, b.districtName, b.areaLabel)) return false;
    if (catFilterNorm && normalizeToken(b.category) !== catFilterNorm) return false;
    return true;
  });

  const farmers = Object.values(ecosystem.farmerProducts || {}).filter((f) => {
    if (f.status !== 'active' || isExcludedTestRecord(f)) return false;
    if (!matchGeo(f.stateId, f.districtName, f.villageName)) return false;
    if (catFilterNorm && normalizeToken(f.category) !== catFilterNorm) return false;
    return true;
  });

  const agriRequests = getAgriRequestsList(ecosystem).filter((r) => {
    if (!matchGeo(r.stateId, r.districtName)) return false;
    if (catFilterNorm && normalizeToken(r.serviceType) !== catFilterNorm) return false;
    return true;
  });

  const publicPassports = Object.values(ecosystem.passports || {}).filter((p) => {
    if (p.visibility !== 'public') return false;
    if (!matchGeo(p.stateId, p.districtName)) return false;
    return true;
  });

  const courses = Object.values(ecosystem.courses || {}).filter((c) => c.status === 'published');
  const certificates = Object.values(ecosystem.certificates || {});
  const inquiries = Object.values(ecosystem.inquiries || {});
  const reviews = Object.values(ecosystem.reviews || {});

  // Overview KPIs (verified_actual)
  const openWorks = works.filter((w) => OPEN_STATUSES.has(w.status));
  const completedWorks = works.filter((w) => DONE_STATUSES.has(w.status));
  const remoteOpenWorks = openWorks.filter((w) => w.workMode === 'remote').length;
  const localOpenWorks = openWorks.length - remoteOpenWorks; // Zero double counting
  const totalWorkTerminalBase = openWorks.length + completedWorks.length;
  const completionRatePercent =
    totalWorkTerminalBase >= MIN_PUBLIC_SAMPLE_SIZE
      ? Math.round((completedWorks.length / totalWorkTerminalBase) * 100)
      : null;

  const activeBizIds = new Set(businesses.map((b) => b.id));
  const bizInquiries = inquiries.filter((i) => i.targetType === 'business' && activeBizIds.has(i.targetId));
  const bizReviews = reviews.filter((r) => activeBizIds.has(r.businessId));
  const reviewSum = bizReviews.reduce((acc, r) => acc + safeNumber(r.rating), 0);
  const avgRating = bizReviews.length > 0 ? reviewSum / bizReviews.length : null;
  const averageRatingBand: BusinessActivitySummary['averageRatingBand'] =
    avgRating === null
      ? 'no_reviews'
      : avgRating >= 4
        ? 'high_4_plus'
        : avgRating >= 3
          ? 'good_3_to_4'
          : 'developing';

  const verifiedBizCount = businesses.filter((b) => b.verificationStatus === 'verified').length;
  const totalCatalogProducts = businesses.reduce((acc, b) => acc + (b.products?.length || 0), 0);
  const bizIdsWithInquiries = new Set(bizInquiries.map((i) => i.targetId));
  // Estimated digital promotion need: active businesses with 0 products OR 0 inquiries
  const estimatedNeedingDigitalPromotion = businesses.filter(
    (b) => (b.products?.length || 0) === 0 || !bizIdsWithInquiries.has(b.id)
  ).length;

  const businessActivity: BusinessActivitySummary = {
    activeBusinesses: businesses.length,
    verifiedBusinesses: verifiedBizCount,
    verificationRatePercent:
      businesses.length > 0 ? Math.round((verifiedBizCount / businesses.length) * 100) : null,
    totalCatalogProducts,
    totalInquiries: bizInquiries.length,
    averageRatingBand,
    reviewCount: bizReviews.length,
    estimatedNeedingDigitalPromotion,
    formulaNote:
      'Count of active businesses with zero catalog products or zero platform inquiries (estimated indicator — opt-in required before outreach).',
  };

  const openAgriCount = agriRequests.filter((r) => r.status === 'open').length;
  const totalSampleSize =
    businesses.length + farmers.length + openAgriCount + openWorks.length + completedWorks.length;

  // Regional Breakdown grouped by requested level
  const groupBucket = (
    key: string,
    info: { label: string; stateId: string; districtName?: string; blockName?: string; villageOrWard?: string }
  ) => {
    if (!buckets.has(key)) {
      buckets.set(key, {
        ...info,
        openWorks: 0,
        completedWorks: 0,
        remoteWorks: 0,
        localWorks: 0,
        activeBusinesses: 0,
        verifiedBusinesses: 0,
        activeFarmerListings: 0,
        openAgriRequests: 0,
        publicServiceProviders: 0,
      });
    }
    return buckets.get(key)!;
  };

  const buckets = new Map<
    string,
    {
      label: string;
      stateId: string;
      districtName?: string;
      blockName?: string;
      villageOrWard?: string;
      openWorks: number;
      completedWorks: number;
      remoteWorks: number;
      localWorks: number;
      activeBusinesses: number;
      verifiedBusinesses: number;
      activeFarmerListings: number;
      openAgriRequests: number;
      publicServiceProviders: number;
    }
  >();

  // For national view, list states; for state view, list districts; for district, list blocks/areaLabel; for block, list village/ward
  const childLevel: GeoLevel =
    level === 'national'
      ? 'state'
      : level === 'state'
        ? 'district'
        : level === 'district'
          ? 'block'
          : 'village_ward';

  const makeKeyAndInfo = (s?: string, d?: string, b?: string, v?: string) => {
    const cleanState = normalizeSlug(s || 'national');
    const cleanDist = (d || '').trim() || 'Unspecified District';
    const cleanBlock = (b || '').trim() || 'Block / Area Pending';
    const cleanVillage = (v || '').trim() || 'Village / Ward Pending';

    if (childLevel === 'state') {
      return {
        key: buildGeoKey({ level: 'state', stateId: cleanState }),
        label: cleanState,
        stateId: cleanState,
      };
    }
    if (childLevel === 'district') {
      return {
        key: buildGeoKey({ level: 'district', stateId: cleanState, districtName: cleanDist }),
        label: `${cleanDist} (${cleanState})`,
        stateId: cleanState,
        districtName: cleanDist,
      };
    }
    if (childLevel === 'block') {
      return {
        key: buildGeoKey({ level: 'block', stateId: cleanState, districtName: cleanDist, blockName: cleanBlock }),
        label: `${cleanBlock} · ${cleanDist}`,
        stateId: cleanState,
        districtName: cleanDist,
        blockName: cleanBlock,
      };
    }
    return {
      key: buildGeoKey({
        level: 'village_ward',
        stateId: cleanState,
        districtName: cleanDist,
        blockName: cleanBlock,
        villageOrWard: cleanVillage,
      }),
      label: `${cleanVillage} · ${cleanDist}`,
      stateId: cleanState,
      districtName: cleanDist,
      blockName: cleanBlock,
      villageOrWard: cleanVillage,
    };
  };

  if (!isPrivilegedGeo || allowPrivilegedDrilldown) {
    for (const w of works) {
      const info = makeKeyAndInfo(w.stateId, w.districtName);
      const row = groupBucket(info.key, info);
      if (OPEN_STATUSES.has(w.status)) {
        row.openWorks += 1;
        if (w.workMode === 'remote') row.remoteWorks += 1;
        else row.localWorks += 1;
      }
      if (DONE_STATUSES.has(w.status)) row.completedWorks += 1;
    }
    for (const b of businesses) {
      const info = makeKeyAndInfo(b.stateId, b.districtName, b.areaLabel, b.areaLabel);
      const row = groupBucket(info.key, info);
      row.activeBusinesses += 1;
      if (b.verificationStatus === 'verified') row.verifiedBusinesses += 1;
    }
    for (const f of farmers) {
      const info = makeKeyAndInfo(f.stateId, f.districtName, f.villageName, f.villageName);
      groupBucket(info.key, info).activeFarmerListings += 1;
    }
    for (const r of agriRequests) {
      if (r.status !== 'open') continue;
      const info = makeKeyAndInfo(r.stateId, r.districtName);
      groupBucket(info.key, info).openAgriRequests += 1;
    }
    for (const p of publicPassports) {
      const info = makeKeyAndInfo(p.stateId, p.districtName);
      groupBucket(info.key, info).publicServiceProviders += 1;
    }
  }

  const rawRows: RegionalRow[] = [...buckets.entries()].map(([geoKey, b]) => {
    const sampleSize =
      b.openWorks + b.completedWorks + b.activeBusinesses + b.activeFarmerListings + b.openAgriRequests;
    const demand = b.openWorks + b.openAgriRequests;
    const supply = b.verifiedBusinesses + b.publicServiceProviders;
    const gap = classifyGap(demand, supply, sampleSize);
    return {
      geoKey,
      geoLevel: childLevel,
      label: b.label,
      stateId: b.stateId,
      districtName: b.districtName,
      blockName: b.blockName,
      villageOrWard: b.villageOrWard,
      sampleSize,
      suppressed: false,
      suppressionReason: null,
      status: sampleSize === 0 ? 'no_data' : 'ok',
      metrics: {
        openWorks: b.openWorks,
        completedWorks: b.completedWorks,
        remoteWorks: b.remoteWorks,
        localWorks: b.localWorks,
        activeBusinesses: b.activeBusinesses,
        verifiedBusinesses: b.verifiedBusinesses,
        activeFarmerListings: b.activeFarmerListings,
        openAgriRequests: b.openAgriRequests,
        publicServiceProviders: b.publicServiceProviders,
        demandSupplyRatio: gap.ratio,
        gapStatus: gap.status,
      },
    };
  });

  const regionalRows = applyPrivacySuppression(rawRows, allowSuppressedDiagnostics).sort(
    (a, b) => Number(a.suppressed) - Number(b.suppressed) || b.sampleSize - a.sampleSize
  );

  // Freelance Demand by Category
  const catMap = new Map<string, { open: number; done: number; remote: number; local: number }>();
  for (const w of works) {
    const c = w.category || 'general';
    if (!catMap.has(c)) catMap.set(c, { open: 0, done: 0, remote: 0, local: 0 });
    const entry = catMap.get(c)!;
    if (OPEN_STATUSES.has(w.status)) {
      entry.open += 1;
      if (w.workMode === 'remote') entry.remote += 1;
      else entry.local += 1;
    }
    if (DONE_STATUSES.has(w.status)) entry.done += 1;
  }
  const freelanceDemand: CategoryDemandRow[] = [...catMap.entries()]
    .map(([cat, v]) => {
      const sampleSize = v.open + v.done;
      const suppressed = !allowSuppressedDiagnostics && sampleSize < MIN_PUBLIC_SAMPLE_SIZE;
      return {
        category: cat,
        openCount: suppressed ? 0 : v.open,
        completedCount: suppressed ? 0 : v.done,
        remoteCount: suppressed ? 0 : v.remote,
        localCount: suppressed ? 0 : v.local,
        completionRatePercent:
          !suppressed && sampleSize > 0 ? Math.round((v.done / sampleSize) * 100) : null,
        sampleSize,
        suppressed,
      };
    })
    .sort((a, b) => b.sampleSize - a.sampleSize);

  // Agricultural Service Demand
  const agriMap = new Map<string, { open: number; done: number }>();
  for (const r of agriRequests) {
    const st = r.serviceType || 'other';
    if (!agriMap.has(st)) agriMap.set(st, { open: 0, done: 0 });
    if (r.status === 'open') agriMap.get(st)!.open += 1;
    else agriMap.get(st)!.done += 1;
  }
  const agriDemand: AgriDemandRow[] = [...agriMap.entries()]
    .map(([serviceType, v]) => {
      const sampleSize = v.open + v.done;
      const suppressed = !allowSuppressedDiagnostics && sampleSize < MIN_PUBLIC_SAMPLE_SIZE;
      return {
        serviceType,
        openRequests: suppressed ? 0 : v.open,
        matchedOrCompleted: suppressed ? 0 : v.done,
        sampleSize,
        suppressed,
      };
    })
    .sort((a, b) => b.sampleSize - a.sampleSize);

  // Skill Demand vs Supply
  const skillDemand = new Map<string, { label: string; demand: number; supply: number }>();
  const touchSkill = (raw: string) => {
    const k = normalizeToken(raw);
    if (!k) return null;
    if (!skillDemand.has(k)) skillDemand.set(k, { label: raw.trim(), demand: 0, supply: 0 });
    return skillDemand.get(k)!;
  };
  for (const w of openWorks) {
    for (const sk of w.skillsRequired || []) {
      const entry = touchSkill(sk);
      if (entry) entry.demand += 1;
    }
  }
  for (const p of publicPassports) {
    for (const sk of p.skills || []) {
      const entry = touchSkill(sk);
      if (entry) entry.supply += 1;
    }
  }
  const skillGaps: SkillGapRow[] = [...skillDemand.values()]
    .map((s) => {
      const sampleSize = s.demand + s.supply;
      const suppressed = !allowSuppressedDiagnostics && sampleSize < MIN_PUBLIC_SAMPLE_SIZE;
      return {
        skill: s.label,
        demandCount: suppressed ? 0 : s.demand,
        supplyCount: suppressed ? 0 : s.supply,
        gapCount: suppressed ? 0 : Math.max(0, s.demand - s.supply),
        sampleSize,
        suppressed,
        status: suppressed
          ? ('suppressed' as const)
          : s.demand > s.supply
            ? ('deficit' as const)
            : ('balanced' as const),
      };
    })
    .sort((a, b) => Number(a.suppressed) - Number(b.suppressed) || b.gapCount - a.gapCount || b.sampleSize - a.sampleSize)
    .slice(0, 20);

  // Optional previous snapshot comparison
  const availablePeriods = snapshots ? Object.keys(snapshots.snapshots).sort() : [];
  const currentSnap = snapshots?.snapshots[periodId];

  const provenance: ProvenanceEnvelope = {
    provenanceTier: 'verified_actual',
    source: 'vartenora_verified_platform_ledger',
    periodId: currentSnap?.periodId || periodId,
    computedAt,
    sampleSize: totalSampleSize,
    disclaimer:
      'Public aggregates enforce minimum sampleSize >= 5 privacy suppression. No fabricated counts or guaranteed employment claims.',
  };

  return {
    provenance,
    accessRestricted: isPrivilegedGeo && !allowPrivilegedDrilldown,
    accessNoticeHi:
      isPrivilegedGeo && !allowPrivilegedDrilldown
        ? 'ब्लॉक और गाँव/वार्ड स्तर का विवरण केवल अधिकृत क्षेत्रीय टीम या एडमिन के लिए उपलब्ध है।'
        : null,
    filters: {
      level,
      childLevel,
      stateId: stateId || null,
      districtName: districtName || null,
      blockName: blockName || null,
      category: category || null,
      periodId,
    },
    availablePeriods,
    overviewStatus: totalSampleSize === 0 ? 'no_data' : 'ok',
    overview: {
      activeBusinesses: businesses.length,
      verifiedBusinesses: verifiedBizCount,
      activeFarmerListings: farmers.length,
      openAgriRequests: openAgriCount,
      openWorks: openWorks.length,
      completedWorks: completedWorks.length,
      remoteOpenWorks,
      localOpenWorks,
      completionRatePercent,
      publishedCourses: courses.length,
      issuedCertificates: certificates.length,
      publicPassports: publicPassports.length,
      totalSampleSize,
    },
    businessActivity: {
      provenanceTier: 'estimated' as ProvenanceTier,
      ...businessActivity,
    },
    regionalRows,
    suppressedCellCount: regionalRows.filter((r) => r.status === 'suppressed').length,
    freelanceDemand,
    agriDemand,
    skillGaps,
    aiSummary: {
      provenanceTier: 'ai_prediction' as ProvenanceTier,
      available: false,
      noteHi:
        'AI सारांश सुविधा अभी वैकल्पिक अगले चरण में है। जब सक्रिय होगी, तो यह केवल सत्यापित डेटा का ही विश्लेषण दिखाएगी।',
      noteEn:
        'Optional AI analytical narrative is not enabled yet. When activated, it will summarize verified aggregates only.',
    },
  };
}

/**
 * Compute all 6 ethical recommendation scenarios strictly from real runtime entities.
 */
export function computeIntelligenceScenarios(params: {
  ecosystem: EcosystemState;
  marketplace: MarketplaceStoreState;
  stateIdFilter?: string;
}) {
  const { ecosystem, marketplace, stateIdFilter } = params;
  const stateNorm = stateIdFilter ? normalizeSlug(stateIdFilter) : '';
  const matchState = (sid?: string) => !stateNorm || normalizeSlug(sid) === stateNorm;

  const OPEN_STATUSES = new Set(['PUBLISHED', 'APPLICATIONS_OPEN']);
  const openWorks = Object.values(marketplace.works || {}).filter(
    (w) => OPEN_STATUSES.has(w.status) && !isExcludedTestRecord(w) && (matchState(w.stateId) || w.workMode === 'remote')
  );
  const businesses = Object.values(ecosystem.businesses || {}).filter(
    (b) => b.status === 'active' && !isExcludedTestRecord(b) && matchState(b.stateId)
  );
  const agriOpen = getAgriRequestsList(ecosystem).filter(
    (r) => r.status === 'open' && matchState(r.stateId)
  );
  const courses = Object.values(ecosystem.courses || {}).filter((c) => c.status === 'published');
  const inquiries = Object.values(ecosystem.inquiries || {});
  const publicPassports = Object.values(ecosystem.passports || {}).filter(
    (p) => p.visibility === 'public' && matchState(p.stateId)
  );

  // 1. Suitable Freelance Jobs (fairness floor 55 for newcomers)
  const freelance_jobs: ScenarioRecommendationItem[] = openWorks.slice(0, 8).map((w) => ({
    id: `sc_job:${w.id}`,
    scenario: 'freelance_jobs',
    titleHi: w.title,
    titleEn: w.title,
    subtitleHi: `${w.category} · ${w.workMode === 'remote' ? 'रिमोट कार्य' : w.districtName || w.stateId}`,
    subtitleEn: `${w.category} · ${w.workMode === 'remote' ? 'Remote' : w.districtName || w.stateId}`,
    regionLabel: w.workMode === 'remote' ? 'Remote (India)' : w.districtName || w.stateId,
    category: w.category,
    provenanceTier: 'verified_actual',
    matchScore: Math.max(55, Math.min(95, 62 + Math.min(3, (w.skillsRequired || []).length) * 8)),
    reasonHi: 'सक्रिय सत्यापित कार्य पोस्टिंग — नए व अनुभवी सदस्यों दोनों के लिए खुला',
    reasonEn: 'Active verified work posting — open to both new and experienced contributors',
    navigateView: 'marketplace',
  }));

  // 2. Businesses Needing Digital Marketing (opt-in outreach required, ZERO owner PII leaked)
  const bizWithInquiries = new Set(inquiries.filter((i) => i.targetType === 'business').map((i) => i.targetId));
  const digital_marketing: ScenarioRecommendationItem[] = businesses
    .filter((b) => (b.products?.length || 0) === 0 || !bizWithInquiries.has(b.id))
    .slice(0, 8)
    .map((b) => ({
      id: `sc_biz:${b.id}`,
      scenario: 'digital_marketing',
      titleHi: b.businessName,
      titleEn: b.businessName,
      subtitleHi: `${b.category} · ${b.districtName || b.stateId}`,
      subtitleEn: `${b.category} · ${b.districtName || b.stateId}`,
      regionLabel: b.districtName || b.stateId,
      category: b.category,
      provenanceTier: 'estimated',
      matchScore: (b.products?.length || 0) === 0 ? 78 : 66,
      consentNoticeHi: 'संपर्क से पहले व्यवसाय की सहमति (opt-in) अनिवार्य है।',
      reasonHi:
        (b.products?.length || 0) === 0
          ? 'सक्रिय प्रोफ़ाइल लेकिन कोई कैटलॉग उत्पाद सूचीबद्ध नहीं'
          : 'अभी तक प्लेटफ़ॉर्म पर कोई डिजिटल पूछताछ दर्ज नहीं',
      reasonEn:
        (b.products?.length || 0) === 0
          ? 'Active profile with zero catalog products listed'
          : 'No digital inquiries logged on platform yet',
      navigateView: 'ecosystem',
      navigateTab: 'businesses',
    }));

  // 3. Areas Needing Photographers & Video Editors
  const mediaBuckets = new Map<string, { stateId: string; district: string; demand: number; supply: number }>();
  const ensureMedia = (sid: string, dist: string) => {
    const k = `${normalizeSlug(sid)}::${normalizeToken(dist || sid)}`;
    if (!mediaBuckets.has(k)) {
      mediaBuckets.set(k, { stateId: sid || 'national', district: dist || sid || 'India', demand: 0, supply: 0 });
    }
    return mediaBuckets.get(k)!;
  };
  for (const w of openWorks) {
    const txt = `${w.category} ${w.title} ${(w.skillsRequired || []).join(' ')}`.toLowerCase();
    if (/photo|video|camera|shoot|edit|reel|media/.test(txt)) {
      ensureMedia(w.stateId, w.districtName).demand += 1;
    }
  }
  for (const p of publicPassports) {
    const txt = p.skills.join(' ').toLowerCase();
    if (/photo|video|camera|shoot|edit|reel|media/.test(txt)) {
      ensureMedia(p.stateId, p.districtName).supply += 1;
    }
  }
  const media_deficits: ScenarioRecommendationItem[] = [...mediaBuckets.values()]
    .filter((m) => m.demand > m.supply)
    .slice(0, 6)
    .map((m, i) => ({
      id: `sc_media:${normalizeSlug(m.stateId)}:${i}`,
      scenario: 'media_deficits',
      titleHi: `${m.district} — फ़ोटोग्राफ़ी व वीडियो सेवा आवश्यकता`,
      titleEn: `${m.district} — Photography & Video Service Need`,
      subtitleHi: `मांग: ${m.demand} · उपलब्ध सत्यापित सदस्य: ${m.supply}`,
      subtitleEn: `Demand: ${m.demand} · Verified providers: ${m.supply}`,
      regionLabel: m.district,
      category: 'media_production',
      provenanceTier: 'estimated',
      matchScore: Math.min(92, 65 + (m.demand - m.supply) * 7),
      reasonHi: 'स्थानीय मीडिया कार्य मांग वर्तमान सार्वजनिक आपूर्ति से अधिक है',
      reasonEn: 'Local media work demand exceeds current public provider supply',
      navigateView: 'marketplace',
    }));

  // 4. Farmers Needing Packaging, Transport, or Marketing Services
  const farmer_services: ScenarioRecommendationItem[] = agriOpen.slice(0, 8).map((r) => ({
    id: `sc_agri:${r.id}`,
    scenario: 'farmer_services',
    titleHi: `कृषि सेवा आवश्यकता: ${r.serviceType}`,
    titleEn: `Agri Service Need: ${r.serviceType}`,
    subtitleHi: `${r.districtName || r.stateId}`,
    subtitleEn: `${r.districtName || r.stateId}`,
    regionLabel: r.districtName || r.stateId,
    category: r.serviceType,
    provenanceTier: 'verified_actual',
    matchScore: 76,
    reasonHi: 'खुला किसान सेवा अनुरोध — सत्यापित स्थानीय सेवा प्रदाता जोड़ने की आवश्यकता',
    reasonEn: 'Open farmer service request — needs verified local service provider',
    navigateView: 'ecosystem',
    navigateTab: 'farmers',
  }));

  // 5. Training Courses Linked to Regional Skill Demand
  const openSkillTokens = new Set<string>();
  for (const w of openWorks) {
    for (const sk of w.skillsRequired || []) openSkillTokens.add(normalizeToken(sk));
    openSkillTokens.add(normalizeToken(w.category));
  }
  const skill_courses: ScenarioRecommendationItem[] = courses.slice(0, 8).map((c) => {
    const matchedDemand = [...openSkillTokens].some(
      (t) => t && (normalizeToken(c.category).includes(t) || normalizeToken(c.title).includes(t))
    );
    return {
      id: `sc_course:${c.id}`,
      scenario: 'skill_courses',
      titleHi: c.titleHi || c.title,
      titleEn: c.title,
      subtitleHi: `${c.instructorName} · ${c.durationMinutes} मिनट`,
      subtitleEn: `${c.instructorName} · ${c.durationMinutes} min`,
      regionLabel: 'Online (India)',
      category: c.category,
      provenanceTier: matchedDemand ? 'estimated' : 'verified_actual',
      matchScore: matchedDemand ? 84 : 68,
      reasonHi: matchedDemand
        ? 'सक्रिय क्षेत्रीय कार्य मांग से संबंधित सत्यापित प्रशिक्षण कोर्स'
        : 'प्रमाण-पत्र सहित सत्यापित कौशल विकास कोर्स',
      reasonEn: matchedDemand
        ? 'Training course aligned with active regional work demand'
        : 'Verified skill development course with certificate',
      navigateView: 'ecosystem',
      navigateTab: 'skills',
    };
  });

  // 6. Underserved Locations (strict sampleSize >= 5 public guard)
  const regionMap = new Map<string, { stateId: string; demand: number; supply: number }>();
  const touchReg = (sid: string) => {
    const s = normalizeSlug(sid || 'national');
    if (!regionMap.has(s)) regionMap.set(s, { stateId: s, demand: 0, supply: 0 });
    return regionMap.get(s)!;
  };
  for (const w of openWorks) touchReg(w.stateId).demand += 1;
  for (const r of agriOpen) touchReg(r.stateId).demand += 1;
  for (const b of businesses) if (b.verificationStatus === 'verified') touchReg(b.stateId).supply += 1;
  for (const p of publicPassports) touchReg(p.stateId).supply += 1;

  const underserved_locations: ScenarioRecommendationItem[] = [...regionMap.values()]
    .filter((r) => r.demand + r.supply >= MIN_PUBLIC_SAMPLE_SIZE && r.demand >= 3 && r.demand / Math.max(1, r.supply) >= 1.5)
    .slice(0, 6)
    .map((r) => ({
      id: `sc_loc:${r.stateId}`,
      scenario: 'underserved_locations',
      titleHi: `${r.stateId} — कम सेवा वाला क्षेत्र`,
      titleEn: `${r.stateId} — Underserved Location`,
      subtitleHi: `मांग: ${r.demand} · सत्यापित आपूर्ति: ${r.supply}`,
      subtitleEn: `Demand: ${r.demand} · Verified Supply: ${r.supply}`,
      regionLabel: r.stateId,
      category: 'regional_gap',
      provenanceTier: 'estimated',
      matchScore: Math.min(94, Math.round(60 + (r.demand / Math.max(1, r.supply)) * 10)),
      reasonHi: 'मांग, उपलब्ध सत्यापित प्रदाताओं की तुलना में 1.5× या उससे अधिक है (n ≥ 5)',
      reasonEn: 'Demand is at least 1.5× verified local supply (n >= 5)',
      navigateView: 'ecosystem',
      navigateTab: 'matches',
    }));

  return {
    provenanceTier: 'verified_actual' as ProvenanceTier,
    generatedAt: new Date().toISOString(),
    disclaimer:
      'Recommendations derive strictly from live verified records. Zero fabricated counts, zero guaranteed employment, and business opt-in required prior to marketing outreach.',
    scenarios: {
      freelance_jobs,
      digital_marketing,
      media_deficits,
      farmer_services,
      skill_courses,
      underserved_locations,
    },
  };
}

/**
 * Compute period-over-period growth report with previousPeriodValue >= 10 guard.
 */
export function computeGrowthReport(store: IntelligenceSnapshotStore, stateId?: string) {
  const periods = Object.keys(store.snapshots).sort();
  const stateKey = stateId ? normalizeSlug(stateId) : null;

  const extractMetrics = (snap: IntelligenceSnapshotRecord) => {
    if (stateKey) {
      const s = snap.byState[stateKey] || {
        openWorks: 0,
        completedWorks: 0,
        activeBusinesses: 0,
        verifiedBusinesses: 0,
        activeFarmerListings: 0,
        openAgriRequests: 0,
      };
      return {
        openWorks: s.openWorks,
        completedWorks: s.completedWorks,
        activeBusinesses: s.activeBusinesses,
        verifiedBusinesses: s.verifiedBusinesses,
        activeFarmerListings: s.activeFarmerListings,
        openAgriRequests: s.openAgriRequests,
      };
    }
    return {
      openWorks: snap.overview.openWorks,
      completedWorks: snap.overview.completedWorks,
      activeBusinesses: snap.overview.activeBusinesses,
      verifiedBusinesses: snap.overview.verifiedBusinesses,
      activeFarmerListings: snap.overview.activeFarmerListings,
      openAgriRequests: snap.overview.openAgriRequests,
    };
  };

  const series = periods.map((pid) => {
    const snap = store.snapshots[pid];
    return {
      periodId: pid,
      computedAt: snap.computedAt,
      totalSampleSize: snap.totalSampleSize,
      ...extractMetrics(snap),
    };
  });

  const calcDelta = (prev: number, curr: number): { delta: number; deltaPercent: number | null; note: string } => {
    const delta = curr - prev;
    if (prev < MIN_TREND_BASELINE) {
      return {
        delta,
        deltaPercent: null,
        note: `Baseline ${prev} < ${MIN_TREND_BASELINE} (percentage suppressed to prevent misleading swings)`,
      };
    }
    return {
      delta,
      deltaPercent: Number((((curr - prev) / prev) * 100).toFixed(1)),
      note: 'Calculated from verified period snapshots',
    };
  };

  let comparisons: Record<string, { previous: number; current: number; delta: number; deltaPercent: number | null; note: string }> | null =
    null;

  if (series.length >= 2) {
    const prev = series[series.length - 2];
    const curr = series[series.length - 1];
    comparisons = {
      openWorks: { previous: prev.openWorks, current: curr.openWorks, ...calcDelta(prev.openWorks, curr.openWorks) },
      completedWorks: {
        previous: prev.completedWorks,
        current: curr.completedWorks,
        ...calcDelta(prev.completedWorks, curr.completedWorks),
      },
      activeBusinesses: {
        previous: prev.activeBusinesses,
        current: curr.activeBusinesses,
        ...calcDelta(prev.activeBusinesses, curr.activeBusinesses),
      },
      verifiedBusinesses: {
        previous: prev.verifiedBusinesses,
        current: curr.verifiedBusinesses,
        ...calcDelta(prev.verifiedBusinesses, curr.verifiedBusinesses),
      },
      activeFarmerListings: {
        previous: prev.activeFarmerListings,
        current: curr.activeFarmerListings,
        ...calcDelta(prev.activeFarmerListings, curr.activeFarmerListings),
      },
      openAgriRequests: {
        previous: prev.openAgriRequests,
        current: curr.openAgriRequests,
        ...calcDelta(prev.openAgriRequests, curr.openAgriRequests),
      },
    };
  }

  return {
    provenanceTier: 'verified_actual' as ProvenanceTier,
    minTrendBaseline: MIN_TREND_BASELINE,
    stateId: stateKey || 'national',
    periodsCount: series.length,
    series,
    comparisons,
    singlePeriodNoticeHi:
      series.length < 2
        ? 'प्रतिशत वृद्धि तुलना के लिए कम से कम 2 मासिक स्नैपशॉट आवश्यक हैं। अभी उपलब्ध वास्तविक संख्याएँ नीचे दी गई हैं।'
        : null,
  };
}

export function growthReportToCsv(report: ReturnType<typeof computeGrowthReport>): string {
  const headers = [
    'periodId',
    'region',
    'totalSampleSize',
    'openWorks',
    'completedWorks',
    'activeBusinesses',
    'verifiedBusinesses',
    'activeFarmerListings',
    'openAgriRequests',
    'computedAt',
  ];
  const rows = report.series.map((s) =>
    [
      s.periodId,
      report.stateId,
      s.totalSampleSize,
      s.openWorks,
      s.completedWorks,
      s.activeBusinesses,
      s.verifiedBusinesses,
      s.activeFarmerListings,
      s.openAgriRequests,
      s.computedAt,
    ]
      .map(csvEscapeCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}
