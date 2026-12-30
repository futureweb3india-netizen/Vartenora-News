/**
 * Firestore Activity Log Service
 * Phase 3.5 — Audit & Action Tracking
 */

import {
  collection,
  doc,
  getDocs,
  setDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from './firestoreCollections';
import {
  ActivityLog,
  CreateActivityLogInput,
  ActivityLogFilter,
} from '../types/activityLog';

const LOCAL_ACTIVITY_KEY = 'vartenora_cached_activity_logs';

const getLocalLogs = (): Record<string, ActivityLog> => {
  try {
    const raw = localStorage.getItem(LOCAL_ACTIVITY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalLog = (log: ActivityLog): void => {
  try {
    const all = getLocalLogs();
    all[log.id] = log;
    localStorage.setItem(LOCAL_ACTIVITY_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache activity log locally:', e);
  }
};

export const logActivity = async (input: CreateActivityLogInput): Promise<ActivityLog> => {
  const logId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const logData: Omit<ActivityLog, 'createdAt'> & { createdAt: any } = {
    id: logId,
    userId: input.userId,
    userName: input.userName,
    userRole: input.userRole,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId || null,
    description: input.description,
    metadata: input.metadata || {},
    ipAddress: input.ipAddress || null,
    createdAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.ACTIVITY_LOGS, logId);
    await setDoc(docRef, logData);
  }

  const local: ActivityLog = { ...logData, createdAt: Date.now() };
  saveLocalLog(local);
  return local;
};

export const getActivityLogs = async (filter?: ActivityLogFilter): Promise<ActivityLog[]> => {
  const maxCount = filter?.limitCount || 50;

  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.ACTIVITY_LOGS);
      const constraints: any[] = [];
      if (filter?.userId) constraints.push(where('userId', '==', filter.userId));
      if (filter?.action) constraints.push(where('action', '==', filter.action));
      if (filter?.entityType) constraints.push(where('entityType', '==', filter.entityType));
      constraints.push(orderBy('createdAt', 'desc'));
      constraints.push(limit(maxCount));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: ActivityLog[] = [];
      snap.forEach((d) => list.push(d.data() as ActivityLog));
      return list;
    } catch (e) {
      console.warn('Error fetching activity logs from Firestore:', e);
    }
  }

  let local = Object.values(getLocalLogs());
  if (filter?.userId) local = local.filter((l) => l.userId === filter.userId);
  if (filter?.action) local = local.filter((l) => l.action === filter.action);
  if (filter?.entityType) local = local.filter((l) => l.entityType === filter.entityType);

  return local.sort((a, b) => Number(b.createdAt) - Number(a.createdAt)).slice(0, maxCount);
};
