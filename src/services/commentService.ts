/**
 * Firestore Comment Service
 * Phase 3.5 — Reader Comments & Editorial Moderation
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
  CommentDocument,
  CreateCommentInput,
  UpdateCommentInput,
  CommentStatus,
  CommentQueryFilter,
} from '../types/comment';

const LOCAL_COMMENTS_KEY = 'vartenora_cached_comments';

const getLocalComments = (): Record<string, CommentDocument> => {
  try {
    const raw = localStorage.getItem(LOCAL_COMMENTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalComment = (comment: CommentDocument): void => {
  try {
    const all = getLocalComments();
    all[comment.id] = comment;
    localStorage.setItem(LOCAL_COMMENTS_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache comment locally:', e);
  }
};

export const createComment = async (input: CreateCommentInput): Promise<CommentDocument> => {
  const commentId = `comment_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const commentData: Omit<CommentDocument, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id: commentId,
    articleId: input.articleId,
    userId: input.userId || null,
    userName: input.userName,
    userEmail: input.userEmail || null,
    userAvatar: input.userAvatar || null,
    content: input.content,
    status: input.status || 'pending',
    parentId: input.parentId || null,
    likes: 0,
    reportsCount: 0,
    ipAddress: input.ipAddress || null,
    moderatedBy: null,
    moderatedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.COMMENTS, commentId);
    await setDoc(docRef, commentData);
  }

  const localComment: CommentDocument = {
    ...commentData,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  saveLocalComment(localComment);

  return localComment;
};

export const getComments = async (filter?: CommentQueryFilter): Promise<CommentDocument[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.COMMENTS);
      const constraints: any[] = [];
      if (filter?.articleId) constraints.push(where('articleId', '==', filter.articleId));
      if (filter?.userId) constraints.push(where('userId', '==', filter.userId));
      if (filter?.status) constraints.push(where('status', '==', filter.status));
      if (filter?.parentId !== undefined) constraints.push(where('parentId', '==', filter.parentId));
      constraints.push(orderBy('createdAt', 'desc'));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: CommentDocument[] = [];
      snap.forEach((d) => list.push(d.data() as CommentDocument));
      return list;
    } catch (e) {
      console.warn('Error fetching comments from Firestore:', e);
    }
  }

  let local = Object.values(getLocalComments());
  if (filter?.articleId) local = local.filter((c) => c.articleId === filter.articleId);
  if (filter?.status) local = local.filter((c) => c.status === filter.status);
  if (filter?.userId) local = local.filter((c) => c.userId === filter.userId);
  if (filter?.parentId !== undefined) local = local.filter((c) => c.parentId === filter.parentId);

  return local.sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
};

export const moderateComment = async (
  id: string,
  status: CommentStatus,
  moderatedBy: string
): Promise<CommentDocument> => {
  const updates: Partial<CommentDocument> = {
    status,
    moderatedBy,
    moderatedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.COMMENTS, id);
    await updateDoc(docRef, updates as any);
  }

  const existing = getLocalComments()[id];
  const updated: CommentDocument = {
    ...(existing || ({} as any)),
    ...updates,
    moderatedAt: Date.now(),
    updatedAt: Date.now(),
  };
  saveLocalComment(updated);
  return updated;
};

export const likeComment = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.COMMENTS, id);
    await updateDoc(docRef, { likes: increment(1) });
  }
  const existing = getLocalComments()[id];
  if (existing) {
    existing.likes = (existing.likes || 0) + 1;
    saveLocalComment(existing);
  }
};

export const deleteComment = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.COMMENTS, id);
    await deleteDoc(docRef);
  }
  const all = getLocalComments();
  delete all[id];
  localStorage.setItem(LOCAL_COMMENTS_KEY, JSON.stringify(all));
};
