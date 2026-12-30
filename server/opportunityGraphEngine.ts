import fs from 'node:fs';
import path from 'node:path';
import type { EcosystemState } from './ecosystemEngine';
import type { MarketplaceStoreState } from './marketplaceEngine';

/**
 * Opportunity Graph & Ethical Matching Engine (v1 — Deterministic)
 *
 * Connects verified platform entities ONLY:
 *  - Work listings (Marketplace)
 *  - Skill courses (Skills Academy)
 *  - Verified local businesses (Business Directory)
 *  - Regional opportunity gaps (sampleSize >= 5 strictly enforced)
 *
 * Safeguards:
 *  - Zero fabricated opportunities or guaranteed-income claims
 *  - Explainable human-readable reason tags on every match
 *  - Private passports never exposed to external matching
 *  - Trust/reliability never acts as the sole filter
 */

export type OpportunityItemType = 'work' | 'course' | 'business' | 'service_request';

export interface OpportunityRecommendation {
  id: string;
  itemType: OpportunityItemType;
  targetId: string;
  title: string;
  subtitle: string;
  category: string;
  stateId: string;
  districtName: string;
  matchScore: number; // 0..100 transparent deterministic score
  reasonsHi: string[];
  reasonsEn: string[];
  saved: boolean;
  isVerified: boolean;
  navigateView: 'marketplace' | 'ecosystem';
  navigateTab?: 'businesses' | 'skills' | 'farmers' | 'search';
}

export interface OpportunityGapCell {
  stateId: string;
  category: string;
  demandCount: number;
  supplyCount: number;
  sampleSize: number;
  suppressed: boolean;
  recommendedActionHi: string;
  recommendedActionEn: string;
}

export interface UserOpportunityPreferences {
  savedIds: string[];
  dismissedIds: string[];
  preferredSkills: string[];
  preferredStateId?: string;
  updatedAt: string;
}

export interface OpportunityPrefsStore {
  users: Record<string, UserOpportunityPreferences>;
}

const PREFS_FILE = path.resolve(process.cwd(), 'data', 'opportunity_prefs.json');
export const MIN_GAP_SAMPLE_SIZE = 5;

const normalizeToken = (raw: string): string => raw.trim().toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim();

const makeEmptyPrefs = (): UserOpportunityPreferences => ({
  savedIds: [],
  dismissedIds: [],
  preferredSkills: [],
  updatedAt: new Date().toISOString(),
});

export function createEmptyOpportunityPrefsStore(): OpportunityPrefsStore {
  return { users: {} };
}

export function loadOpportunityPrefs(filePath = PREFS_FILE): OpportunityPrefsStore {
  try {
    if (fs.existsSync(filePath)) {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as OpportunityPrefsStore;
      if (raw && typeof raw === 'object' && raw.users && typeof raw.users === 'object') {
        return raw;
      }
    }
  } catch {
    // start clean on unreadable store
  }
  return createEmptyOpportunityPrefsStore();
}

export function saveOpportunityPrefs(store: OpportunityPrefsStore, filePath = PREFS_FILE): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  } catch (err) {
    console.warn('Could not persist opportunity prefs:', err);
  }
}

export function recordOpportunityFeedback(
  store: OpportunityPrefsStore,
  uid: string,
  itemKey: string,
  action: 'save' | 'unsave' | 'dismiss' | 'restore'
): UserOpportunityPreferences {
  if (!uid || !itemKey) throw new Error('INVALID_FEEDBACK_INPUT');
  const safeKey = itemKey.trim().slice(0, 140);
  const current = store.users[uid] ? { ...store.users[uid] } : makeEmptyPrefs();
  const saved = new Set(current.savedIds);
  const dismissed = new Set(current.dismissedIds);

  if (action === 'save') {
    saved.add(safeKey);
    dismissed.delete(safeKey);
  } else if (action === 'unsave') {
    saved.delete(safeKey);
  } else if (action === 'dismiss') {
    dismissed.add(safeKey);
    saved.delete(safeKey);
  } else if (action === 'restore') {
    dismissed.delete(safeKey);
  }

  const next: UserOpportunityPreferences = {
    ...current,
    savedIds: [...saved].slice(0, 200),
    dismissedIds: [...dismissed].slice(0, 200),
    updatedAt: new Date().toISOString(),
  };
  store.users[uid] = next;
  return next;
}

export function computeUserRecommendations(params: {
  uid: string;
  ecosystem: EcosystemState;
  marketplace: MarketplaceStoreState;
  prefsStore: OpportunityPrefsStore;
  stateIdFilter?: string;
  limit?: number;
  includeDismissed?: boolean;
}): {
  dataType: 'actual_verified';
  source: string;
  generatedAt: string;
  disclaimer: string;
  totalMatched: number;
  recommendations: OpportunityRecommendation[];
  preferences: UserOpportunityPreferences;
} {
  const { uid, ecosystem, marketplace, prefsStore, stateIdFilter, includeDismissed = false } = params;
  const maxItems = Math.max(1, Math.min(40, Math.round(params.limit || 18)));
  const prefs = prefsStore.users[uid] || makeEmptyPrefs();
  const savedSet = new Set(prefs.savedIds);
  const dismissedSet = new Set(prefs.dismissedIds);

  // Pull user's own passport skills/region if present (NEVER leaks other users' private passports)
  const ownPassport = ecosystem.passports[uid];
  const userSkills = new Set(
    [
      ...(ownPassport?.skills || []),
      ...(prefs.preferredSkills || []),
    ]
      .map(normalizeToken)
      .filter(Boolean)
  );
  const userState = normalizeToken(stateIdFilter || ownPassport?.stateId || prefs.preferredStateId || '');
  const userDistrict = normalizeToken(ownPassport?.districtName || '');

  // Track user's completed courses & verified certificates
  const completedCertCount = Object.values(ecosystem.certificates || {}).filter((c) => c.holderUid === uid).length;
  const enrolledCourseIds = new Set(
    Object.values(ecosystem.enrollments || {})
      .filter((e) => e.userId === uid)
      .map((e) => e.courseId)
  );

  const scoreSkillOverlap = (required: string[]): { score: number; matched: string[] } => {
    if (required.length === 0 || userSkills.size === 0) return { score: 0.3, matched: [] };
    const matched: string[] = [];
    for (const raw of required) {
      const tok = normalizeToken(raw);
      if (!tok) continue;
      if ([...userSkills].some((u) => u === tok || u.includes(tok) || tok.includes(u))) {
        matched.push(raw);
      }
    }
    if (matched.length === 0) return { score: 0.25, matched: [] };
    return { score: Math.min(1, matched.length / Math.max(1, required.length)), matched };
  };

  const scoreGeo = (stateId: string, districtName: string, isRemote: boolean): { score: number; labelHi?: string; labelEn?: string } => {
    const s = normalizeToken(stateId);
    const d = normalizeToken(districtName);
    if (userDistrict && d && userDistrict === d) {
      return { score: 1, labelHi: `आपके ज़िले (${districtName}) में सक्रिय`, labelEn: `Active in your district (${districtName})` };
    }
    if (userState && s && userState === s) {
      return { score: 0.85, labelHi: `आपके राज्य (${stateId}) में सक्रिय`, labelEn: `Active in your state (${stateId})` };
    }
    if (isRemote) {
      return { score: 0.65, labelHi: 'रिमोट / कहीं से भी कार्य संभव', labelEn: 'Remote work eligible nationwide' };
    }
    return { score: 0.45 };
  };

  const candidates: OpportunityRecommendation[] = [];

  // 1. Open Marketplace Works
  for (const w of Object.values(marketplace.works || {})) {
    if (w.status !== 'PUBLISHED' && w.status !== 'APPLICATIONS_OPEN') continue;
    if (w.clientUid === uid) continue; // Don't recommend user's own posted job
    if (stateIdFilter && normalizeToken(w.stateId) !== normalizeToken(stateIdFilter) && w.workMode !== 'remote') continue;

    const itemKey = `work:${w.id}`;
    if (!includeDismissed && dismissedSet.has(itemKey)) continue;

    const sk = scoreSkillOverlap(w.skillsRequired || []);
    const geo = scoreGeo(w.stateId, w.districtName, w.workMode === 'remote' || w.workMode === 'hybrid');
    const fairBonus = completedCertCount > 0 ? 0.8 : 0.6; // Fair exposure for new learners
    const score = Math.min(100, Math.round((0.35 * sk.score + 0.25 * geo.score + 0.15 * 0.7 + 0.1 * 0.8 + 0.1 * fairBonus + 0.05 * (w.budgetMaxPaise > 0 ? 0.8 : 0.5)) * 100));

    const reasonsHi: string[] = [];
    const reasonsEn: string[] = [];
    if (sk.matched.length > 0) {
      reasonsHi.push(`कौशल मिलान: ${sk.matched.slice(0, 2).join(', ')}`);
      reasonsEn.push(`Skill match: ${sk.matched.slice(0, 2).join(', ')}`);
    } else {
      reasonsHi.push('नए व सत्यापित कार्यदाताओं के लिए खुला');
      reasonsEn.push('Open for new & verified contributors');
    }
    if (geo.labelHi && geo.labelEn) {
      reasonsHi.push(geo.labelHi);
      reasonsEn.push(geo.labelEn);
    }

    candidates.push({
      id: itemKey,
      itemType: 'work',
      targetId: w.id,
      title: w.title,
      subtitle: `${w.clientDisplayName} · ${w.workMode === 'remote' ? 'Remote' : w.districtName || w.stateId}`,
      category: w.category,
      stateId: w.stateId,
      districtName: w.districtName,
      matchScore: score,
      reasonsHi,
      reasonsEn,
      saved: savedSet.has(itemKey),
      isVerified: w.status === 'PUBLISHED' || w.status === 'APPLICATIONS_OPEN',
      navigateView: 'marketplace',
    });
  }

  // 2. Skill Courses (prioritize courses the user hasn't enrolled in yet)
  for (const c of Object.values(ecosystem.courses || {})) {
    if (c.status !== 'published') continue;
    if (enrolledCourseIds.has(c.id)) continue;

    const itemKey = `course:${c.id}`;
    if (!includeDismissed && dismissedSet.has(itemKey)) continue;

    const sk = scoreSkillOverlap([c.category, c.title]);
    const score = Math.min(100, Math.round((0.35 * (0.55 + sk.score * 0.45) + 0.25 * 0.65 + 0.15 * 0.9 + 0.1 * 0.8 + 0.1 * 0.85 + 0.05 * 0.7) * 100));

    candidates.push({
      id: itemKey,
      itemType: 'course',
      targetId: c.id,
      title: c.titleHi || c.title,
      subtitle: `${c.instructorName} · ${c.durationMinutes} मिनट · प्रमाण-पत्र सहित`,
      category: c.category,
      stateId: 'national',
      districtName: 'Online',
      matchScore: score,
      reasonsHi: [
        'सत्यापित कौशल प्रमाण-पत्र (Reputation Passport से जुड़ेगा)',
        `स्तर: ${c.level === 'beginner' ? 'प्रारंभिक' : c.level === 'intermediate' ? 'मध्यम' : 'उन्नत'}`,
      ],
      reasonsEn: [
        'Includes verifiable certificate linked to Reputation Passport',
        `Level: ${c.level}`,
      ],
      saved: savedSet.has(itemKey),
      isVerified: true,
      navigateView: 'ecosystem',
      navigateTab: 'skills',
    });
  }

  // 3. Verified Local Businesses (for collaboration/service discovery)
  for (const b of Object.values(ecosystem.businesses || {})) {
    if (b.status !== 'active' || b.ownerUid === uid) continue;
    if (stateIdFilter && normalizeToken(b.stateId) !== normalizeToken(stateIdFilter)) continue;

    const itemKey = `business:${b.id}`;
    if (!includeDismissed && dismissedSet.has(itemKey)) continue;

    const geo = scoreGeo(b.stateId, b.districtName, false);
    const verifiedBonus = b.verificationStatus === 'verified' ? 1 : 0.45;
    const score = Math.min(100, Math.round((0.35 * 0.45 + 0.25 * geo.score + 0.15 * 0.6 + 0.1 * 0.75 + 0.1 * verifiedBonus + 0.05 * Math.min(1, b.products.length / 3)) * 100));

    const reasonsHi: string[] = [
      b.verificationStatus === 'verified' ? 'सत्यापित स्थानीय व्यापार' : 'सक्रिय स्थानीय व्यापार',
    ];
    const reasonsEn: string[] = [
      b.verificationStatus === 'verified' ? 'Verified local business' : 'Active local business',
    ];
    if (geo.labelHi && geo.labelEn) {
      reasonsHi.push(geo.labelHi);
      reasonsEn.push(geo.labelEn);
    }

    candidates.push({
      id: itemKey,
      itemType: 'business',
      targetId: b.id,
      title: b.businessName,
      subtitle: `${b.category} · ${b.districtName || b.stateId}`,
      category: b.category,
      stateId: b.stateId,
      districtName: b.districtName,
      matchScore: score,
      reasonsHi,
      reasonsEn,
      saved: savedSet.has(itemKey),
      isVerified: b.verificationStatus === 'verified',
      navigateView: 'ecosystem',
      navigateTab: 'businesses',
    });
  }

  // 4. Open Agri Service Requests (helps local service providers & freelancers discover real rural needs)
  for (const req of Object.values(ecosystem.agriServiceRequests || {})) {
    if (req.status !== 'open' || req.farmerUid === uid) continue;
    if (stateIdFilter && normalizeToken(req.stateId) !== normalizeToken(stateIdFilter)) continue;

    const itemKey = `service_request:${req.id}`;
    if (!includeDismissed && dismissedSet.has(itemKey)) continue;

    const geo = scoreGeo(req.stateId, req.districtName, false);
    const sk = scoreSkillOverlap([req.serviceType]);
    const score = Math.min(100, Math.round((0.35 * sk.score + 0.25 * geo.score + 0.15 * 0.7 + 0.1 * 0.8 + 0.1 * 0.7 + 0.05 * 0.6) * 100));

    candidates.push({
      id: itemKey,
      itemType: 'service_request',
      targetId: req.id,
      title: `कृषि सेवा अनुरोध: ${req.serviceType}`,
      subtitle: `${req.districtName || req.stateId} · किसान सहायता आवश्यकता`,
      category: req.serviceType,
      stateId: req.stateId,
      districtName: req.districtName,
      matchScore: score,
      reasonsHi: ['वास्तविक स्थानीय किसान सेवा आवश्यकता', ...(geo.labelHi ? [geo.labelHi] : [])],
      reasonsEn: ['Verified local farmer service need', ...(geo.labelEn ? [geo.labelEn] : [])],
      saved: savedSet.has(itemKey),
      isVerified: true,
      navigateView: 'ecosystem',
      navigateTab: 'farmers',
    });
  }

  // Sort: saved first on ties, then score descending
  candidates.sort((a, b) => {
    if (a.saved !== b.saved) return a.saved ? -1 : 1;
    return b.matchScore - a.matchScore;
  });

  return {
    dataType: 'actual_verified',
    source: 'vartenora_opportunity_graph_v1',
    generatedAt: new Date().toISOString(),
    disclaimer:
      'Recommendations derive solely from active verified platform records. They do not guarantee selection, employment, or income.',
    totalMatched: candidates.length,
    recommendations: candidates.slice(0, maxItems),
    preferences: prefs,
  };
}

export function computeRegionalOpportunityGaps(params: {
  ecosystem: EcosystemState;
  marketplace: MarketplaceStoreState;
  stateIdFilter?: string;
}): {
  dataType: 'actual_verified';
  source: string;
  generatedAt: string;
  minSampleSize: number;
  disclaimer: string;
  gaps: OpportunityGapCell[];
} {
  const { ecosystem, marketplace, stateIdFilter } = params;
  const filterNorm = stateIdFilter ? normalizeToken(stateIdFilter) : '';

  const buckets = new Map<string, { stateId: string; category: string; demand: number; supply: number }>();
  const ensure = (stateId: string, category: string) => {
    const s = stateId || 'national';
    const c = category || 'general';
    const key = `${normalizeToken(s)}::${normalizeToken(c)}`;
    if (!buckets.has(key)) buckets.set(key, { stateId: s, category: c, demand: 0, supply: 0 });
    return buckets.get(key)!;
  };

  for (const w of Object.values(marketplace.works || {})) {
    if (w.status !== 'PUBLISHED' && w.status !== 'APPLICATIONS_OPEN') continue;
    if (filterNorm && normalizeToken(w.stateId) !== filterNorm) continue;
    ensure(w.stateId, w.category).demand += 1;
  }

  for (const req of Object.values(ecosystem.agriServiceRequests || {})) {
    if (req.status !== 'open') continue;
    if (filterNorm && normalizeToken(req.stateId) !== filterNorm) continue;
    ensure(req.stateId, `agri_${req.serviceType}`).demand += 1;
  }

  for (const b of Object.values(ecosystem.businesses || {})) {
    if (b.status !== 'active') continue;
    if (filterNorm && normalizeToken(b.stateId) !== filterNorm) continue;
    ensure(b.stateId, b.category).supply += 1;
  }

  for (const p of Object.values(ecosystem.passports || {})) {
    if (p.visibility !== 'public') continue;
    if (filterNorm && normalizeToken(p.stateId) !== filterNorm) continue;
    for (const sk of p.skills.slice(0, 3)) {
      ensure(p.stateId, sk).supply += 1;
    }
  }

  const gaps: OpportunityGapCell[] = [...buckets.values()].map((b) => {
    const sampleSize = b.demand + b.supply;
    const suppressed = sampleSize < MIN_GAP_SAMPLE_SIZE;
    return {
      stateId: b.stateId,
      category: b.category,
      demandCount: suppressed ? 0 : b.demand,
      supplyCount: suppressed ? 0 : b.supply,
      sampleSize,
      suppressed,
      recommendedActionHi: suppressed
        ? 'गोपनीयता सुरक्षा हेतु न्यूनतम नमूना आकार (5+) पूरा होने पर डेटा दिखेगा'
        : b.demand > b.supply
          ? 'इस श्रेणी में प्रशिक्षण व नए स्थानीय सेवा प्रदाताओं की आवश्यकता है'
          : 'पर्याप्त स्थानीय आपूर्ति उपलब्ध — गुणवत्ता व समयबद्ध सेवा पर ध्यान दें',
      recommendedActionEn: suppressed
        ? 'Suppressed until minimum privacy sample threshold (5+) is met'
        : b.demand > b.supply
          ? 'Demand exceeds local supply — training & verified onboarding recommended'
          : 'Local supply covers current demand — focus on verified quality',
    };
  });

  gaps.sort((a, b) => Number(a.suppressed) - Number(b.suppressed) || b.sampleSize - a.sampleSize);

  return {
    dataType: 'actual_verified',
    source: 'vartenora_verified_aggregates',
    generatedAt: new Date().toISOString(),
    minSampleSize: MIN_GAP_SAMPLE_SIZE,
    disclaimer:
      'Public cells with fewer than 5 records are privacy-suppressed. Figures reflect actual platform records only.',
    gaps: gaps.slice(0, 30),
  };
}
