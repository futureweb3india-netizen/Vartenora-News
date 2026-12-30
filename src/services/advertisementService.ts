/**
 * Firestore Advertisement Service
 * Phase 3.5 — Monetization & Banner Campaigns
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from './firestoreCollections';
import {
  AdvertisementDocument,
  CreateAdInput,
  UpdateAdInput,
  AdQueryFilter,
} from '../types/advertisement';

const LOCAL_ADS_KEY = 'vartenora_cached_advertisements';

const getLocalAds = (): Record<string, AdvertisementDocument> => {
  try {
    const raw = localStorage.getItem(LOCAL_ADS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalAd = (ad: AdvertisementDocument): void => {
  try {
    const all = getLocalAds();
    all[ad.id] = ad;
    localStorage.setItem(LOCAL_ADS_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache ad locally:', e);
  }
};

export const createAd = async (input: CreateAdInput): Promise<AdvertisementDocument> => {
  const id = `ad_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const adData: Omit<AdvertisementDocument, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id,
    title: input.title,
    clientName: input.clientName || null,
    placement: input.placement,
    type: input.type,
    status: input.status || 'active',
    imageUrl: input.imageUrl || null,
    targetUrl: input.targetUrl || null,
    adsenseSlotId: input.adsenseSlotId || null,
    customCode: input.customCode || null,
    impressions: 0,
    clicks: 0,
    startDate: input.startDate,
    endDate: input.endDate,
    countryId: input.countryId || null,
    stateId: input.stateId || null,
    districtId: input.districtId || null,
    categoryId: input.categoryId || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.ADVERTISEMENTS, id);
    await setDoc(docRef, adData);
  }

  const local: AdvertisementDocument = {
    ...adData,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  saveLocalAd(local);
  return local;
};

export const getAds = async (filter?: AdQueryFilter): Promise<AdvertisementDocument[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.ADVERTISEMENTS);
      const constraints: any[] = [];
      if (filter?.status) constraints.push(where('status', '==', filter.status));
      if (filter?.placement) constraints.push(where('placement', '==', filter.placement));
      if (filter?.type) constraints.push(where('type', '==', filter.type));
      if (filter?.stateId) constraints.push(where('stateId', '==', filter.stateId));
      if (filter?.categoryId) constraints.push(where('categoryId', '==', filter.categoryId));

      constraints.push(orderBy('createdAt', 'desc'));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: AdvertisementDocument[] = [];
      snap.forEach((d) => list.push(d.data() as AdvertisementDocument));
      return list;
    } catch (e) {
      console.warn('Error fetching ads from Firestore:', e);
    }
  }

  let local = Object.values(getLocalAds());
  if (filter?.status) local = local.filter((a) => a.status === filter.status);
  if (filter?.placement) local = local.filter((a) => a.placement === filter.placement);
  if (filter?.type) local = local.filter((a) => a.type === filter.type);
  if (filter?.stateId) local = local.filter((a) => !a.stateId || a.stateId === filter.stateId);
  if (filter?.categoryId) local = local.filter((a) => !a.categoryId || a.categoryId === filter.categoryId);

  return local.sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
};

export const getAdById = async (id: string): Promise<AdvertisementDocument | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.ADVERTISEMENTS, id);
      const snap = await getDoc(docRef);
      if (snap.exists()) return snap.data() as AdvertisementDocument;
    } catch (e) {
      console.warn('Error fetching ad by ID:', e);
    }
  }
  return getLocalAds()[id] || null;
};

export const updateAd = async (
  id: string,
  input: UpdateAdInput
): Promise<AdvertisementDocument> => {
  const existing = await getAdById(id);
  if (!existing) throw new Error(`Advertisement ${id} not found.`);

  const updates = { ...input, updatedAt: serverTimestamp() };
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.ADVERTISEMENTS, id);
    await updateDoc(docRef, updates);
  }

  const updated: AdvertisementDocument = {
    ...existing,
    ...input,
    updatedAt: Date.now(),
  };
  saveLocalAd(updated);
  return updated;
};

export const deleteAd = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.ADVERTISEMENTS, id);
    await deleteDoc(docRef);
  }
  const all = getLocalAds();
  delete all[id];
  localStorage.setItem(LOCAL_ADS_KEY, JSON.stringify(all));
};

export const recordAdImpression = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.ADVERTISEMENTS, id);
    await updateDoc(docRef, { impressions: increment(1) });
  }
  const local = getLocalAds()[id];
  if (local) {
    local.impressions = (local.impressions || 0) + 1;
    saveLocalAd(local);
  }
};

export const recordAdClick = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.ADVERTISEMENTS, id);
    await updateDoc(docRef, { clicks: increment(1) });
  }
  const local = getLocalAds()[id];
  if (local) {
    local.clicks = (local.clicks || 0) + 1;
    saveLocalAd(local);
  }
};
