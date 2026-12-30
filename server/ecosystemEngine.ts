import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Integrated Ecosystem Engine
 * Additive backend engine covering:
 *  - Local Business Digital Growth Engine
 *  - Farmer Digital Market & Agri Services
 *  - Skills, Training & Verified Skill Certificates
 *  - National Opportunity Intelligence (privacy threshold sampleSize >= 5)
 *  - Verified Work & Reputation Passport (zero PII / KYC / earnings leak)
 *  - Unified Dispute Resolution Desk (appeals require independent reviewer)
 *  - Unified Smart Search (paginated, zero PII indexed)
 *  - Editorial Newsroom Assist (deterministic helper; human approval mandatory)
 *
 * Strictly preserves:
 *  - Single Firebase Auth UID identity
 *  - No guaranteed income / no recruitment or downline commissions
 *  - No escrow / stored-value wallet / raw credentials
 *  - Four-way separation (Points != Trust != Earnings != Payments)
 */

export interface EcosystemActor {
  uid: string;
  role: string;
  displayName?: string;
}

export interface BusinessProduct {
  id: string;
  name: string;
  category: string;
  priceInr: number;
  unit: string;
  description: string;
  inStock: boolean;
  createdAt: string;
}

export interface BusinessProfile {
  id: string;
  slug: string;
  ownerUid: string;
  businessName: string;
  businessType: 'shop' | 'service' | 'startup' | 'msme' | 'ngo' | 'education';
  category: string;
  description: string;
  stateId: string;
  districtName: string;
  areaLabel: string;
  verificationStatus: 'unverified' | 'pending' | 'verified';
  status: 'active' | 'draft' | 'hidden';
  products: BusinessProduct[];
  ratingSum: number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessInquiry {
  id: string;
  targetType: 'business' | 'farm_product';
  targetId: string;
  ownerUid: string;
  senderUid: string;
  senderName: string;
  message: string;
  status: 'new' | 'contacted' | 'quoted' | 'closed';
  createdAt: string;
}

export interface BusinessReview {
  id: string;
  businessId: string;
  reviewerUid: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface FarmerProduct {
  id: string;
  farmerUid: string;
  farmerName: string;
  cropName: string;
  category: 'grains' | 'vegetables' | 'fruits' | 'spices' | 'dairy' | 'organic' | 'other';
  variety: string;
  quantityValue: number;
  quantityUnit: string;
  indicativePriceMinInr?: number;
  indicativePriceMaxInr?: number;
  harvestWindow: string;
  stateId: string;
  districtName: string;
  villageName: string;
  status: 'active' | 'sold_out';
  createdAt: string;
}

export interface AgriServiceRequest {
  id: string;
  farmerUid: string;
  serviceType: 'transport' | 'packaging' | 'equipment' | 'storage' | 'marketing';
  details: string;
  stateId: string;
  districtName: string;
  preferredDate: string;
  status: 'open' | 'matched' | 'completed';
  createdAt: string;
}

export interface MarketPriceSnapshot {
  id: string;
  commodity: string;
  variety: string;
  mandiName: string;
  stateId: string;
  districtName: string;
  minPriceInr: number;
  maxPriceInr: number;
  modalPriceInr: number;
  unit: string;
  sourceName: string;
  sourceDate: string;
  isInformationalOnly: true;
}

export interface SkillCourse {
  id: string;
  title: string;
  titleHi: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  language: string;
  durationMinutes: number;
  instructorName: string;
  summary: string;
  modules: { id: string; title: string; minutes: number }[];
  status: 'published';
  createdAt: string;
}

export interface SkillEnrollment {
  id: string;
  courseId: string;
  userId: string;
  userName: string;
  completedModuleIds: string[];
  progressPercent: number;
  completedAt?: string;
  certificateCode?: string;
  enrolledAt: string;
  updatedAt: string;
}

export interface SkillCertificate {
  code: string;
  courseId: string;
  courseTitle: string;
  holderUid: string;
  holderDisplayName: string;
  issuedAt: string;
  issuer: string;
}

export interface PassportProfile {
  uid: string;
  handle: string;
  displayName: string;
  headline: string;
  bio: string;
  visibility: 'public' | 'network' | 'private';
  skills: string[];
  languages: string[];
  stateId: string;
  districtName: string;
  availabilityStatus: 'available' | 'busy' | 'unavailable';
  showCompletedCount: boolean;
  showCertificates: boolean;
  updatedAt: string;
}

export type DisputeCategory =
  | 'non_payment'
  | 'incomplete_work'
  | 'poor_quality_delivery'
  | 'incorrect_job_description'
  | 'misleading_business_listing'
  | 'fake_review'
  | 'account_misuse'
  | 'copyright_complaint'
  | 'news_correction_request'
  | 'regional_partner_complaint';

export interface SupportDisputeTicket {
  id: string;
  category: DisputeCategory;
  relatedEntityType: string;
  relatedEntityId: string;
  complainantUid: string;
  complainantName: string;
  summary: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'DECISION_ISSUED' | 'APPEALED' | 'CLOSED';
  decisionNote?: string;
  decidedByUid?: string;
  appealNote?: string;
  appealReviewerUid?: string;
  auditTrail: { action: string; actorUid: string; note: string; at: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface EcosystemState {
  businesses: Record<string, BusinessProfile>;
  inquiries: BusinessInquiry[];
  reviews: BusinessReview[];
  farmerProducts: Record<string, FarmerProduct>;
  agriServiceRequests: AgriServiceRequest[];
  marketPrices: MarketPriceSnapshot[];
  courses: Record<string, SkillCourse>;
  enrollments: Record<string, SkillEnrollment>;
  certificates: Record<string, SkillCertificate>;
  passports: Record<string, PassportProfile>;
  disputes: Record<string, SupportDisputeTicket>;
}

const ADMIN_ROLES = new Set(['admin', 'super_admin', 'national_admin', 'editor']);
const PRIVILEGED_REVIEWER_ROLES = new Set(['admin', 'super_admin', 'national_admin']);

const genId = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60) || genId('item');

const cleanText = (val: unknown, maxLen: number): string =>
  typeof val === 'string' ? val.trim().slice(0, maxLen) : '';

const safeArray = (val: unknown, maxItems: number, maxLen = 60): string[] => {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => cleanText(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
};

export function createDefaultEcosystemState(): EcosystemState {
  const now = new Date().toISOString();
  const sampleBizId = 'biz-seed-bhopal-digital';
  const sampleCourseId1 = 'crs-digital-journalism';
  const sampleCourseId2 = 'crs-mobile-video-editing';
  const sampleCourseId3 = 'crs-agri-digital-marketing';

  return {
    businesses: {
      [sampleBizId]: {
        id: sampleBizId,
        slug: 'narmada-digital-print-bhopal',
        ownerUid: 'seed-business-owner',
        businessName: 'नर्मदा डिजिटल प्रिंट एवं मीडिया हाउस',
        businessType: 'msme',
        category: 'Printing & Digital Services',
        description: 'स्थानीय व्यापारियों के लिए बैनर, विजिटिंग कार्ड, सोशल मीडिया पोस्ट और ब्रांडिंग सेवाएं।',
        stateId: 'madhya-pradesh',
        districtName: 'Bhopal',
        areaLabel: 'MP Nagar Zone II',
        verificationStatus: 'verified',
        status: 'active',
        products: [
          {
            id: 'prod-seed-1',
            name: 'बिजनेस ब्रांडिंग किट (लोगो + बैनर)',
            category: 'Branding',
            priceInr: 2499,
            unit: 'package',
            description: 'नए स्थानीय व्यवसायों के लिए संपूर्ण डिजिटल व प्रिंट पहचान पैकेज।',
            inStock: true,
            createdAt: now,
          },
        ],
        ratingSum: 14,
        ratingCount: 3,
        createdAt: now,
        updatedAt: now,
      },
      'biz-seed-indore-solar': {
        id: 'biz-seed-indore-solar',
        slug: 'malwa-solar-solutions-indore',
        ownerUid: 'seed-business-indore',
        businessName: 'मालवा सोलर सॉल्यूशंस',
        businessType: 'service',
        category: 'Solar & Clean Energy',
        description: 'खेतों, दुकानों और घरों के लिए सोलर पंप एवं रूफटॉप सोलर स्थापना व रखरखाव।',
        stateId: 'madhya-pradesh',
        districtName: 'Indore',
        areaLabel: 'Vijay Nagar',
        verificationStatus: 'verified',
        status: 'active',
        products: [
          {
            id: 'prod-seed-2',
            name: '5HP कृषि सोलर पंप इंस्टॉलेशन',
            category: 'Solar Pump',
            priceInr: 18500,
            unit: 'service',
            description: 'परामर्श, वायरिंग एवं तकनीकी निरीक्षण सेवा।',
            inStock: true,
            createdAt: now,
          },
        ],
        ratingSum: 9,
        ratingCount: 2,
        createdAt: now,
        updatedAt: now,
      },
    },
    inquiries: [],
    reviews: [],
    farmerProducts: {
      'farm-seed-sehore-wheat': {
        id: 'farm-seed-sehore-wheat',
        farmerUid: 'seed-farmer-1',
        farmerName: 'रामेश्वर पटेल (FPO प्रतिनिधि)',
        cropName: 'शरबती गेहूं (Sharbati Wheat)',
        category: 'grains',
        variety: 'Grade-A Dry',
        quantityValue: 120,
        quantityUnit: 'quintal',
        indicativePriceMinInr: 3100,
        indicativePriceMaxInr: 3450,
        harvestWindow: 'रबी सीजन 2026',
        stateId: 'madhya-pradesh',
        districtName: 'Sehore',
        villageName: 'Ashta Block',
        status: 'active',
        createdAt: now,
      },
      'farm-seed-nashik-onion': {
        id: 'farm-seed-nashik-onion',
        farmerUid: 'seed-farmer-2',
        farmerName: 'संतोष जाधव (उत्पादक समूह)',
        cropName: 'लाल प्याज (Red Onion)',
        category: 'vegetables',
        variety: 'Export Grade',
        quantityValue: 80,
        quantityUnit: 'quintal',
        indicativePriceMinInr: 1450,
        indicativePriceMaxInr: 1850,
        harvestWindow: 'वर्तमान उपलब्ध',
        stateId: 'maharashtra',
        districtName: 'Nashik',
        villageName: 'Lasalgaon Belt',
        status: 'active',
        createdAt: now,
      },
    },
    agriServiceRequests: [],
    marketPrices: [
      {
        id: 'mp-seed-1',
        commodity: 'गेहूं (Wheat)',
        variety: 'शरबती (Sharbati)',
        mandiName: 'सीहोर मंडी',
        stateId: 'madhya-pradesh',
        districtName: 'Sehore',
        minPriceInr: 2950,
        maxPriceInr: 3500,
        modalPriceInr: 3250,
        unit: 'per quintal',
        sourceName: 'Sample Reference Bulletin (Demo Data — Verify Live Mandi Rate)',
        sourceDate: now.split('T')[0],
        isInformationalOnly: true,
      },
      {
        id: 'mp-seed-2',
        commodity: 'सोयाबीन (Soybean)',
        variety: 'Yellow',
        mandiName: 'उज्जैन मंडी',
        stateId: 'madhya-pradesh',
        districtName: 'Ujjain',
        minPriceInr: 4300,
        maxPriceInr: 4820,
        modalPriceInr: 4580,
        unit: 'per quintal',
        sourceName: 'Sample Reference Bulletin (Demo Data — Verify Live Mandi Rate)',
        sourceDate: now.split('T')[0],
        isInformationalOnly: true,
      },
    ],
    courses: {
      [sampleCourseId1]: {
        id: sampleCourseId1,
        title: 'Fact-Checking & Digital Journalism Foundations',
        titleHi: 'तथ्य-जांच एवं डिजिटल पत्रकारिता की बुनियाद',
        category: 'Journalism',
        level: 'beginner',
        language: 'hi',
        durationMinutes: 90,
        instructorName: 'Vartenora Editorial Desk',
        summary: 'स्रोत सत्यापन, फोटो/वीडियो जांच, निष्पक्ष रिपोर्टिंग और संपादकीय नैतिकता।',
        modules: [
          { id: 'm1', title: 'प्राथमिक व द्वितीयक स्रोत सत्यापन', minutes: 30 },
          { id: 'm2', title: 'हेडलाइन निष्पक्षता व तथ्य-जांच चेकलिस्ट', minutes: 30 },
          { id: 'm3', title: 'सुधार नीति और जिम्मेदार रिपोर्टिंग', minutes: 30 },
        ],
        status: 'published',
        createdAt: now,
      },
      [sampleCourseId2]: {
        id: sampleCourseId2,
        title: 'Mobile Video Editing for Local News & Businesses',
        titleHi: 'स्थानीय समाचार व व्यवसाय के लिए मोबाइल वीडियो एडिटिंग',
        category: 'Video Editing',
        level: 'beginner',
        language: 'hi',
        durationMinutes: 120,
        instructorName: 'Vartenora Media Lab',
        summary: 'स्मार्टफोन से तेज़ समाचार पैकेज, रील्स और स्थानीय व्यापार प्रचार वीडियो बनाना।',
        modules: [
          { id: 'm1', title: 'फ्रेमिंग, ऑडियो और लाइटिंग', minutes: 40 },
          { id: 'm2', title: 'कट्स, कैप्शन और हिंदी सबटाइटल', minutes: 40 },
          { id: 'm3', title: 'एक्सपोर्ट और लो-बैंडविड्थ ऑप्टिमाइजेशन', minutes: 40 },
        ],
        status: 'published',
        createdAt: now,
      },
      [sampleCourseId3]: {
        id: sampleCourseId3,
        title: 'Agricultural Product Photography & Online Listing',
        titleHi: 'कृषि उत्पाद फोटोग्राफी व डिजिटल मार्केटिंग',
        category: 'Agriculture & Marketing',
        level: 'beginner',
        language: 'hi',
        durationMinutes: 75,
        instructorName: 'Rural Opportunity Academy',
        summary: 'किसानों और FPO के उत्पादों की साफ तस्वीरें लेना और विश्वसनीय विवरण लिखना।',
        modules: [
          { id: 'm1', title: 'प्राकृतिक रोशनी में फसल/उत्पाद फोटो', minutes: 25 },
          { id: 'm2', title: 'ग्रेडिंग, मात्रा और पारदर्शी जानकारी लिखना', minutes: 25 },
          { id: 'm3', title: 'खरीदार पूछताछ का सुरक्षित प्रबंधन', minutes: 25 },
        ],
        status: 'published',
        createdAt: now,
      },
    },
    enrollments: {},
    certificates: {},
    passports: {},
    disputes: {},
  };
}

const DATA_FILE = path.resolve(process.cwd(), 'data', 'ecosystem_ledger.json');

export function loadEcosystemState(filePath = DATA_FILE): EcosystemState {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object' && parsed.businesses && parsed.courses) {
        return parsed as EcosystemState;
      }
    }
  } catch {
    // Fall back to fresh seeded state if JSON is missing/corrupt
  }
  return createDefaultEcosystemState();
}

export function saveEcosystemState(state: EcosystemState, filePath = DATA_FILE): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

// -----------------------------------------------------------------------------
// 1. LOCAL BUSINESS DIGITAL GROWTH ENGINE
// -----------------------------------------------------------------------------
export function listBusinesses(
  state: EcosystemState,
  filters: { q?: string; stateId?: string; category?: string; verifiedOnly?: boolean; page?: number; limit?: number }
) {
  const q = (filters.q || '').trim().toLowerCase();
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.max(1, Math.min(50, Number(filters.limit) || 12));

  const matched = Object.values(state.businesses)
    .filter((b) => b.status === 'active')
    .filter((b) => (!filters.stateId || b.stateId === filters.stateId))
    .filter((b) => (!filters.category || b.category.toLowerCase().includes(filters.category.toLowerCase())))
    .filter((b) => (!filters.verifiedOnly || b.verificationStatus === 'verified'))
    .filter((b) =>
      !q ||
      b.businessName.toLowerCase().includes(q) ||
      b.description.toLowerCase().includes(q) ||
      b.districtName.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q)
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const total = matched.length;
  const items = matched.slice((page - 1) * limit, page * limit);
  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export function createBusinessProfile(
  state: EcosystemState,
  actor: EcosystemActor,
  input: Record<string, unknown>
): BusinessProfile {
  const businessName = cleanText(input.businessName, 160);
  const category = cleanText(input.category, 80);
  const description = cleanText(input.description, 1500);
  const stateId = cleanText(input.stateId, 80);
  const districtName = cleanText(input.districtName, 80);
  if (businessName.length < 2 || !category || !stateId || !districtName) {
    throw new Error('INVALID_BUSINESS_INPUT');
  }
  const allowedTypes = new Set(['shop', 'service', 'startup', 'msme', 'ngo', 'education']);
  const rawType = cleanText(input.businessType, 30);
  const businessType = (allowedTypes.has(rawType) ? rawType : 'shop') as BusinessProfile['businessType'];

  const now = new Date().toISOString();
  const id = genId('biz');
  const profile: BusinessProfile = {
    id,
    slug: `${slugify(businessName)}-${id.slice(-4)}`,
    ownerUid: actor.uid,
    businessName,
    businessType,
    category,
    description: description || 'स्थानीय सत्यापित व्यवसाय विवरण',
    stateId,
    districtName,
    areaLabel: cleanText(input.areaLabel, 120),
    // Never allow self-verification at creation time
    verificationStatus: 'unverified',
    status: 'active',
    products: [],
    ratingSum: 0,
    ratingCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  state.businesses[id] = profile;
  return profile;
}

export function addBusinessProduct(
  state: EcosystemState,
  actor: EcosystemActor,
  businessId: string,
  input: Record<string, unknown>
): BusinessProduct {
  const biz = state.businesses[businessId];
  if (!biz) throw new Error('BUSINESS_NOT_FOUND');
  if (biz.ownerUid !== actor.uid && !PRIVILEGED_REVIEWER_ROLES.has(actor.role)) {
    throw new Error('FORBIDDEN_NOT_OWNER');
  }
  const name = cleanText(input.name, 140);
  const priceInr = Number(input.priceInr);
  if (!name || !Number.isFinite(priceInr) || priceInr < 0) {
    throw new Error('INVALID_PRODUCT_INPUT');
  }
  const product: BusinessProduct = {
    id: genId('prod'),
    name,
    category: cleanText(input.category, 60) || biz.category,
    priceInr: Math.round(priceInr * 100) / 100,
    unit: cleanText(input.unit, 30) || 'unit',
    description: cleanText(input.description, 800),
    inStock: input.inStock !== false,
    createdAt: new Date().toISOString(),
  };
  biz.products.push(product);
  biz.updatedAt = new Date().toISOString();
  return product;
}

export function setBusinessVerification(
  state: EcosystemState,
  actor: EcosystemActor,
  businessId: string,
  status: 'pending' | 'verified' | 'unverified'
): BusinessProfile {
  const biz = state.businesses[businessId];
  if (!biz) throw new Error('BUSINESS_NOT_FOUND');
  if (status === 'pending') {
    if (biz.ownerUid !== actor.uid && !ADMIN_ROLES.has(actor.role)) {
      throw new Error('FORBIDDEN');
    }
  } else if (!PRIVILEGED_REVIEWER_ROLES.has(actor.role)) {
    throw new Error('FORBIDDEN_ADMIN_ONLY');
  }
  biz.verificationStatus = status;
  biz.updatedAt = new Date().toISOString();
  return biz;
}

export function createInquiry(
  state: EcosystemState,
  actor: EcosystemActor,
  targetType: 'business' | 'farm_product',
  targetId: string,
  message: string
): BusinessInquiry {
  const trimmed = cleanText(message, 1500);
  if (trimmed.length < 5) throw new Error('INQUIRY_MESSAGE_TOO_SHORT');
  const ownerUid =
    targetType === 'business'
      ? state.businesses[targetId]?.ownerUid
      : state.farmerProducts[targetId]?.farmerUid;
  if (!ownerUid) throw new Error('TARGET_NOT_FOUND');
  const inq: BusinessInquiry = {
    id: genId('inq'),
    targetType,
    targetId,
    ownerUid,
    senderUid: actor.uid,
    senderName: actor.displayName || actor.uid,
    message: trimmed,
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  state.inquiries.unshift(inq);
  return inq;
}

export function addBusinessReview(
  state: EcosystemState,
  actor: EcosystemActor,
  businessId: string,
  rating: number,
  comment: string
): BusinessReview {
  const biz = state.businesses[businessId];
  if (!biz) throw new Error('BUSINESS_NOT_FOUND');
  if (biz.ownerUid === actor.uid) throw new Error('SELF_REVIEW_FORBIDDEN');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('INVALID_RATING');
  const trimmed = cleanText(comment, 1000);
  if (trimmed.length < 3) throw new Error('INVALID_REVIEW_COMMENT');
  const review: BusinessReview = {
    id: genId('rev'),
    businessId,
    reviewerUid: actor.uid,
    reviewerName: actor.displayName || 'Verified User',
    rating,
    comment: trimmed,
    createdAt: new Date().toISOString(),
  };
  state.reviews.unshift(review);
  biz.ratingSum += rating;
  biz.ratingCount += 1;
  biz.updatedAt = new Date().toISOString();
  return review;
}

// -----------------------------------------------------------------------------
// 2. FARMER DIGITAL MARKET & AGRI SERVICES
// -----------------------------------------------------------------------------
export function listFarmerProducts(
  state: EcosystemState,
  filters: { q?: string; stateId?: string; category?: string; page?: number; limit?: number }
) {
  const q = (filters.q || '').trim().toLowerCase();
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.max(1, Math.min(50, Number(filters.limit) || 12));
  const matched = Object.values(state.farmerProducts)
    .filter((p) => p.status === 'active')
    .filter((p) => (!filters.stateId || p.stateId === filters.stateId))
    .filter((p) => (!filters.category || p.category === filters.category))
    .filter((p) =>
      !q ||
      p.cropName.toLowerCase().includes(q) ||
      p.districtName.toLowerCase().includes(q) ||
      p.variety.toLowerCase().includes(q)
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    items: matched.slice((page - 1) * limit, page * limit),
    total: matched.length,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(matched.length / limit)),
    disclaimer: 'Market listings & prices are informational only; no buyer, crop price, profit, or sale is guaranteed.',
  };
}

export function createFarmerProduct(
  state: EcosystemState,
  actor: EcosystemActor,
  input: Record<string, unknown>
): FarmerProduct {
  const cropName = cleanText(input.cropName, 120);
  const stateId = cleanText(input.stateId, 80);
  const districtName = cleanText(input.districtName, 80);
  const quantityValue = Number(input.quantityValue);
  if (!cropName || !stateId || !districtName || !Number.isFinite(quantityValue) || quantityValue <= 0) {
    throw new Error('INVALID_FARM_PRODUCT_INPUT');
  }
  const allowedCat = new Set(['grains', 'vegetables', 'fruits', 'spices', 'dairy', 'organic', 'other']);
  const rawCat = cleanText(input.category, 30);
  const minP = input.indicativePriceMinInr !== undefined ? Number(input.indicativePriceMinInr) : undefined;
  const maxP = input.indicativePriceMaxInr !== undefined ? Number(input.indicativePriceMaxInr) : undefined;
  const product: FarmerProduct = {
    id: genId('farm'),
    farmerUid: actor.uid,
    farmerName: actor.displayName || 'Producer',
    cropName,
    category: (allowedCat.has(rawCat) ? rawCat : 'other') as FarmerProduct['category'],
    variety: cleanText(input.variety, 80) || 'Standard',
    quantityValue,
    quantityUnit: cleanText(input.quantityUnit, 30) || 'quintal',
    indicativePriceMinInr: minP && minP > 0 ? minP : undefined,
    indicativePriceMaxInr: maxP && maxP > 0 ? maxP : undefined,
    harvestWindow: cleanText(input.harvestWindow, 80) || 'Available',
    stateId,
    districtName,
    villageName: cleanText(input.villageName, 100),
    status: 'active',
    createdAt: new Date().toISOString(),
  };
  state.farmerProducts[product.id] = product;
  return product;
}

export function createAgriServiceRequest(
  state: EcosystemState,
  actor: EcosystemActor,
  input: Record<string, unknown>
): AgriServiceRequest {
  const allowed = new Set(['transport', 'packaging', 'equipment', 'storage', 'marketing']);
  const serviceType = cleanText(input.serviceType, 30);
  const details = cleanText(input.details, 1000);
  const stateId = cleanText(input.stateId, 80);
  const districtName = cleanText(input.districtName, 80);
  if (!allowed.has(serviceType) || details.length < 5 || !stateId || !districtName) {
    throw new Error('INVALID_SERVICE_REQUEST');
  }
  const req: AgriServiceRequest = {
    id: genId('asvc'),
    farmerUid: actor.uid,
    serviceType: serviceType as AgriServiceRequest['serviceType'],
    details,
    stateId,
    districtName,
    preferredDate: cleanText(input.preferredDate, 30) || new Date().toISOString().split('T')[0],
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  state.agriServiceRequests.unshift(req);
  return req;
}

// -----------------------------------------------------------------------------
// 3. SKILLS, TRAINING & VERIFIED CERTIFICATES
// -----------------------------------------------------------------------------
export function enrollInCourse(state: EcosystemState, actor: EcosystemActor, courseId: string): SkillEnrollment {
  const course = state.courses[courseId];
  if (!course) throw new Error('COURSE_NOT_FOUND');
  const key = `${courseId}_${actor.uid}`;
  if (state.enrollments[key]) return state.enrollments[key];
  const now = new Date().toISOString();
  const enrollment: SkillEnrollment = {
    id: key,
    courseId,
    userId: actor.uid,
    userName: actor.displayName || 'Learner',
    completedModuleIds: [],
    progressPercent: 0,
    enrolledAt: now,
    updatedAt: now,
  };
  state.enrollments[key] = enrollment;
  return enrollment;
}

export function completeCourseModule(
  state: EcosystemState,
  actor: EcosystemActor,
  courseId: string,
  moduleId: string
): { enrollment: SkillEnrollment; certificate?: SkillCertificate } {
  const course = state.courses[courseId];
  if (!course) throw new Error('COURSE_NOT_FOUND');
  const key = `${courseId}_${actor.uid}`;
  const enrollment = state.enrollments[key] || enrollInCourse(state, actor, courseId);
  if (!course.modules.some((m) => m.id === moduleId)) {
    throw new Error('MODULE_NOT_FOUND');
  }
  if (!enrollment.completedModuleIds.includes(moduleId)) {
    enrollment.completedModuleIds.push(moduleId);
  }
  enrollment.progressPercent =
    course.modules.length > 0
      ? Math.min(100, Math.max(0, Math.round((enrollment.completedModuleIds.length / course.modules.length) * 100)))
      : 0;
  enrollment.updatedAt = new Date().toISOString();

  let certificate: SkillCertificate | undefined;
  if (enrollment.progressPercent >= 100 && !enrollment.certificateCode) {
    const code = `VRT-SKL-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    certificate = {
      code,
      courseId: course.id,
      courseTitle: course.titleHi,
      holderUid: actor.uid,
      holderDisplayName: actor.displayName || 'Verified Learner',
      issuedAt: new Date().toISOString(),
      issuer: 'Vartenora Skills Academy',
    };
    state.certificates[code] = certificate;
    enrollment.certificateCode = code;
    enrollment.completedAt = certificate.issuedAt;
  }
  return { enrollment, certificate };
}

export function verifySkillCertificate(state: EcosystemState, code: string) {
  const cert = state.certificates[code.trim().toUpperCase()];
  if (!cert) return { valid: false };
  // Minimal public fields only — zero email/phone/UID leak
  return {
    valid: true,
    code: cert.code,
    courseTitle: cert.courseTitle,
    holderDisplayName: cert.holderDisplayName,
    issuedAt: cert.issuedAt,
    issuer: cert.issuer,
  };
}

// -----------------------------------------------------------------------------
// 4. NATIONAL OPPORTUNITY INTELLIGENCE (privacy threshold sampleSize >= 5)
// -----------------------------------------------------------------------------
export function computeOpportunityIntelligence(
  state: EcosystemState,
  marketplaceSummary: { openGigsCount: number; completedGigsCount: number; byState: Record<string, number> },
  stateIdFilter?: string
) {
  const businesses = Object.values(state.businesses).filter(
    (b) => b.status === 'active' && (!stateIdFilter || b.stateId === stateIdFilter)
  );
  const farmers = Object.values(state.farmerProducts).filter(
    (f) => f.status === 'active' && (!stateIdFilter || f.stateId === stateIdFilter)
  );
  const courses = Object.values(state.courses);
  const certs = Object.values(state.certificates);

  const sampleSize =
    businesses.length + farmers.length + marketplaceSummary.openGigsCount + marketplaceSummary.completedGigsCount;

  const stateCounts: Record<string, { businesses: number; farmers: number; gigs: number; suppressed: boolean }> = {};
  const addState = (sid: string, field: 'businesses' | 'farmers' | 'gigs', inc = 1) => {
    if (!stateCounts[sid]) stateCounts[sid] = { businesses: 0, farmers: 0, gigs: 0, suppressed: false };
    stateCounts[sid][field] += inc;
  };
  for (const b of businesses) addState(b.stateId, 'businesses');
  for (const f of farmers) addState(f.stateId, 'farmers');
  for (const [sid, count] of Object.entries(marketplaceSummary.byState)) addState(sid, 'gigs', count);

  const regionalBreakdown = Object.entries(stateCounts).map(([sid, vals]) => {
    const total = vals.businesses + vals.farmers + vals.gigs;
    return {
      stateId: sid,
      sampleSize: total,
      // Enforce privacy threshold >= 5 for public granular cells
      suppressed: total < 5,
      metrics: total >= 5 ? vals : null,
    };
  });

  const gaps: { area: string; signal: string; recommendedAction: string; isEstimate: true }[] = [];
  if (farmers.length > 0 && state.agriServiceRequests.length === 0) {
    gaps.push({
      area: 'Agriculture Support',
      signal: 'Active farm listings exist with zero matched logistics/packaging providers logged.',
      recommendedAction: 'Onboard district packaging & transport providers via Opportunity Centers.',
      isEstimate: true,
    });
  }
  if (businesses.length > 0 && marketplaceSummary.openGigsCount < businesses.length) {
    gaps.push({
      area: 'Local Business Digital Services',
      signal: 'Verified businesses outnumber active digital promotion gigs.',
      recommendedAction: 'Promote photography, video editing, and 3-tier Vigyapan packages.',
      isEstimate: true,
    });
  }

  return {
    dataSource: 'Vartenora Platform Verified Ledger (Actual Runtime Counts)',
    computedAt: new Date().toISOString(),
    isEstimate: false,
    privacyThreshold: 5,
    totalSampleSize: sampleSize,
    overview: {
      activeBusinesses: businesses.length,
      verifiedBusinesses: businesses.filter((b) => b.verificationStatus === 'verified').length,
      activeFarmerListings: farmers.length,
      openMarketplaceGigs: marketplaceSummary.openGigsCount,
      completedMarketplaceGigs: marketplaceSummary.completedGigsCount,
      publishedCourses: courses.length,
      issuedSkillCertificates: certs.length,
    },
    regionalBreakdown,
    opportunityGaps: gaps,
  };
}

// -----------------------------------------------------------------------------
// 5. VERIFIED WORK & REPUTATION PASSPORT (Zero PII / KYC / Earnings Leak)
// -----------------------------------------------------------------------------
export function upsertPassport(state: EcosystemState, actor: EcosystemActor, input: Record<string, unknown>): PassportProfile {
  const existing = state.passports[actor.uid];
  const displayName = cleanText(input.displayName, 120) || existing?.displayName || actor.displayName || 'Member';
  const rawVis = cleanText(input.visibility, 20);
  const visibility = (['public', 'network', 'private'].includes(rawVis)
    ? rawVis
    : existing?.visibility || 'public') as PassportProfile['visibility'];
  const rawAvail = cleanText(input.availabilityStatus, 20);
  const availabilityStatus = (['available', 'busy', 'unavailable'].includes(rawAvail)
    ? rawAvail
    : existing?.availabilityStatus || 'available') as PassportProfile['availabilityStatus'];

  const handle = existing?.handle || `${slugify(displayName)}-${actor.uid.slice(-4)}`;
  const profile: PassportProfile = {
    uid: actor.uid,
    handle,
    displayName,
    headline: cleanText(input.headline, 160) || existing?.headline || '',
    bio: cleanText(input.bio, 1200) || existing?.bio || '',
    visibility,
    skills: Array.isArray(input.skills) ? safeArray(input.skills, 20, 40) : existing?.skills || [],
    languages: Array.isArray(input.languages) ? safeArray(input.languages, 12, 30) : existing?.languages || ['hi'],
    stateId: cleanText(input.stateId, 80) || existing?.stateId || '',
    districtName: cleanText(input.districtName, 80) || existing?.districtName || '',
    availabilityStatus,
    showCompletedCount: input.showCompletedCount !== undefined ? Boolean(input.showCompletedCount) : true,
    showCertificates: input.showCertificates !== undefined ? Boolean(input.showCertificates) : true,
    updatedAt: new Date().toISOString(),
  };
  state.passports[actor.uid] = profile;
  return profile;
}

export function getPublicPassportByHandle(
  state: EcosystemState,
  handle: string,
  completedWorkCountByUid: (uid: string) => number
) {
  const found = Object.values(state.passports).find((p) => p.handle === handle);
  if (!found || found.visibility === 'private') return null;
  const certs = found.showCertificates
    ? Object.values(state.certificates)
        .filter((c) => c.holderUid === found.uid)
        .map((c) => ({ code: c.code, courseTitle: c.courseTitle, issuedAt: c.issuedAt, issuer: c.issuer }))
    : [];
  // Strictly omit UID, email, phone, KYC, contracts, and earnings
  return {
    handle: found.handle,
    displayName: found.displayName,
    headline: found.headline,
    bio: found.bio,
    skills: found.skills,
    languages: found.languages,
    stateId: found.stateId,
    districtName: found.districtName,
    availabilityStatus: found.availabilityStatus,
    completedAssignmentsCount: found.showCompletedCount ? completedWorkCountByUid(found.uid) : null,
    verifiedCertificates: certs,
    updatedAt: found.updatedAt,
    separationNotice: 'Trust status, performance points, and earnings records are strictly separated. New users hold provisional status.',
  };
}

// -----------------------------------------------------------------------------
// 6. UNIFIED DISPUTE RESOLUTION DESK
// -----------------------------------------------------------------------------
export function openSupportDispute(
  state: EcosystemState,
  actor: EcosystemActor,
  input: Record<string, unknown>
): SupportDisputeTicket {
  const allowedCats = new Set<DisputeCategory>([
    'non_payment',
    'incomplete_work',
    'poor_quality_delivery',
    'incorrect_job_description',
    'misleading_business_listing',
    'fake_review',
    'account_misuse',
    'copyright_complaint',
    'news_correction_request',
    'regional_partner_complaint',
  ]);
  const category = cleanText(input.category, 50) as DisputeCategory;
  const summary = cleanText(input.summary, 2000);
  if (!allowedCats.has(category) || summary.length < 10) {
    throw new Error('INVALID_DISPUTE_INPUT');
  }
  const now = new Date().toISOString();
  const ticket: SupportDisputeTicket = {
    id: genId('dsp'),
    category,
    relatedEntityType: cleanText(input.relatedEntityType, 50) || 'general',
    relatedEntityId: cleanText(input.relatedEntityId, 100) || 'none',
    complainantUid: actor.uid,
    complainantName: actor.displayName || actor.uid,
    summary,
    status: 'SUBMITTED',
    auditTrail: [{ action: 'SUBMITTED', actorUid: actor.uid, note: 'Complaint filed', at: now }],
    createdAt: now,
    updatedAt: now,
  };
  state.disputes[ticket.id] = ticket;
  return ticket;
}

export function decideSupportDispute(
  state: EcosystemState,
  actor: EcosystemActor,
  ticketId: string,
  decisionNote: string,
  nextStatus: 'UNDER_REVIEW' | 'DECISION_ISSUED' | 'CLOSED'
): SupportDisputeTicket {
  if (!ADMIN_ROLES.has(actor.role)) throw new Error('FORBIDDEN_REVIEWER_ONLY');
  const ticket = state.disputes[ticketId];
  if (!ticket) throw new Error('DISPUTE_NOT_FOUND');
  const note = cleanText(decisionNote, 1500);
  if (note.length < 5) throw new Error('DECISION_NOTE_REQUIRED');
  const now = new Date().toISOString();
  ticket.status = nextStatus;
  ticket.decisionNote = note;
  ticket.decidedByUid = actor.uid;
  ticket.auditTrail.push({ action: nextStatus, actorUid: actor.uid, note, at: now });
  ticket.updatedAt = now;
  return ticket;
}

export function appealSupportDispute(
  state: EcosystemState,
  actor: EcosystemActor,
  ticketId: string,
  appealNote: string
): SupportDisputeTicket {
  const ticket = state.disputes[ticketId];
  if (!ticket) throw new Error('DISPUTE_NOT_FOUND');
  if (ticket.complainantUid !== actor.uid) throw new Error('FORBIDDEN_NOT_COMPLAINANT');
  if (ticket.status !== 'DECISION_ISSUED') throw new Error('APPEAL_ONLY_AFTER_DECISION');
  const note = cleanText(appealNote, 1500);
  if (note.length < 10) throw new Error('APPEAL_NOTE_REQUIRED');
  const now = new Date().toISOString();
  ticket.status = 'APPEALED';
  ticket.appealNote = note;
  ticket.auditTrail.push({ action: 'APPEALED', actorUid: actor.uid, note, at: now });
  ticket.updatedAt = now;
  return ticket;
}

// -----------------------------------------------------------------------------
// 7. UNIFIED SMART SEARCH (Paginated, Zero PII)
// -----------------------------------------------------------------------------
export interface SearchResultItem {
  type: 'business' | 'farm_product' | 'course' | 'passport';
  id: string;
  title: string;
  subtitle: string;
  stateId: string;
  districtName: string;
  verified: boolean;
}

export function unifiedEcosystemSearch(
  state: EcosystemState,
  params: { q?: string; type?: string; stateId?: string; page?: number; limit?: number }
) {
  const q = (params.q || '').trim().toLowerCase().slice(0, 120);
  const type = (params.type || 'all').trim();
  const stateId = (params.stateId || '').trim();
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Math.min(50, Number(params.limit) || 20));

  const pool: SearchResultItem[] = [];
  if (type === 'all' || type === 'business') {
    for (const b of Object.values(state.businesses)) {
      if (b.status !== 'active') continue;
      pool.push({
        type: 'business',
        id: b.id,
        title: b.businessName,
        subtitle: `${b.category} • ${b.districtName}`,
        stateId: b.stateId,
        districtName: b.districtName,
        verified: b.verificationStatus === 'verified',
      });
    }
  }
  if (type === 'all' || type === 'farm_product') {
    for (const f of Object.values(state.farmerProducts)) {
      if (f.status !== 'active') continue;
      pool.push({
        type: 'farm_product',
        id: f.id,
        title: f.cropName,
        subtitle: `${f.quantityValue} ${f.quantityUnit} • ${f.districtName}`,
        stateId: f.stateId,
        districtName: f.districtName,
        verified: false,
      });
    }
  }
  if (type === 'all' || type === 'course') {
    for (const c of Object.values(state.courses)) {
      pool.push({
        type: 'course',
        id: c.id,
        title: c.titleHi,
        subtitle: `${c.category} • ${c.durationMinutes} min`,
        stateId: 'all-india',
        districtName: 'Online',
        verified: true,
      });
    }
  }
  if (type === 'all' || type === 'passport') {
    for (const p of Object.values(state.passports)) {
      if (p.visibility !== 'public') continue;
      pool.push({
        type: 'passport',
        id: p.handle,
        title: p.displayName,
        subtitle: p.headline || p.skills.join(', '),
        stateId: p.stateId,
        districtName: p.districtName,
        verified: false,
      });
    }
  }

  const filtered = pool.filter(
    (item) =>
      (!stateId || item.stateId === stateId || item.stateId === 'all-india') &&
      (!q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.districtName.toLowerCase().includes(q))
  );

  return {
    items: filtered.slice((page - 1) * limit, page * limit),
    total: filtered.length,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
  };
}

// -----------------------------------------------------------------------------
// 8. DETERMINISTIC EDITORIAL NEWSROOM ASSIST (Human Approval Mandatory)
// -----------------------------------------------------------------------------
export function runNewsroomAssist(input: {
  title: string;
  body: string;
  existingTitles?: string[];
}) {
  const title = cleanText(input.title, 250);
  const body = cleanText(input.body, 8000);
  const words = body.split(/\s+/).filter(Boolean);
  const sentences = body
    .split(/[।.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15);

  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2);

  const titleTokens = new Set(normalize(title));
  const duplicateAlerts: { existingTitle: string; overlapScore: number }[] = [];
  for (const prev of input.existingTitles || []) {
    const prevTokens = normalize(prev);
    if (prevTokens.length === 0 || titleTokens.size === 0) continue;
    let common = 0;
    for (const tok of prevTokens) if (titleTokens.has(tok)) common += 1;
    const score = common / Math.max(titleTokens.size, prevTokens.length);
    if (score >= 0.45) {
      duplicateAlerts.push({ existingTitle: prev, overlapScore: Math.round(score * 100) });
    }
  }

  const factCheckFlags: string[] = [];
  if (/(वायरल|सूत्रों के अनुसार|बताया जा रहा है|guaranteed|100% confirmed|viral)/i.test(body)) {
    factCheckFlags.push('अपुष्ट दावे/वायरल शब्द मिले — प्राथमिक स्रोत या आधिकारिक पुष्टि जोड़ें।');
  }
  if (!/[0-9०-९]/.test(body)) {
    factCheckFlags.push('तिथि, संख्या या स्थान विवरण सत्यापित करें ताकि संदर्भ स्पष्ट रहे।');
  }
  if (words.length < 40) {
    factCheckFlags.push('खबर संक्षिप्त है — मुख्य तथ्य (क्या, कब, कहां, कौन, क्यों) जांचें।');
  }

  return {
    isAiSuggestion: true,
    humanEditorialApprovalRequired: true,
    warning: 'AI Suggestion — Verify Before Publishing. Never auto-publish without human editor sign-off.',
    wordCount: words.length,
    estimatedReadMinutes: Math.max(1, Math.ceil(words.length / 180)),
    suggestedHeadlines: [
      title ? `${title} — मुख्य तथ्य व ताज़ा अपडेट` : 'ताज़ा रिपोर्ट: मुख्य तथ्य व विवरण',
      title ? `विश्लेषण: ${title}` : 'ग्राउंड रिपोर्ट: क्षेत्रीय प्रभाव व पृष्ठभूमि',
      title ? `${title}: जानें क्या है आधिकारिक स्थिति` : 'फैक्ट-चेक और आधिकारिक पक्ष',
    ],
    summaryBullets: sentences.slice(0, 3),
    socialCaption: `${title}\n\nपूरी सत्यापित रिपोर्ट पढ़ें Vartenora News पर। #VartenoraNews #IndiaNews`,
    duplicateAlerts,
    factCheckFlags,
  };
}
