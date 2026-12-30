/**
 * Firestore Category & Subcategory Service
 * Phase 3.5 — Scalable Taxonomy Engine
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
  Category,
  Subcategory,
  CreateCategoryInput,
  UpdateCategoryInput,
  CreateSubcategoryInput,
  UpdateSubcategoryInput,
} from '../types/category';

const LOCAL_CATEGORIES_KEY = 'vartenora_cached_categories';
const LOCAL_SUBCATEGORIES_KEY = 'vartenora_cached_subcategories';

const getLocalCategories = (): Record<string, Category> => {
  try {
    const raw = localStorage.getItem(LOCAL_CATEGORIES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalCategory = (cat: Category): void => {
  try {
    const all = getLocalCategories();
    all[cat.id] = cat;
    localStorage.setItem(LOCAL_CATEGORIES_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache category locally:', e);
  }
};

const getLocalSubcategories = (): Record<string, Subcategory> => {
  try {
    const raw = localStorage.getItem(LOCAL_SUBCATEGORIES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalSubcategory = (sub: Subcategory): void => {
  try {
    const all = getLocalSubcategories();
    all[sub.id] = sub;
    localStorage.setItem(LOCAL_SUBCATEGORIES_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache subcategory locally:', e);
  }
};

// --------------------------------------------------------------------------
// Category Operations
// --------------------------------------------------------------------------

export const createCategory = async (input: CreateCategoryInput): Promise<Category> => {
  const catId = `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const slug =
    input.slug ||
    input.nameEn
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-');

  const catData: Omit<Category, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id: catId,
    name: input.name,
    nameEn: input.nameEn,
    slug,
    description: input.description || '',
    order: input.order ?? 0,
    icon: input.icon || 'newspaper',
    color: input.color || '#dc2626',
    isActive: input.isActive ?? true,
    metaTitle: input.metaTitle || `${input.name} समाचार | Vartenora`,
    metaDescription: input.metaDescription || `${input.name} की ताजा खबरें और लाइव अपडेट्स`,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.CATEGORIES, catId);
    await setDoc(docRef, catData);
  }

  const localCat: Category = {
    ...catData,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  saveLocalCategory(localCat);

  return localCat;
};

export const getCategories = async (activeOnly: boolean = false): Promise<Category[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.CATEGORIES);
      const constraints: any[] = [];
      if (activeOnly) {
        constraints.push(where('isActive', '==', true));
      }
      constraints.push(orderBy('order', 'asc'));

      const q = query(colRef, ...constraints);
      const snapshot = await getDocs(q);
      const list: Category[] = [];
      snapshot.forEach((snap) => {
        list.push(snap.data() as Category);
      });
      return list;
    } catch (e) {
      console.warn('Error fetching categories from Firestore:', e);
    }
  }

  const local = Object.values(getLocalCategories());
  const filtered = activeOnly ? local.filter((c) => c.isActive) : local;
  return filtered.sort((a, b) => (a.order || 0) - (b.order || 0));
};

export const getCategoryById = async (id: string): Promise<Category | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.CATEGORIES, id);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as Category;
      }
    } catch (e) {
      console.warn('Error getting category by ID:', e);
    }
  }
  return getLocalCategories()[id] || null;
};

export const getCategoryBySlug = async (slug: string): Promise<Category | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.CATEGORIES);
      const q = query(colRef, where('slug', '==', slug));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs[0].data() as Category;
      }
    } catch (e) {
      console.warn('Error getting category by slug:', e);
    }
  }

  const local = Object.values(getLocalCategories());
  return local.find((c) => c.slug === slug) || null;
};

export const updateCategory = async (
  id: string,
  input: UpdateCategoryInput
): Promise<Category> => {
  const existing = await getCategoryById(id);
  if (!existing) {
    throw new Error(`Category ${id} not found.`);
  }

  const updates = {
    ...input,
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.CATEGORIES, id);
    await updateDoc(docRef, updates);
  }

  const updated: Category = {
    ...existing,
    ...input,
    updatedAt: Date.now(),
  };
  saveLocalCategory(updated);
  return updated;
};

export const deleteCategory = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.CATEGORIES, id);
    await deleteDoc(docRef);
  }
  const all = getLocalCategories();
  delete all[id];
  localStorage.setItem(LOCAL_CATEGORIES_KEY, JSON.stringify(all));
};

// --------------------------------------------------------------------------
// Subcategory Operations
// --------------------------------------------------------------------------

export const createSubcategory = async (input: CreateSubcategoryInput): Promise<Subcategory> => {
  const subId = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const slug =
    input.slug ||
    input.nameEn
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-');

  const subData: Omit<Subcategory, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id: subId,
    categoryId: input.categoryId,
    name: input.name,
    nameEn: input.nameEn,
    slug,
    description: input.description || '',
    order: input.order ?? 0,
    isActive: input.isActive ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.SUBCATEGORIES, subId);
    await setDoc(docRef, subData);
  }

  const localSub: Subcategory = {
    ...subData,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  saveLocalSubcategory(localSub);

  return localSub;
};

export const getSubcategories = async (
  categoryId?: string,
  activeOnly: boolean = false
): Promise<Subcategory[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.SUBCATEGORIES);
      const constraints: any[] = [];
      if (categoryId) {
        constraints.push(where('categoryId', '==', categoryId));
      }
      if (activeOnly) {
        constraints.push(where('isActive', '==', true));
      }
      constraints.push(orderBy('order', 'asc'));

      const q = query(colRef, ...constraints);
      const snapshot = await getDocs(q);
      const list: Subcategory[] = [];
      snapshot.forEach((snap) => {
        list.push(snap.data() as Subcategory);
      });
      return list;
    } catch (e) {
      console.warn('Error fetching subcategories from Firestore:', e);
    }
  }

  let local = Object.values(getLocalSubcategories());
  if (categoryId) {
    local = local.filter((s) => s.categoryId === categoryId);
  }
  if (activeOnly) {
    local = local.filter((s) => s.isActive);
  }
  return local.sort((a, b) => (a.order || 0) - (b.order || 0));
};

export const updateSubcategory = async (
  id: string,
  input: UpdateSubcategoryInput
): Promise<Subcategory> => {
  const local = getLocalSubcategories()[id];
  const updates = {
    ...input,
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.SUBCATEGORIES, id);
    await updateDoc(docRef, updates);
  }

  const updated: Subcategory = {
    ...(local || ({} as any)),
    ...input,
    updatedAt: Date.now(),
  };
  saveLocalSubcategory(updated);
  return updated;
};

export const deleteSubcategory = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.SUBCATEGORIES, id);
    await deleteDoc(docRef);
  }
  const all = getLocalSubcategories();
  delete all[id];
  localStorage.setItem(LOCAL_SUBCATEGORIES_KEY, JSON.stringify(all));
};
