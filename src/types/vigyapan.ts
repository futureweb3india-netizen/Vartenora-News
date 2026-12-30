import { UserRole } from './user';

export type ClassifiedCategory =
  | 'property'
  | 'jobs'
  | 'vehicles'
  | 'education'
  | 'business'
  | 'matrimonial'
  | 'healthcare'
  | 'legal_tender'
  | 'electronics'
  | 'public_notice';

/** Three dynamic ad tiers supported across every classified category */
export type VigyapanAdFormat = 'text' | 'image_text' | 'video_text';

export interface VigyapanAdFormatMeta {
  id: VigyapanAdFormat;
  labelHi: string;
  labelEn: string;
  shortTagHi: string;
  descriptionHi: string;
  defaultDailyAddon: number;
  featuresHi: string[];
  aspectHint: string;
}

export const VIGYAPAN_AD_FORMATS: VigyapanAdFormatMeta[] = [
  {
    id: 'text',
    labelHi: 'टेक्स्ट क्लासीफाइड',
    labelEn: 'Text Classified',
    shortTagHi: 'टेक्स्ट',
    descriptionHi: 'सटीक, किफ़ायती और तुरंत पढ़ने योग्य लिखित विज्ञापन सूची।',
    defaultDailyAddon: 0,
    featuresHi: [
      'शीर्षक, विवरण और मूल्य/ऑफर',
      'सीधा कॉल व WhatsApp संपर्क बटन',
      'श्रेणी व जिला फ़िल्टर में शामिल',
    ],
    aspectHint: 'Compact Text Card',
  },
  {
    id: 'image_text',
    labelHi: 'इमेज + टेक्स्ट डिस्प्ले',
    labelEn: 'Image + Text Display',
    shortTagHi: 'इमेज + टेक्स्ट',
    descriptionHi: 'बड़ी फ़ोटो या पोस्टर के साथ विस्तृत विवरण और आकर्षक प्रस्तुति।',
    defaultDailyAddon: 250,
    featuresHi: [
      '16:9 उच्च-गुणवत्ता इमेज / पोस्टर प्रदर्शन',
      'शीर्षक, मुख्य टेक्स्ट और कस्टम CTA बटन',
      'टेक्स्ट विज्ञापन से बड़ा डिस्प्ले आकार',
    ],
    aspectHint: '16:9 Image + Text Card',
  },
  {
    id: 'video_text',
    labelHi: 'वीडियो + टेक्स्ट स्पॉटलाइट',
    labelEn: 'Video + Text Spotlight',
    shortTagHi: 'वीडियो + टेक्स्ट',
    descriptionHi: 'चलते हुए वीडियो (YouTube / MP4) और टेक्स्ट के साथ अधिकतम ध्यान खींचने वाला स्पॉटलाइट विज्ञापन।',
    defaultDailyAddon: 600,
    featuresHi: [
      'इंटरेक्टिव वीडियो प्लेयर व पोस्टर थंबनेल',
      'वीडियो के साथ हेडलाइन, हाइलाइट्स और टेक्स्ट',
      'सूची में स्पॉटलाइट प्राथमिकता एवं कॉल/WhatsApp CTA',
    ],
    aspectHint: '16:9 Video Spotlight + Text',
  },
];

export const VIGYAPAN_FORMAT_MAP: Record<VigyapanAdFormat, VigyapanAdFormatMeta> =
  VIGYAPAN_AD_FORMATS.reduce((acc, f) => {
    acc[f.id] = f;
    return acc;
  }, {} as Record<VigyapanAdFormat, VigyapanAdFormatMeta>);

export type VigyapanPlacement =
  | 'classified_only'
  | 'header_banner'
  | 'sidebar'
  | 'in_article'
  | 'footer'
  | 'homepage_spotlight';

export type VigyapanApprovalStatus =
  | 'pending_review'
  | 'endorsed'
  | 'approved'
  | 'revision_requested'
  | 'rejected'
  | 'paused'
  | 'closed'
  | 'expired';

export type CommissionPayoutStatus = 'pending_approval' | 'payable' | 'paid' | 'held';

export type PaymentCollectionStatus = 'unpaid' | 'advance_paid' | 'paid_verified';

export interface VigyapanCategoryMeta {
  id: ClassifiedCategory;
  labelHi: string;
  labelEn: string;
  shortDesc: string;
  baseSurchargePct: number;
}

export const VIGYAPAN_CATEGORIES: VigyapanCategoryMeta[] = [
  { id: 'jobs', labelHi: 'नौकरी व भर्ती', labelEn: 'Jobs & Careers', shortDesc: 'स्थानीय व निजी रोजगार अवसर', baseSurchargePct: 0 },
  { id: 'business', labelHi: 'व्यापार व सेवाएं', labelEn: 'Business & Services', shortDesc: 'शोरूम, डीलरशिप, B2B ऑफर', baseSurchargePct: 10 },
  { id: 'education', labelHi: 'शिक्षा व कोचिंग', labelEn: 'Education', shortDesc: 'स्कूल, कॉलेज, प्रतियोगी कोचिंग', baseSurchargePct: 5 },
  { id: 'vehicles', labelHi: 'वाहन व ऑटो', labelEn: 'Vehicles', shortDesc: 'कार, बाइक, ट्रैक्टर, कमर्शियल', baseSurchargePct: 10 },
  { id: 'healthcare', labelHi: 'स्वास्थ्य व क्लिनिक', labelEn: 'Healthcare', shortDesc: 'अस्पताल, लैब, डॉक्टर परामर्श', baseSurchargePct: 5 },
  { id: 'property', labelHi: 'प्रॉपर्टी व रियल एस्टेट', labelEn: 'Property', shortDesc: 'प्लॉट, फ्लैट, दुकान, किराया', baseSurchargePct: 15 },
  { id: 'electronics', labelHi: 'इलेक्ट्रॉनिक्स व उपकरण', labelEn: 'Electronics', shortDesc: 'मोबाइल, सोलर, मशीनरी', baseSurchargePct: 5 },
  { id: 'matrimonial', labelHi: 'वैवाहिक विज्ञापन', labelEn: 'Matrimonial', shortDesc: 'सत्यापित वर-वधु परिचय', baseSurchargePct: 0 },
  { id: 'legal_tender', labelHi: 'निविदा व विधिक सूचना', labelEn: 'Tenders & Legal', shortDesc: 'सरकारी/निजी टेंडर व नोटिस', baseSurchargePct: 20 },
  { id: 'public_notice', labelHi: 'जनसूचना व शुभकामनाएं', labelEn: 'Public Notice', shortDesc: 'सार्वजनिक घोषणा, आयोजन व बधाई', baseSurchargePct: 0 },
];

export interface VigyapanPlacementMeta {
  id: VigyapanPlacement;
  labelHi: string;
  labelEn: string;
  dimensions: string;
  locationNote: string;
}

export const VIGYAPAN_PLACEMENTS: VigyapanPlacementMeta[] = [
  { id: 'classified_only', labelHi: 'क्लासीफाइड पृष्ठ', labelEn: 'Classifieds Directory', dimensions: 'Card Listing', locationNote: 'समर्पित विज्ञापन व क्लासीफाइड पृष्ठ' },
  { id: 'homepage_spotlight', labelHi: 'होमपेज स्पॉटलाइट', labelEn: 'Homepage Spotlight', dimensions: 'Featured Card', locationNote: 'होमपेज क्लासीफाइड विशेष खंड' },
  { id: 'sidebar', labelHi: 'साइडबार बॉक्स', labelEn: 'Sidebar Box', dimensions: '300 × 250', locationNote: 'खबरों के दाएँ साइडबार में' },
  { id: 'in_article', labelHi: 'खबर के बीच', labelEn: 'In-Article Native', dimensions: 'Responsive Wide', locationNote: 'समाचार लेख व फ़ीड के मध्य' },
  { id: 'header_banner', labelHi: 'शीर्ष हेडर बैनर', labelEn: 'Header Banner', dimensions: '728 × 90 / Responsive', locationNote: 'हर पेज के सबसे ऊपर मुख्य पट्टी' },
  { id: 'footer', labelHi: 'पादलेख बैनर', labelEn: 'Footer Banner', dimensions: '970 × 90', locationNote: 'पोर्टल के निचले भाग में' },
];

export interface VigyapanRateCard {
  dailyRates: Record<VigyapanPlacement, number>;
  /** Extra daily rate added on top of placement rate for each ad format */
  formatAddonDaily: Record<VigyapanAdFormat, number>;
  featuredAddonDaily: number;
  gstPct: number;
  commissionPctByRole: Record<UserRole, number>;
  updatedBy: string;
  updatedAt: string;
}

export interface VigyapanEndorsement {
  byUid: string;
  byName: string;
  byRole: UserRole;
  note: string;
  at: string;
}

export interface VigyapanPricingSnapshot {
  adFormat?: VigyapanAdFormat;
  dailyRate: number;
  formatDailyAddon?: number;
  durationDays: number;
  categorySurchargePct: number;
  categorySurchargeAmount?: number;
  formatAddonAmount?: number;
  featuredAddonAmount: number;
  baseAmount: number;
  gstPct: number;
  gstAmount: number;
  grossTotal: number;
  commissionRatePct: number;
  commissionAmount: number;
  netPortalRevenue: number;
}

export interface VigyapanCampaign {
  id: string;
  referenceCode: string;
  title: string;
  description: string;
  category: ClassifiedCategory;
  placement: VigyapanPlacement;
  adFormat: VigyapanAdFormat;
  isFeatured: boolean;

  // Advertiser Info
  advertiserName: string;
  advertiserPhone: string;
  advertiserEmail?: string;
  advertiserWhatsapp?: string;
  targetUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  videoPosterUrl?: string;
  videoDurationLabel?: string;
  ctaLabel?: string;
  highlights?: string[];
  priceDisplay?: string; // e.g. "₹24 लाख" or "₹18,000/माह"

  // Geo Target
  geoScope: 'national' | 'state' | 'district';
  stateId?: string;
  districtName?: string;
  blockName?: string;

  // Schedule
  durationDays: number;
  startDate: string;
  endDate: string;

  // Pricing & Freelancer Commission
  pricing: VigyapanPricingSnapshot;
  paymentStatus: PaymentCollectionStatus;
  paymentRef?: string;
  commissionPayoutStatus: CommissionPayoutStatus;
  commissionPaidRef?: string;
  commissionPaidAt?: string;

  // Submitter & Hierarchical Approval
  submittedByUid: string;
  submittedByName: string;
  submittedByEmail: string;
  submittedByRole: UserRole;
  submittedAt: string;

  status: VigyapanApprovalStatus;
  factVerified: boolean;
  complianceChecked: boolean;
  endorsements: VigyapanEndorsement[];

  approvedByUid?: string;
  approvedByName?: string;
  approvedByRole?: UserRole;
  approvedAt?: string;
  reviewNote?: string;

  // Metrics
  impressions: number;
  clicks: number;
  inquiries: number;

  // Replacement & Edit Audit Lineage
  replacedFromId?: string;
  replacedFromRef?: string;
  replacedById?: string;
  replacedByRef?: string;
  closedAt?: string;
  closedByName?: string;
  closedReason?: string;
  updatedByUid?: string;
  updatedByName?: string;
  updatedByRole?: UserRole;
  editCount?: number;

  updatedAt: string;
}

/** Validates image/link URLs safely (blocks javascript:, vbscript:, unsafe data:) */
export function sanitizeMediaUrl(raw?: string | null, allowDataImage = false): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export type ParsedVideoSource =
  | { kind: 'youtube'; embedUrl: string }
  | { kind: 'vimeo'; embedUrl: string }
  | { kind: 'direct'; src: string }
  | { kind: 'reel' };

/** Safely classifies video URLs into YouTube/Vimeo embed, direct video file, or built-in reel preview */
export function parseVideoSource(raw?: string | null): ParsedVideoSource {
  const safe = raw?.trim() || '';
  if (!safe || safe === 'editorial_reel') {
    return { kind: 'reel' };
  }
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { kind: 'reel' };
    }
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      if (/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
        return { kind: 'youtube', embedUrl: `https://www.youtube.com/embed/${id}?rel=0&autoplay=1` };
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{6,20}$/.test(v)) {
        return { kind: 'youtube', embedUrl: `https://www.youtube.com/embed/${v}?rel=0&autoplay=1` };
      }
      const match = parsed.pathname.match(/^\/(?:embed|shorts)\/([A-Za-z0-9_-]{6,20})/);
      if (match) {
        return { kind: 'youtube', embedUrl: `https://www.youtube.com/embed/${match[1]}?rel=0&autoplay=1` };
      }
    }
    if (host === 'vimeo.com') {
      const id = parsed.pathname.slice(1).split('/')[0];
      if (/^\d{5,15}$/.test(id)) {
        return { kind: 'vimeo', embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1` };
      }
    }
    if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(parsed.pathname)) {
      return { kind: 'direct', src: parsed.toString() };
    }
  } catch {
    return { kind: 'reel' };
  }
  return { kind: 'reel' };
}

export const ROLE_LEVEL_MAP: Record<UserRole, number> = {
  user: 10,
  reporter: 30,
  correspondent: 40,
  editor: 60,
  admin: 80,
  super_admin: 100,
};

export function canApproveVigyapan(
  approverRole: UserRole | undefined | null,
  submitterRole: UserRole
): boolean {
  if (!approverRole) return false;
  if (approverRole === 'super_admin') return true;
  if (approverRole === 'admin') return ROLE_LEVEL_MAP[approverRole] >= ROLE_LEVEL_MAP[submitterRole] && submitterRole !== 'super_admin';
  if (approverRole === 'editor') return ROLE_LEVEL_MAP[submitterRole] < ROLE_LEVEL_MAP.editor;
  if (approverRole === 'correspondent') return submitterRole === 'reporter' || submitterRole === 'user';
  return false;
}

export function isVigyapanExpired(
  campaign: Pick<VigyapanCampaign, 'endDate'>,
  nowMs: number = Date.now()
): boolean {
  const end = new Date(campaign.endDate).getTime();
  return Number.isFinite(end) && end < nowMs;
}

export function isVigyapanLive(
  campaign: Pick<VigyapanCampaign, 'status' | 'endDate'>,
  nowMs: number = Date.now()
): boolean {
  return campaign.status === 'approved' && !isVigyapanExpired(campaign, nowMs);
}

export function getEffectiveVigyapanStatus(
  campaign: Pick<VigyapanCampaign, 'status' | 'endDate'>,
  nowMs: number = Date.now()
): VigyapanApprovalStatus {
  if (campaign.status === 'approved' && isVigyapanExpired(campaign, nowMs)) {
    return 'expired';
  }
  return campaign.status;
}

export function getRemainingDays(
  campaign: Pick<VigyapanCampaign, 'endDate'>,
  nowMs: number = Date.now()
): number {
  const end = new Date(campaign.endDate).getTime();
  if (!Number.isFinite(end)) return 0;
  return Math.max(0, Math.ceil((end - nowMs) / 86400000));
}

export function canManageVigyapan(
  campaign: Pick<VigyapanCampaign, 'submittedByUid' | 'submittedByEmail' | 'submittedByRole'>,
  actor: { uid?: string | null; email?: string | null; role?: UserRole | null }
): boolean {
  if (!actor || (!actor.role && !actor.uid && !actor.email)) return false;
  if (actor.role === 'super_admin') return true;
  if (actor.role === 'admin' && campaign.submittedByRole !== 'super_admin') return true;
  if (actor.uid && campaign.submittedByUid && actor.uid === campaign.submittedByUid) {
    return true;
  }
  if (
    actor.email &&
    campaign.submittedByEmail &&
    actor.email.trim().toLowerCase() === campaign.submittedByEmail.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

export function canEndorseVigyapan(
  reviewerRole: UserRole | undefined | null,
  submitterRole: UserRole
): boolean {
  if (!reviewerRole) return false;
  return ROLE_LEVEL_MAP[reviewerRole] > ROLE_LEVEL_MAP[submitterRole];
}

export function getNextApproverLabel(submitterRole: UserRole): string {
  switch (submitterRole) {
    case 'user':
    case 'reporter':
      return 'ब्यूरो प्रमुख / मुख्य संपादक / व्यवस्थापक';
    case 'correspondent':
      return 'मुख्य संपादक / व्यवस्थापक / सुपर एडमिन';
    case 'editor':
      return 'व्यवस्थापक / सुपर एडमिन';
    case 'admin':
      return 'सुपर एडमिन';
    default:
      return 'सुपर एडमिन';
  }
}

export const STATUS_DISPLAY: Record<
  VigyapanApprovalStatus,
  { labelHi: string; labelEn: string; textClass: string; bgClass: string; borderClass: string }
> = {
  pending_review: {
    labelHi: 'अनुमोदन लंबित',
    labelEn: 'Pending Review',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
  },
  endorsed: {
    labelHi: 'ब्यूरो समर्थित (अंतिम प्रतीक्षा)',
    labelEn: 'Endorsed',
    textClass: 'text-indigo-800',
    bgClass: 'bg-indigo-50',
    borderClass: 'border-indigo-200',
  },
  approved: {
    labelHi: 'स्वीकृत एवं लाइव',
    labelEn: 'Approved & Live',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
  },
  revision_requested: {
    labelHi: 'संशोधन आवश्यक',
    labelEn: 'Revision Needed',
    textClass: 'text-orange-800',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
  },
  rejected: {
    labelHi: 'अस्वीकृत',
    labelEn: 'Rejected',
    textClass: 'text-rose-800',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
  },
  paused: {
    labelHi: 'रोका गया',
    labelEn: 'Paused',
    textClass: 'text-slate-700',
    bgClass: 'bg-slate-100',
    borderClass: 'border-slate-300',
  },
  closed: {
    labelHi: 'बंद किया गया',
    labelEn: 'Closed',
    textClass: 'text-rose-800',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
  },
  expired: {
    labelHi: 'अवधि समाप्त',
    labelEn: 'Expired',
    textClass: 'text-slate-500',
    bgClass: 'bg-slate-50',
    borderClass: 'border-slate-200',
  },
};

export const PAYOUT_DISPLAY: Record<CommissionPayoutStatus, { labelHi: string; textClass: string }> = {
  pending_approval: { labelHi: 'मंजूरी लंबित', textClass: 'text-slate-500' },
  payable: { labelHi: 'देय (Payable)', textClass: 'text-amber-700' },
  paid: { labelHi: 'भुगतान पूर्ण', textClass: 'text-emerald-700' },
  held: { labelHi: 'समीक्षा में', textClass: 'text-rose-700' },
};
