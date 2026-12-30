/**
 * Firestore News Service
 * Phase 3.5 — Scalable News Model and Query Engine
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
  limit,
  startAfter,
  serverTimestamp,
  increment,
  QueryConstraint,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from './firestoreCollections';
import {
  NewsDocument,
  CreateNewsInput,
  UpdateNewsInput,
  NewsQueryFilter,
  NewsPaginationOptions,
  NewsQueryResult,
} from '../types/news';

const LOCAL_NEWS_KEY = 'vartenora_cached_news_docs';

const getLocalNews = (): Record<string, NewsDocument> => {
  try {
    const raw = localStorage.getItem(LOCAL_NEWS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalNews = (news: NewsDocument): void => {
  try {
    const all = getLocalNews();
    all[news.id] = news;
    localStorage.setItem(LOCAL_NEWS_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache news locally:', e);
  }
};

const removeLocalNews = (id: string): void => {
  try {
    const all = getLocalNews();
    delete all[id];
    localStorage.setItem(LOCAL_NEWS_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not delete local news cache:', e);
  }
};

/**
 * Generate clean URL-safe slug from title
 */
export const generateSlug = (title: string): string => {
  const normalized = title
    .trim()
    .toLowerCase()
    .replace(/[^\w\s\u0900-\u097F-]/g, '') // Keep alphanumeric, Hindi Unicode, and hyphens
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return `${normalized}-${Date.now().toString(36)}`;
};

/**
 * Create a new News Article document
 */
export const createNews = async (input: CreateNewsInput): Promise<NewsDocument> => {
  const newsId = `news_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const slug = input.slug || generateSlug(input.title);

  const documentData: Omit<NewsDocument, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id: newsId,
    title: input.title,
    slug,
    shortDescription: input.shortDescription,
    content: input.content,
    categoryId: input.categoryId,
    subcategoryId: input.subcategoryId || null,
    countryId: input.countryId || 'IN',
    stateId: input.stateId || null,
    districtId: input.districtId || null,
    talukaId: input.talukaId || null,
    cityId: input.cityId || null,
    villageId: input.villageId || null,
    authorId: input.authorId,
    authorName: input.authorName,
    authorRole: input.authorRole || 'reporter',
    featuredImage: input.featuredImage,
    gallery: input.gallery || [],
    videoUrl: input.videoUrl || null,
    tags: input.tags || [],
    source: input.source || 'Vartenora Newsroom',
    status: input.status || 'draft',
    isBreaking: Boolean(input.isBreaking),
    isFeatured: Boolean(input.isFeatured),
    isTrending: Boolean(input.isTrending),
    views: 0,
    likes: 0,
    commentsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    publishedAt: input.status === 'published' ? serverTimestamp() : null,
    scheduledAt: input.scheduledAt || null,
    seoTitle: input.seoTitle || input.title,
    seoDescription: input.seoDescription || input.shortDescription,
    seoKeywords: input.seoKeywords || input.tags || [],
    rejectionReason: null,
    approvedBy: null,
    approvedAt: null,
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.NEWS, newsId);
    await setDoc(docRef, documentData);
  }

  const localNews: NewsDocument = {
    ...documentData,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    publishedAt: input.status === 'published' ? Date.now() : null,
  };
  saveLocalNews(localNews);

  return localNews;
};

/**
 * Get News Article by Firestore Document ID
 */
export const getNewsById = async (id: string): Promise<NewsDocument | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.NEWS, id);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const data = snapshot.data() as NewsDocument;
        saveLocalNews(data);
        return data;
      }
    } catch (err) {
      console.warn('Error fetching news by ID from Firestore:', err);
    }
  }

  const local = getLocalNews();
  return local[id] || null;
};

/**
 * Get News Article by Unique URL Slug
 */
export const getNewsBySlug = async (slug: string): Promise<NewsDocument | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const newsCol = collection(db, FIRESTORE_COLLECTIONS.NEWS);
      const q = query(newsCol, where('slug', '==', slug), limit(1));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const docSnap = snapshot.docs[0];
        const data = docSnap.data() as NewsDocument;
        saveLocalNews(data);
        return data;
      }
    } catch (err) {
      console.warn('Error querying news by slug in Firestore:', err);
    }
  }

  const local = Object.values(getLocalNews());
  return local.find((item) => item.slug === slug) || null;
};

/**
 * Update an existing News Article
 */
export const updateNews = async (
  id: string,
  input: UpdateNewsInput
): Promise<NewsDocument> => {
  const existing = await getNewsById(id);
  if (!existing) {
    throw new Error(`News document with ID '${id}' does not exist.`);
  }

  const updates: any = {
    ...input,
    updatedAt: serverTimestamp(),
  };

  if (input.status === 'published' && !existing.publishedAt) {
    updates.publishedAt = serverTimestamp();
  }

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.NEWS, id);
    await updateDoc(docRef, updates);
  }

  const updatedDocument: NewsDocument = {
    ...existing,
    ...input,
    updatedAt: Date.now(),
    publishedAt:
      input.status === 'published'
        ? (existing.publishedAt || Date.now())
        : (input.publishedAt ?? existing.publishedAt),
  };

  saveLocalNews(updatedDocument);
  return updatedDocument;
};

/**
 * Delete a News Article
 */
export const deleteNews = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.NEWS, id);
    await deleteDoc(docRef);
  }
  removeLocalNews(id);
};

/**
 * Query News articles with dynamic filters, ordering, and pagination
 */
export const queryNews = async (
  filter?: NewsQueryFilter,
  pagination?: NewsPaginationOptions
): Promise<NewsQueryResult> => {
  const limitCount = pagination?.limitCount || 20;

  if (isFirebaseConfigured && db) {
    try {
      const constraints: QueryConstraint[] = [];

      if (filter?.status) {
        if (Array.isArray(filter.status)) {
          if (filter.status.length > 0) {
            constraints.push(where('status', 'in', filter.status.slice(0, 10)));
          }
        } else {
          constraints.push(where('status', '==', filter.status));
        }
      }

      if (filter?.categoryId) {
        constraints.push(where('categoryId', '==', filter.categoryId));
      }
      if (filter?.subcategoryId) {
        constraints.push(where('subcategoryId', '==', filter.subcategoryId));
      }
      if (filter?.countryId) {
        constraints.push(where('countryId', '==', filter.countryId));
      }
      if (filter?.stateId) {
        constraints.push(where('stateId', '==', filter.stateId));
      }
      if (filter?.districtId) {
        constraints.push(where('districtId', '==', filter.districtId));
      }
      if (filter?.talukaId) {
        constraints.push(where('talukaId', '==', filter.talukaId));
      }
      if (filter?.cityId) {
        constraints.push(where('cityId', '==', filter.cityId));
      }
      if (filter?.villageId) {
        constraints.push(where('villageId', '==', filter.villageId));
      }
      if (filter?.authorId) {
        constraints.push(where('authorId', '==', filter.authorId));
      }
      if (typeof filter?.isBreaking === 'boolean') {
        constraints.push(where('isBreaking', '==', filter.isBreaking));
      }
      if (typeof filter?.isFeatured === 'boolean') {
        constraints.push(where('isFeatured', '==', filter.isFeatured));
      }
      if (typeof filter?.isTrending === 'boolean') {
        constraints.push(where('isTrending', '==', filter.isTrending));
      }
      if (filter?.tag) {
        constraints.push(where('tags', 'array-contains', filter.tag));
      }

      const orderField = pagination?.orderByField || 'createdAt';
      const orderDir = pagination?.orderDirection || 'desc';
      constraints.push(orderBy(orderField, orderDir));

      if (pagination?.startAfterDoc) {
        constraints.push(startAfter(pagination.startAfterDoc));
      }

      constraints.push(limit(limitCount));

      const newsCol = collection(db, FIRESTORE_COLLECTIONS.NEWS);
      const q = query(newsCol, ...constraints);
      const snapshot = await getDocs(q);

      const items: NewsDocument[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as NewsDocument);
      });

      const lastDoc = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;

      return {
        items,
        lastDoc,
        hasMore: items.length >= limitCount,
        totalCount: items.length,
      };
    } catch (err) {
      console.warn('Firestore news query fallback to local cache:', err);
    }
  }

  // Local in-memory filter fallback
  let localList = Object.values(getLocalNews());

  if (filter?.status) {
    const statuses = Array.isArray(filter.status) ? filter.status : [filter.status];
    localList = localList.filter((n) => statuses.includes(n.status));
  }
  if (filter?.categoryId) {
    localList = localList.filter((n) => n.categoryId === filter.categoryId);
  }
  if (filter?.stateId) {
    localList = localList.filter((n) => n.stateId === filter.stateId);
  }
  if (filter?.districtId) {
    localList = localList.filter((n) => n.districtId === filter.districtId);
  }
  if (filter?.talukaId) {
    localList = localList.filter((n) => n.talukaId === filter.talukaId);
  }
  if (typeof filter?.isBreaking === 'boolean') {
    localList = localList.filter((n) => n.isBreaking === filter.isBreaking);
  }
  if (typeof filter?.isFeatured === 'boolean') {
    localList = localList.filter((n) => n.isFeatured === filter.isFeatured);
  }
  if (typeof filter?.isTrending === 'boolean') {
    localList = localList.filter((n) => n.isTrending === filter.isTrending);
  }
  if (filter?.authorId) {
    localList = localList.filter((n) => n.authorId === filter.authorId);
  }

  // Sorting
  const orderField = pagination?.orderByField || 'createdAt';
  const orderDir = pagination?.orderDirection || 'desc';
  localList.sort((a: any, b: any) => {
    const valA = a[orderField] || 0;
    const valB = b[orderField] || 0;
    return orderDir === 'desc' ? (valB > valA ? 1 : -1) : (valA > valB ? 1 : -1);
  });

  const paged = localList.slice(0, limitCount);

  return {
    items: paged,
    lastDoc: null,
    hasMore: localList.length > limitCount,
    totalCount: localList.length,
  };
};

/**
 * Increment view count
 */
export const incrementNewsViews = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.NEWS, id);
      await updateDoc(docRef, { views: increment(1) });
    } catch (e) {
      console.warn('Error incrementing views on Firestore:', e);
    }
  }

  const existing = await getNewsById(id);
  if (existing) {
    existing.views = (existing.views || 0) + 1;
    saveLocalNews(existing);
  }
};

/**
 * Increment like count
 */
export const incrementNewsLikes = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.NEWS, id);
      await updateDoc(docRef, { likes: increment(1) });
    } catch (e) {
      console.warn('Error incrementing likes on Firestore:', e);
    }
  }

  const existing = await getNewsById(id);
  if (existing) {
    existing.likes = (existing.likes || 0) + 1;
    saveLocalNews(existing);
  }
};
