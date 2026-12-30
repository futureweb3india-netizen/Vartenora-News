export type NewsCategory =
  | 'national'
  | 'politics'
  | 'state'
  | 'district'
  | 'business'
  | 'markets'
  | 'world'
  | 'sports'
  | 'entertainment'
  | 'technology'
  | 'editorial'
  | 'fact-check';

export type StateId =
  | 'madhya-pradesh'
  | 'uttar-pradesh'
  | 'bihar'
  | 'rajasthan'
  | 'delhi'
  | 'maharashtra'
  | 'gujarat'
  | 'chhattisgarh';

export interface LocationTag {
  state: string;
  stateId: StateId;
  district?: string;
  taluka?: string;
}

export interface Author {
  id: string;
  name: string;
  role: string;
  avatar: string;
  badge?: string;
  verified?: boolean;
}

export interface ArticleFactCheck {
  claim: string;
  claimant: string;
  verdict: 'TRUE' | 'FALSE' | 'MISLEADING' | 'EXAGGERATED' | 'VERIFIED' | 'UNVERIFIED';
  explanation: string;
  verificationSource: string;
  verifiedBy: string;
}

export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  summary: string;
  content: string[];
  category: NewsCategory;
  categoryLabelHi: string;
  imageUrl: string;
  imageCaption?: string;
  imagePhotographer?: string;
  location?: LocationTag;
  author: Author;
  publishedAt: string;
  updatedAt?: string;
  readTimeMinutes: number;
  isBreaking?: boolean;
  isLead?: boolean;
  isTrending?: boolean;
  isEditorPick?: boolean;
  isPremium?: boolean;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  factCheck?: ArticleFactCheck;
  tags: string[];
  audioNarratorUrl?: string;
  audioDurationSeconds?: number;
  videoUrl?: string;
  isFactCheckReport?: boolean;
}

export interface PhotoStory {
  id: string;
  title: string;
  caption: string;
  photographer: string;
  publishedAt: string;
  images: {
    url: string;
    caption: string;
  }[];
  category: string;
}

export interface VideoBulletin {
  id: string;
  title: string;
  duration: string;
  thumbnailUrl: string;
  videoUrl: string;
  anchorName: string;
  views: number;
  publishedAt: string;
  category: string;
}

export interface LiveBreakingAlert {
  id: string;
  title: string;
  timestamp: string;
  urgentLevel: 'high' | 'medium';
  url?: string;
  category: string;
}

// --------------------------------------------------------------------------
// Scalable Firestore News Architecture (Phase 3.5)
// --------------------------------------------------------------------------

export type NewsStatus =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'published'
  | 'scheduled'
  | 'archived';

export const NEWS_STATUS_LABELS: Record<NewsStatus, { hi: string; en: string }> = {
  draft: { hi: 'प्रारूप (ड्राफ्ट)', en: 'Draft' },
  pending: { hi: 'संपादकीय समीक्षाधीन', en: 'Pending Review' },
  approved: { hi: 'स्वीकृत (Approved)', en: 'Approved' },
  rejected: { hi: 'अस्वीकृत (Rejected)', en: 'Rejected' },
  published: { hi: 'प्रकाशित (Live)', en: 'Published' },
  scheduled: { hi: 'अनुसूचित (Scheduled)', en: 'Scheduled' },
  archived: { hi: 'संग्रहीत (Archived)', en: 'Archived' },
};

/**
 * Primary Firestore document interface for 'news' collection
 */
export interface NewsDocument {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  content: string;
  categoryId: string;
  subcategoryId?: string | null;
  countryId: string;
  stateId?: string | null;
  districtId?: string | null;
  talukaId?: string | null;
  cityId?: string | null;
  villageId?: string | null;
  authorId: string;
  authorName: string;
  authorRole?: string | null;
  featuredImage: string;
  gallery?: string[];
  videoUrl?: string | null;
  tags: string[];
  source?: string | null;
  status: NewsStatus;
  isBreaking: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  views: number;
  likes: number;
  commentsCount: number;
  createdAt: any;
  updatedAt: any;
  publishedAt: any | null;
  scheduledAt?: any | null;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  rejectionReason?: string | null;
  approvedBy?: string | null;
  approvedAt?: any | null;
}

export interface CreateNewsInput {
  title: string;
  slug?: string;
  shortDescription: string;
  content: string;
  categoryId: string;
  subcategoryId?: string | null;
  countryId?: string;
  stateId?: string | null;
  districtId?: string | null;
  talukaId?: string | null;
  cityId?: string | null;
  villageId?: string | null;
  authorId: string;
  authorName: string;
  authorRole?: string | null;
  featuredImage: string;
  gallery?: string[];
  videoUrl?: string | null;
  tags?: string[];
  source?: string | null;
  status?: NewsStatus;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isTrending?: boolean;
  scheduledAt?: any | null;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
}

export interface UpdateNewsInput {
  title?: string;
  slug?: string;
  shortDescription?: string;
  content?: string;
  categoryId?: string;
  subcategoryId?: string | null;
  countryId?: string;
  stateId?: string | null;
  districtId?: string | null;
  talukaId?: string | null;
  cityId?: string | null;
  villageId?: string | null;
  featuredImage?: string;
  gallery?: string[];
  videoUrl?: string | null;
  tags?: string[];
  source?: string | null;
  status?: NewsStatus;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isTrending?: boolean;
  views?: number;
  likes?: number;
  commentsCount?: number;
  scheduledAt?: any | null;
  publishedAt?: any | null;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  rejectionReason?: string | null;
  approvedBy?: string | null;
  approvedAt?: any | null;
}

export interface NewsQueryFilter {
  status?: NewsStatus | NewsStatus[];
  categoryId?: string;
  subcategoryId?: string;
  countryId?: string;
  stateId?: string;
  districtId?: string;
  talukaId?: string;
  cityId?: string;
  villageId?: string;
  authorId?: string;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isTrending?: boolean;
  tag?: string;
}

export interface NewsPaginationOptions {
  limitCount?: number;
  orderByField?: 'createdAt' | 'publishedAt' | 'views' | 'likes' | 'title';
  orderDirection?: 'asc' | 'desc';
  startAfterDoc?: any;
}

export interface NewsQueryResult {
  items: NewsDocument[];
  lastDoc: any | null;
  hasMore: boolean;
  totalCount?: number;
}
