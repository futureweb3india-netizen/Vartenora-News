/**
 * Website Settings TypeScript Models
 * Phase 3.5 — Global Portal Configuration
 */

export interface GeneralSettings {
  portalName: string;
  portalTagline: string;
  logoUrl?: string;
  faviconUrl?: string;
  copyrightText: string;
  defaultLanguage: 'hi' | 'en';
  maintenanceMode: boolean;
  breakingNewsEnabled: boolean;
}

export interface SeoSettings {
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  defaultKeywords: string[];
  ogImageUrl?: string;
  twitterCardType: 'summary' | 'summary_large_image';
  twitterHandle?: string;
  googleSiteVerification?: string;
  robotsTxtCustom?: string;
}

export interface ContactSettings {
  email: string;
  phone: string;
  grievanceOfficerName: string;
  grievanceOfficerEmail: string;
  officeAddress: string;
  editorialBoard: string;
}

export interface SocialSettings {
  facebook?: string;
  twitter?: string;
  youtube?: string;
  instagram?: string;
  telegram?: string;
  whatsappChannel?: string;
}

export interface MonetizationSettings {
  adsenseEnabled: boolean;
  adsensePublisherId: string;
  headerAdSlotId?: string;
  inArticleAdSlotId?: string;
  sidebarAdSlotId?: string;
  footerAdSlotId?: string;
}

export interface EditorialSettings {
  autoApproveReporters: boolean;
  allowPublicComments: boolean;
  moderateAllComments: boolean;
  factCheckThreshold: number;
}

export interface WebsiteSettingsDocument {
  id: string; // Document ID (e.g. 'general', 'seo', 'contact', 'social', 'monetization', 'editorial', or 'master')
  general?: GeneralSettings;
  seo?: SeoSettings;
  contact?: ContactSettings;
  social?: SocialSettings;
  monetization?: MonetizationSettings;
  editorial?: EditorialSettings;
  updatedAt: any;
  updatedBy?: string | null;
}
