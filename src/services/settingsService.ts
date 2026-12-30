/**
 * Firestore Website Settings Service
 * Phase 3.5 — Portal Configuration & Control
 */

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from './firestoreCollections';
import {
  WebsiteSettingsDocument,
  GeneralSettings,
  SeoSettings,
  ContactSettings,
  SocialSettings,
  MonetizationSettings,
  EditorialSettings,
} from '../types/settings';

const LOCAL_SETTINGS_KEY = 'vartenora_cached_settings';

export const DEFAULT_GENERAL_SETTINGS: GeneralSettings = {
  portalName: 'Vartenora News (वार्तेनोरा न्यूज़)',
  portalTagline: 'सत्य, निष्पक्ष और सटीक पत्रकारिता',
  copyrightText: '© 2026 Vartenora News Media Network. सर्वाधिकार सुरक्षित।',
  defaultLanguage: 'hi',
  maintenanceMode: false,
  breakingNewsEnabled: true,
};

export const DEFAULT_SEO_SETTINGS: SeoSettings = {
  defaultMetaTitle: 'Vartenora News | भारत का विश्वसनीय हिंदी न्यूज़ पोर्टल',
  defaultMetaDescription:
    'देश, विदेश, राज्य, राजनीति, व्यापार और स्थानीय जिलों की ताज़ा और ब्रेकिंग खबरें।',
  defaultKeywords: ['हिंदी न्यूज़', 'ब्रेकिंग न्यूज़', 'ताजा खबरें', 'Vartenora', 'India News'],
  twitterCardType: 'summary_large_image',
  twitterHandle: '@vartenoranews',
};

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  email: 'editor@vartenora.com',
  phone: '+91-11-2345-6789',
  grievanceOfficerName: 'शिकायत निवारण अधिकारी',
  grievanceOfficerEmail: 'grievance@vartenora.com',
  officeAddress: 'प्रेस एवेन्यू, नई दिल्ली - 110001',
  editorialBoard: 'Vartenora Editorial Trust',
};

export const DEFAULT_EDITORIAL_SETTINGS: EditorialSettings = {
  autoApproveReporters: false,
  allowPublicComments: true,
  moderateAllComments: true,
  factCheckThreshold: 80,
};

const getLocalSettings = (): Record<string, any> => {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalSettingDoc = (sectionId: string, data: any): void => {
  try {
    const all = getLocalSettings();
    all[sectionId] = data;
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache settings locally:', e);
  }
};

export const getSettingsSection = async <T>(
  sectionId: 'general' | 'seo' | 'contact' | 'social' | 'monetization' | 'editorial',
  defaults: T
): Promise<T> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.SETTINGS, sectionId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        saveLocalSettingDoc(sectionId, data);
        return { ...defaults, ...data };
      }
    } catch (e) {
      console.warn(`Error getting ${sectionId} settings from Firestore:`, e);
    }
  }

  const cached = getLocalSettings()[sectionId];
  return cached ? { ...defaults, ...cached } : defaults;
};

export const updateSettingsSection = async <T extends Record<string, any>>(
  sectionId: 'general' | 'seo' | 'contact' | 'social' | 'monetization' | 'editorial',
  data: T,
  updatedBy?: string
): Promise<T> => {
  const payload = {
    ...data,
    updatedAt: serverTimestamp(),
    updatedBy: updatedBy || null,
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.SETTINGS, sectionId);
    await setDoc(docRef, payload, { merge: true });
  }

  saveLocalSettingDoc(sectionId, { ...data, updatedAt: Date.now(), updatedBy });
  return data;
};
