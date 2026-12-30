/**
 * Firestore News Assignment Service
 * Phase 3.5 — Editorial Beat & Assignment Tracking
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
  NewsAssignment,
  CreateAssignmentInput,
  UpdateAssignmentInput,
  AssignmentQueryFilter,
} from '../types/assignment';

const LOCAL_ASSIGNMENTS_KEY = 'vartenora_cached_assignments';

const getLocalAssignments = (): Record<string, NewsAssignment> => {
  try {
    const raw = localStorage.getItem(LOCAL_ASSIGNMENTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalAssignment = (assignment: NewsAssignment): void => {
  try {
    const all = getLocalAssignments();
    all[assignment.id] = assignment;
    localStorage.setItem(LOCAL_ASSIGNMENTS_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Could not cache assignment locally:', e);
  }
};

export const createAssignment = async (input: CreateAssignmentInput): Promise<NewsAssignment> => {
  const id = `asgn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const assignmentData: Omit<NewsAssignment, 'createdAt' | 'updatedAt'> & {
    createdAt: any;
    updatedAt: any;
  } = {
    id,
    title: input.title,
    description: input.description,
    assignedToUserId: input.assignedToUserId,
    assignedToUserName: input.assignedToUserName,
    assignedByUserId: input.assignedByUserId,
    assignedByUserName: input.assignedByUserName,
    categoryId: input.categoryId || null,
    countryId: input.countryId || null,
    stateId: input.stateId || null,
    districtId: input.districtId || null,
    talukaId: input.talukaId || null,
    priority: input.priority || 'normal',
    status: 'assigned',
    deadline: input.deadline || null,
    submittedArticleId: null,
    notes: input.notes || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.ASSIGNMENTS, id);
    await setDoc(docRef, assignmentData);
  }

  const local: NewsAssignment = { ...assignmentData, createdAt: Date.now(), updatedAt: Date.now() };
  saveLocalAssignment(local);
  return local;
};

export const getAssignments = async (filter?: AssignmentQueryFilter): Promise<NewsAssignment[]> => {
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, FIRESTORE_COLLECTIONS.ASSIGNMENTS);
      const constraints: any[] = [];
      if (filter?.assignedToUserId) {
        constraints.push(where('assignedToUserId', '==', filter.assignedToUserId));
      }
      if (filter?.assignedByUserId) {
        constraints.push(where('assignedByUserId', '==', filter.assignedByUserId));
      }
      if (filter?.status) {
        if (Array.isArray(filter.status)) {
          constraints.push(where('status', 'in', filter.status.slice(0, 10)));
        } else {
          constraints.push(where('status', '==', filter.status));
        }
      }
      if (filter?.priority) {
        constraints.push(where('priority', '==', filter.priority));
      }
      constraints.push(orderBy('createdAt', 'desc'));

      const q = query(colRef, ...constraints);
      const snap = await getDocs(q);
      const list: NewsAssignment[] = [];
      snap.forEach((d) => list.push(d.data() as NewsAssignment));
      return list;
    } catch (e) {
      console.warn('Error fetching assignments from Firestore:', e);
    }
  }

  let local = Object.values(getLocalAssignments());
  if (filter?.assignedToUserId) local = local.filter((a) => a.assignedToUserId === filter.assignedToUserId);
  if (filter?.assignedByUserId) local = local.filter((a) => a.assignedByUserId === filter.assignedByUserId);
  if (filter?.status) {
    const st = Array.isArray(filter.status) ? filter.status : [filter.status];
    local = local.filter((a) => st.includes(a.status));
  }
  if (filter?.priority) local = local.filter((a) => a.priority === filter.priority);

  return local.sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
};

export const getAssignmentById = async (id: string): Promise<NewsAssignment | null> => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, FIRESTORE_COLLECTIONS.ASSIGNMENTS, id);
      const snap = await getDoc(docRef);
      if (snap.exists()) return snap.data() as NewsAssignment;
    } catch (e) {
      console.warn('Error fetching assignment by ID:', e);
    }
  }
  return getLocalAssignments()[id] || null;
};

export const updateAssignment = async (
  id: string,
  input: UpdateAssignmentInput
): Promise<NewsAssignment> => {
  const existing = await getAssignmentById(id);
  if (!existing) throw new Error(`Assignment ${id} not found.`);

  const updates = { ...input, updatedAt: serverTimestamp() };
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.ASSIGNMENTS, id);
    await updateDoc(docRef, updates);
  }

  const updated: NewsAssignment = { ...existing, ...input, updatedAt: Date.now() };
  saveLocalAssignment(updated);
  return updated;
};

export const deleteAssignment = async (id: string): Promise<void> => {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, FIRESTORE_COLLECTIONS.ASSIGNMENTS, id);
    await deleteDoc(docRef);
  }
  const all = getLocalAssignments();
  delete all[id];
  localStorage.setItem(LOCAL_ASSIGNMENTS_KEY, JSON.stringify(all));
};
