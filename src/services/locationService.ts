/**
 * Dynamic Firestore Location Hierarchy Service
 * Phase 3.5 — Country -> State -> District -> Taluka/Tehsil -> City/Village
 *
 * All administrative divisions are completely dynamic in Firestore.
 * No states, districts, or villages are hard-coded into the codebase.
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
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from './firestoreCollections';
import {
  Country,
  State,
  District,
  Taluka,
  City,
  Village,
  CreateCountryInput,
  UpdateCountryInput,
  CreateStateInput,
  UpdateStateInput,
  CreateDistrictInput,
  UpdateDistrictInput,
  CreateTalukaInput,
  UpdateTalukaInput,
  CreateCityInput,
  UpdateCityInput,
  CreateVillageInput,
  UpdateVillageInput,
  ResolvedLocationHierarchy,
} from '../types/location';

const STORAGE_KEYS = {
  COUNTRIES: 'vartenora_cached_countries',
  STATES: 'vartenora_cached_states',
  DISTRICTS: 'vartenora_cached_districts',
  TALUKAS: 'vartenora_cached_talukas',
  CITIES: 'vartenora_cached_cities',
  VILLAGES: 'vartenora_cached_villages',
};

// Generic local storage cache helper
const getCachedCollection = <T>(key: string): Record<string, T> => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const setCachedItem = <T extends { id: string }>(key: string, item: T): void => {
  try {
    const current = getCachedCollection<T>(key);
    current[item.id] = item;
    localStorage.setItem(key, JSON.stringify(current));
  } catch (e) {
    console.warn(`Could not cache item in ${key}:`, e);
  }
};

const removeCachedItem = (key: string, id: string): void => {
  try {
    const current = getCachedCollection<any>(key);
    delete current[id];
    localStorage.setItem(key, JSON.stringify(current));
  } catch (e) {
    console.warn(`Could not remove item from ${key}:`, e);
  }
};

// --------------------------------------------------------------------------
// 1. Country Operations
// --------------------------------------------------------------------------

export const createCountry = async (input: CreateCountryInput): Promise<Country> => {
  const id = `country_${input.code.toLowerCase()}`;
  const data: Omit<Country, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id,
    name: input.name,
    nameEn: input.nameEn,
    code: input.code.toUpperCase(),
    currency: input.currency || 'INR',
    phoneCode: input.phoneCode || '+91',
    isActive: input.isActive ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.COUNTRIES, id);
    await setDoc(docRef, data);
  }

  const local: Country = { ...data, createdAt: Date.now(), updatedAt: Date.now() };
  setCachedItem(STORAGE_KEYS.COUNTRIES, local);
  return local;
};

export const getCountries = async (activeOnly = true): Promise<Country[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.COUNTRIES);
      const constraints: any[] = [];
      if (activeOnly) constraints.push(where('isActive', '==', true));
      constraints.push(orderBy('nameEn', 'asc'));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: Country[] = [];
      snap.forEach((d) => list.push(d.data() as Country));
      return list;
    } catch (e) {
      console.warn('Error fetching countries from Firestore:', e);
    }
  }

  const local = Object.values(getCachedCollection<Country>(STORAGE_KEYS.COUNTRIES));
  return activeOnly ? local.filter((c) => c.isActive) : local;
};

export const getCountryById = async (id: string): Promise<Country | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.COUNTRIES, id);
      const snap = await getDoc(docRef);
      if (snap.exists()) return snap.data() as Country;
    } catch (e) {
      console.warn('Error fetching country by ID:', e);
    }
  }
  return getCachedCollection<Country>(STORAGE_KEYS.COUNTRIES)[id] || null;
};

// --------------------------------------------------------------------------
// 2. State Operations (Dynamic)
// --------------------------------------------------------------------------

export const createState = async (input: CreateStateInput): Promise<State> => {
  const slug =
    input.slug ||
    input.nameEn
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-');
  const id = `state_${slug}`;

  const data: Omit<State, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id,
    countryId: input.countryId || 'country_in',
    name: input.name,
    nameEn: input.nameEn,
    code: input.code || '',
    slug,
    order: input.order ?? 0,
    isActive: input.isActive ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.STATES, id);
    await setDoc(docRef, data);
  }

  const local: State = { ...data, createdAt: Date.now(), updatedAt: Date.now() };
  setCachedItem(STORAGE_KEYS.STATES, local);
  return local;
};

export const getStates = async (countryId?: string, activeOnly = true): Promise<State[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.STATES);
      const constraints: any[] = [];
      if (countryId) constraints.push(where('countryId', '==', countryId));
      if (activeOnly) constraints.push(where('isActive', '==', true));
      constraints.push(orderBy('order', 'asc'));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: State[] = [];
      snap.forEach((d) => list.push(d.data() as State));
      return list;
    } catch (e) {
      console.warn('Error fetching states from Firestore:', e);
    }
  }

  let local = Object.values(getCachedCollection<State>(STORAGE_KEYS.STATES));
  if (countryId) local = local.filter((s) => s.countryId === countryId);
  if (activeOnly) local = local.filter((s) => s.isActive);
  return local.sort((a, b) => (a.order || 0) - (b.order || 0));
};

export const getStateById = async (id: string): Promise<State | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.STATES, id);
      const snap = await getDoc(docRef);
      if (snap.exists()) return snap.data() as State;
    } catch (e) {
      console.warn('Error getting state by ID:', e);
    }
  }
  return getCachedCollection<State>(STORAGE_KEYS.STATES)[id] || null;
};

export const getStateBySlug = async (slug: string): Promise<State | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.STATES);
      const q = query(colRef, where('slug', '==', slug));
      const snap = await getDocs(q);
      if (!snap.empty) return snap.docs[0].data() as State;
    } catch (e) {
      console.warn('Error getting state by slug:', e);
    }
  }
  const all = Object.values(getCachedCollection<State>(STORAGE_KEYS.STATES));
  return all.find((s) => s.slug === slug) || null;
};

export const updateState = async (id: string, input: UpdateStateInput): Promise<State> => {
  const existing = await getStateById(id);
  if (!existing) throw new Error(`State ${id} not found.`);

  const updates = { ...input, updatedAt: serverTimestamp() };
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.STATES, id);
    await updateDoc(docRef, updates);
  }

  const updated: State = { ...existing, ...input, updatedAt: Date.now() };
  setCachedItem(STORAGE_KEYS.STATES, updated);
  return updated;
};

export const deleteState = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.STATES, id);
    await deleteDoc(docRef);
  }
  removeCachedItem(STORAGE_KEYS.STATES, id);
};

// --------------------------------------------------------------------------
// 3. District Operations (Dynamic)
// --------------------------------------------------------------------------

export const createDistrict = async (input: CreateDistrictInput): Promise<District> => {
  const slug =
    input.slug ||
    input.nameEn
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-');
  const id = `dist_${input.stateId}_${slug}`;

  const data: Omit<District, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id,
    countryId: input.countryId || 'country_in',
    stateId: input.stateId,
    name: input.name,
    nameEn: input.nameEn,
    slug,
    isActive: input.isActive ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.DISTRICTS, id);
    await setDoc(docRef, data);
  }

  const local: District = { ...data, createdAt: Date.now(), updatedAt: Date.now() };
  setCachedItem(STORAGE_KEYS.DISTRICTS, local);
  return local;
};

export const getDistricts = async (stateId?: string, activeOnly = true): Promise<District[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.DISTRICTS);
      const constraints: any[] = [];
      if (stateId) constraints.push(where('stateId', '==', stateId));
      if (activeOnly) constraints.push(where('isActive', '==', true));
      constraints.push(orderBy('nameEn', 'asc'));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: District[] = [];
      snap.forEach((d) => list.push(d.data() as District));
      return list;
    } catch (e) {
      console.warn('Error fetching districts from Firestore:', e);
    }
  }

  let local = Object.values(getCachedCollection<District>(STORAGE_KEYS.DISTRICTS));
  if (stateId) local = local.filter((d) => d.stateId === stateId);
  if (activeOnly) local = local.filter((d) => d.isActive);
  return local.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
};

export const getDistrictById = async (id: string): Promise<District | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.DISTRICTS, id);
      const snap = await getDoc(docRef);
      if (snap.exists()) return snap.data() as District;
    } catch (e) {
      console.warn('Error getting district by ID:', e);
    }
  }
  return getCachedCollection<District>(STORAGE_KEYS.DISTRICTS)[id] || null;
};

export const getDistrictBySlug = async (slug: string, stateId?: string): Promise<District | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.DISTRICTS);
      const constraints: any[] = [where('slug', '==', slug)];
      if (stateId) constraints.push(where('stateId', '==', stateId));
      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      if (!snap.empty) return snap.docs[0].data() as District;
    } catch (e) {
      console.warn('Error querying district by slug:', e);
    }
  }

  let all = Object.values(getCachedCollection<District>(STORAGE_KEYS.DISTRICTS));
  if (stateId) all = all.filter((d) => d.stateId === stateId);
  return all.find((d) => d.slug === slug) || null;
};

export const updateDistrict = async (id: string, input: UpdateDistrictInput): Promise<District> => {
  const existing = await getDistrictById(id);
  if (!existing) throw new Error(`District ${id} not found.`);

  const updates = { ...input, updatedAt: serverTimestamp() };
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.DISTRICTS, id);
    await updateDoc(docRef, updates);
  }

  const updated: District = { ...existing, ...input, updatedAt: Date.now() };
  setCachedItem(STORAGE_KEYS.DISTRICTS, updated);
  return updated;
};

export const deleteDistrict = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.DISTRICTS, id);
    await deleteDoc(docRef);
  }
  removeCachedItem(STORAGE_KEYS.DISTRICTS, id);
};

// --------------------------------------------------------------------------
// 4. Taluka / Tehsil / Block Operations (Dynamic)
// --------------------------------------------------------------------------

export const createTaluka = async (input: CreateTalukaInput): Promise<Taluka> => {
  const slug =
    input.slug ||
    input.nameEn
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-');
  const id = `taluka_${input.districtId}_${slug}`;

  const data: Omit<Taluka, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id,
    countryId: input.countryId || 'country_in',
    stateId: input.stateId,
    districtId: input.districtId,
    name: input.name,
    nameEn: input.nameEn,
    slug,
    type: input.type || 'tehsil',
    isActive: input.isActive ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.TALUKAS, id);
    await setDoc(docRef, data);
  }

  const local: Taluka = { ...data, createdAt: Date.now(), updatedAt: Date.now() };
  setCachedItem(STORAGE_KEYS.TALUKAS, local);
  return local;
};

export const getTalukas = async (districtId?: string, activeOnly = true): Promise<Taluka[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.TALUKAS);
      const constraints: any[] = [];
      if (districtId) constraints.push(where('districtId', '==', districtId));
      if (activeOnly) constraints.push(where('isActive', '==', true));
      constraints.push(orderBy('nameEn', 'asc'));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: Taluka[] = [];
      snap.forEach((d) => list.push(d.data() as Taluka));
      return list;
    } catch (e) {
      console.warn('Error fetching talukas from Firestore:', e);
    }
  }

  let local = Object.values(getCachedCollection<Taluka>(STORAGE_KEYS.TALUKAS));
  if (districtId) local = local.filter((t) => t.districtId === districtId);
  if (activeOnly) local = local.filter((t) => t.isActive);
  return local.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
};

export const getTalukaById = async (id: string): Promise<Taluka | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.TALUKAS, id);
      const snap = await getDoc(docRef);
      if (snap.exists()) return snap.data() as Taluka;
    } catch (e) {
      console.warn('Error getting taluka by ID:', e);
    }
  }
  return getCachedCollection<Taluka>(STORAGE_KEYS.TALUKAS)[id] || null;
};

export const updateTaluka = async (id: string, input: UpdateTalukaInput): Promise<Taluka> => {
  const existing = await getTalukaById(id);
  if (!existing) throw new Error(`Taluka ${id} not found.`);

  const updates = { ...input, updatedAt: serverTimestamp() };
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.TALUKAS, id);
    await updateDoc(docRef, updates);
  }

  const updated: Taluka = { ...existing, ...input, updatedAt: Date.now() };
  setCachedItem(STORAGE_KEYS.TALUKAS, updated);
  return updated;
};

export const deleteTaluka = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.TALUKAS, id);
    await deleteDoc(docRef);
  }
  removeCachedItem(STORAGE_KEYS.TALUKAS, id);
};

// --------------------------------------------------------------------------
// 5. City & Village Operations (Dynamic)
// --------------------------------------------------------------------------

export const createCity = async (input: CreateCityInput): Promise<City> => {
  const id = `city_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const data: Omit<City, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id,
    countryId: input.countryId || 'country_in',
    stateId: input.stateId,
    districtId: input.districtId,
    talukaId: input.talukaId || null,
    name: input.name,
    nameEn: input.nameEn,
    pincode: input.pincode || '',
    isActive: input.isActive ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.CITIES, id);
    await setDoc(docRef, data);
  }

  const local: City = { ...data, createdAt: Date.now(), updatedAt: Date.now() };
  setCachedItem(STORAGE_KEYS.CITIES, local);
  return local;
};

export const getCities = async (
  districtId?: string,
  talukaId?: string,
  activeOnly = true
): Promise<City[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.CITIES);
      const constraints: any[] = [];
      if (districtId) constraints.push(where('districtId', '==', districtId));
      if (talukaId) constraints.push(where('talukaId', '==', talukaId));
      if (activeOnly) constraints.push(where('isActive', '==', true));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: City[] = [];
      snap.forEach((d) => list.push(d.data() as City));
      return list;
    } catch (e) {
      console.warn('Error fetching cities from Firestore:', e);
    }
  }

  let local = Object.values(getCachedCollection<City>(STORAGE_KEYS.CITIES));
  if (districtId) local = local.filter((c) => c.districtId === districtId);
  if (talukaId) local = local.filter((c) => c.talukaId === talukaId);
  if (activeOnly) local = local.filter((c) => c.isActive);
  return local;
};

export const createVillage = async (input: CreateVillageInput): Promise<Village> => {
  const id = `vil_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const data: Omit<Village, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id,
    countryId: input.countryId || 'country_in',
    stateId: input.stateId,
    districtId: input.districtId,
    talukaId: input.talukaId,
    name: input.name,
    nameEn: input.nameEn,
    pincode: input.pincode || '',
    isActive: input.isActive ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.VILLAGES, id);
    await setDoc(docRef, data);
  }

  const local: Village = { ...data, createdAt: Date.now(), updatedAt: Date.now() };
  setCachedItem(STORAGE_KEYS.VILLAGES, local);
  return local;
};

export const getVillages = async (talukaId?: string, activeOnly = true): Promise<Village[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.VILLAGES);
      const constraints: any[] = [];
      if (talukaId) constraints.push(where('talukaId', '==', talukaId));
      if (activeOnly) constraints.push(where('isActive', '==', true));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: Village[] = [];
      snap.forEach((d) => list.push(d.data() as Village));
      return list;
    } catch (e) {
      console.warn('Error fetching villages from Firestore:', e);
    }
  }

  let local = Object.values(getCachedCollection<Village>(STORAGE_KEYS.VILLAGES));
  if (talukaId) local = local.filter((v) => v.talukaId === talukaId);
  if (activeOnly) local = local.filter((v) => v.isActive);
  return local;
};

// --------------------------------------------------------------------------
// 6. Hierarchical Resolution Helper
// --------------------------------------------------------------------------

export const resolveLocationHierarchy = async (params: {
  countryId?: string | null;
  stateId?: string | null;
  districtId?: string | null;
  talukaId?: string | null;
  cityId?: string | null;
  villageId?: string | null;
}): Promise<ResolvedLocationHierarchy> => {
  const [country, state, district, taluka] = await Promise.all([
    params.countryId ? getCountryById(params.countryId) : Promise.resolve(null),
    params.stateId ? getStateById(params.stateId) : Promise.resolve(null),
    params.districtId ? getDistrictById(params.districtId) : Promise.resolve(null),
    params.talukaId ? getTalukaById(params.talukaId) : Promise.resolve(null),
  ]);

  const parts: string[] = [];
  if (taluka?.name) parts.push(taluka.name);
  if (district?.name) parts.push(district.name);
  if (state?.name) parts.push(state.name);
  if (country?.name) parts.push(country.name);

  return {
    country,
    state,
    district,
    taluka,
    city: null,
    village: null,
    fullLocationPath: parts.join(', ') || 'सम्पूर्ण भारत',
  };
};
