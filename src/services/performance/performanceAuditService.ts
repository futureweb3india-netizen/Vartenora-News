/**
 * Immutable Performance Audit Log Service
 * Writes strictly append-only audit records to `performance_audit_logs`
 * (dual-mode: Firestore when configured, localStorage fallback otherwise).
 */

import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../firestoreCollections';
import { PerformanceAuditAction, PerformanceAuditLog } from '../../types/performance';

export const LOCAL_PERFORMANCE_AUDIT_KEY = 'vartenora_cached_performance_audit_logs';

export interface CreatePerformanceAuditInput {
  actor_id: string;
  action: PerformanceAuditAction;
  affected_user_id?: string | null;
  reference_id: string;
  old_value?: Record<string, any> | null;
  new_value?: Record<string, any> | null;
}

export const generatePerfId = (prefix: string): string => {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const rand = Math.random().toString(36).substring(2, 8);
  return `${safePrefix}_${Date.now()}_${rand}`;
};

export const sanitizeTxLockKey = (transactionReference: string): string => {
  // Produces a deterministic Firestore-safe ID matching ^[a-zA-Z0-9_-]{3,128}$
  const normalized = transactionReference.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  const sliced = normalized.slice(0, 118);
  return `txl_${sliced}`;
};

const getLocalAuditMap = (): Record<string, PerformanceAuditLog> => {
  try {
    const raw = localStorage.getItem(LOCAL_PERFORMANCE_AUDIT_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const saveLocalAuditLog = (entry: PerformanceAuditLog): void => {
  try {
    const all = getLocalAuditMap();
    if (all[entry.id]) return; // Enforce append-only immutability locally
    all[entry.id] = entry;
    localStorage.setItem(LOCAL_PERFORMANCE_AUDIT_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache performance audit log locally:', e);
  }
};

export const buildPerformanceAuditPayload = (
  input: CreatePerformanceAuditInput,
  forFirestore: boolean
): PerformanceAuditLog => ({
  id: generatePerfId('paud'),
  actor_id: input.actor_id,
  action: input.action,
  affected_user_id: input.affected_user_id ?? null,
  reference_id: input.reference_id,
  old_value: input.old_value ?? null,
  new_value: input.new_value ?? null,
  timestamp: forFirestore ? serverTimestamp() : new Date().toISOString(),
});

export const appendPerformanceAuditLog = async (
  input: CreatePerformanceAuditInput
): Promise<PerformanceAuditLog> => {
  const localEntry = buildPerformanceAuditPayload(input, false);

  if (isFirebaseConfigured && db) {
    const fsEntry: PerformanceAuditLog = {
      ...localEntry,
      timestamp: serverTimestamp(),
    };
    const docRef = doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_AUDIT_LOGS, fsEntry.id);
    await setDoc(docRef, fsEntry);
  }

  saveLocalAuditLog(localEntry);
  return localEntry;
};

export const getPerformanceAuditLogs = async (filters?: {
  affected_user_id?: string;
  actor_id?: string;
  action?: PerformanceAuditAction;
  limitCount?: number;
}): Promise<PerformanceAuditLog[]> => {
  const maxCount = Math.min(filters?.limitCount || 50, 200);

  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.PERFORMANCE_AUDIT_LOGS);
      const constraints: any[] = [];
      if (filters?.affected_user_id) {
        constraints.push(where('affected_user_id', '==', filters.affected_user_id));
      }
      if (filters?.actor_id) {
        constraints.push(where('actor_id', '==', filters.actor_id));
      }
      if (filters?.action) {
        constraints.push(where('action', '==', filters.action));
      }
      constraints.push(orderBy('timestamp', 'desc'));
      constraints.push(limit(maxCount));

      const snap = await getDocs(query(colRef, ...constraints));
      return snap.docs.map((d) => d.data() as PerformanceAuditLog);
    } catch (e) {
      console.warn('Error querying performance_audit_logs from Firestore:', e);
    }
  }

  let list = Object.values(getLocalAuditMap());
  if (filters?.affected_user_id) {
    list = list.filter((l) => l.affected_user_id === filters.affected_user_id);
  }
  if (filters?.actor_id) {
    list = list.filter((l) => l.actor_id === filters.actor_id);
  }
  if (filters?.action) {
    list = list.filter((l) => l.action === filters.action);
  }

  return list
    .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))
    .slice(0, maxCount);
};
