/**
 * Firestore Notification Service
 * Phase 3.5 — Breaking News & Role-Based Alerts
 */

import {
  collection,
  doc,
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
  NotificationDocument,
  CreateNotificationInput,
  NotificationFilter,
} from '../types/notification';

const LOCAL_NOTIFICATIONS_KEY = 'vartenora_cached_notifications';

const getLocalNotifications = (): Record<string, NotificationDocument> => {
  try {
    const raw = localStorage.getItem(LOCAL_NOTIFICATIONS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalNotification = (notif: NotificationDocument): void => {
  try {
    const all = getLocalNotifications();
    all[notif.id] = notif;
    localStorage.setItem(LOCAL_NOTIFICATIONS_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache notification locally:', e);
  }
};

export const createNotification = async (
  input: CreateNotificationInput
): Promise<NotificationDocument> => {
  const id = `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const notifData: Omit<NotificationDocument, 'createdAt'> & { createdAt: any } = {
    id,
    title: input.title,
    message: input.message,
    type: input.type,
    target: input.target,
    targetUserId: input.targetUserId || null,
    targetRole: input.targetRole || null,
    linkUrl: input.linkUrl || null,
    articleId: input.articleId || null,
    isRead: false,
    createdAt: serverTimestamp(),
    expiresAt: input.expiresAt || null,
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.NOTIFICATIONS, id);
    await setDoc(docRef, notifData);
  }

  const local: NotificationDocument = { ...notifData, createdAt: Date.now() };
  saveLocalNotification(local);
  return local;
};

export const getNotifications = async (
  filter?: NotificationFilter
): Promise<NotificationDocument[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.NOTIFICATIONS);
      const constraints: any[] = [];
      if (filter?.targetUserId) {
        constraints.push(where('targetUserId', 'in', [filter.targetUserId, null]));
      }
      if (filter?.unreadOnly) {
        constraints.push(where('isRead', '==', false));
      }
      constraints.push(orderBy('createdAt', 'desc'));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: NotificationDocument[] = [];
      snap.forEach((d) => list.push(d.data() as NotificationDocument));
      return list;
    } catch (e) {
      console.warn('Error fetching notifications from Firestore:', e);
    }
  }

  let local = Object.values(getLocalNotifications());
  if (filter?.targetUserId) {
    local = local.filter((n) => !n.targetUserId || n.targetUserId === filter.targetUserId);
  }
  if (filter?.unreadOnly) {
    local = local.filter((n) => !n.isRead);
  }
  return local.sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
};

export const markNotificationRead = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.NOTIFICATIONS, id);
    await updateDoc(docRef, { isRead: true });
  }
  const local = getLocalNotifications()[id];
  if (local) {
    local.isRead = true;
    saveLocalNotification(local);
  }
};

export const deleteNotification = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.NOTIFICATIONS, id);
    await deleteDoc(docRef);
  }
  const all = getLocalNotifications();
  delete all[id];
  localStorage.setItem(LOCAL_NOTIFICATIONS_KEY, JSON.stringify(all));
};
