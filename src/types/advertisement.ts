/**
 * Advertisement TypeScript Models
 * Phase 3.5 — Monetization & Banner Campaigns
 */

export type AdPlacement =
  | 'header_banner'
  | 'sidebar'
  | 'in_article'
  | 'footer'
  | 'popup'
  | 'interstitial';

export type AdType = 'banner' | 'adsense' | 'custom_html' | 'sponsored';

export type AdStatus = 'active' | 'paused' | 'expired' | 'draft';

export const AD_PLACEMENT_LABELS: Record<AdPlacement, { hi: string; en: string }> = {
  header_banner: { hi: 'शीर्ष बैनर (Header)', en: 'Header Banner' },
  sidebar: { hi: 'साइडबार (Sidebar)', en: 'Sidebar' },
  in_article: { hi: 'लेख के अंदर (In Article)', en: 'In Article' },
  footer: { hi: 'पादलेख (Footer)', en: 'Footer' },
  popup: { hi: 'पॉपअप (Popup)', en: 'Popup Modal' },
  interstitial: { hi: 'इंटरस्टिशियल (Interstitial)', en: 'Interstitial' },
};

export interface AdvertisementDocument {
  id: string;
  title: string;
  clientName?: string | null;
  placement: AdPlacement;
  type: AdType;
  status: AdStatus;
  imageUrl?: string | null;
  targetUrl?: string | null;
  adsenseSlotId?: string | null;
  customCode?: string | null;
  impressions: number;
  clicks: number;
  startDate: any;
  endDate: any;
  countryId?: string | null;
  stateId?: string | null; // For geo-targeted advertising
  districtId?: string | null;
  categoryId?: string | null; // For contextual advertising
  createdAt: any;
  updatedAt: any;
}

export interface CreateAdInput {
  title: string;
  clientName?: string | null;
  placement: AdPlacement;
  type: AdType;
  status?: AdStatus;
  imageUrl?: string | null;
  targetUrl?: string | null;
  adsenseSlotId?: string | null;
  customCode?: string | null;
  startDate: any;
  endDate: any;
  countryId?: string | null;
  stateId?: string | null;
  districtId?: string | null;
  categoryId?: string | null;
}

export interface UpdateAdInput {
  title?: string;
  clientName?: string | null;
  placement?: AdPlacement;
  type?: AdType;
  status?: AdStatus;
  imageUrl?: string | null;
  targetUrl?: string | null;
  adsenseSlotId?: string | null;
  customCode?: string | null;
  startDate?: any;
  endDate?: any;
  countryId?: string | null;
  stateId?: string | null;
  districtId?: string | null;
  categoryId?: string | null;
}

export interface AdQueryFilter {
  placement?: AdPlacement;
  type?: AdType;
  status?: AdStatus;
  stateId?: string;
  districtId?: string;
  categoryId?: string;
}
