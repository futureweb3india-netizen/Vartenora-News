export type EntrepreneurTab =
  | 'overview'
  | 'territory'
  | 'issues'
  | 'wishes'
  | 'jobs'
  | 'playbook'
  | 'performance';

export interface PartnerStudio {
  studioId: string;
  studioName: string;
  ownerName: string;
  phone: string;
  stateId: string;
  district: string;
  blockOrPanchayat: string;
  territoryLevel: 'panchayat' | 'block' | 'district';
  focusArea: string;
  joinedAt: string;
  storyTarget: number;
  adTarget: number;
  wishTarget: number;
}

export type CivicIssueCategory =
  | 'सड़क एवं परिवहन'
  | 'पेयजल एवं नल-जल'
  | 'बिजली एवं स्ट्रीट लाइट'
  | 'स्वास्थ्य एवं अस्पताल'
  | 'स्कूल एवं शिक्षा'
  | 'राशन एवं सरकारी योजना'
  | 'कृषि एवं सिंचाई'
  | 'सफाई एवं जल-निकासी';

export type CivicIssueStatus = 'reported' | 'verified' | 'escalated' | 'resolved';

export interface CivicIssue {
  id: string;
  title: string;
  category: CivicIssueCategory;
  stateId: string;
  district: string;
  gramPanchayat: string;
  description: string;
  reporterName: string;
  urgency: 'normal' | 'urgent';
  status: CivicIssueStatus;
  supportCount: number;
  supportedByUser?: boolean;
  createdAt: string;
  resolutionNote?: string;
}

export type WishAdType = 'wish' | 'festival' | 'ad' | 'opening' | 'tribute' | 'notice';

export interface WishAndAdItem {
  id: string;
  type: WishAdType;
  title: string;
  message: string;
  sponsorName: string;
  contactPhone?: string;
  stateId: string;
  district: string;
  gramPanchayat: string;
  packageAmount: number;
  partnerCommissionRate: number;
  partnerCommissionAmount: number;
  bookedByPartner?: string;
  createdAt: string;
}

export interface LocalJobGig {
  id: string;
  kind: 'media-gig' | 'local-job';
  title: string;
  organization: string;
  stateId: string;
  district: string;
  locationDetail: string;
  compensation: string;
  schedule: string;
  description: string;
  contactInfo: string;
  applicantsCount: number;
  applied?: boolean;
  postedAt: string;
}

export interface RevenueStream {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  shareLabel: string;
  typicalMonthly: string;
  howItWorks: string;
  example: string;
  targetTab: EntrepreneurTab;
}

export interface EntrepreneurCaseStudy {
  id: string;
  name: string;
  roleTitle: string;
  location: string;
  timeframe: string;
  monthlyIncome: string;
  beforeText: string;
  actionText: string;
  outcomeText: string;
  image?: string;
}
