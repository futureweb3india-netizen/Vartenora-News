/**
 * Editorial Assignments TypeScript Models
 * Phase 3.5 — Reporter & Correspondent Beat Management
 */

export type AssignmentStatus =
  | 'assigned'
  | 'in_progress'
  | 'submitted'
  | 'completed'
  | 'cancelled';

export type AssignmentPriority = 'low' | 'normal' | 'high' | 'urgent';

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, { hi: string; en: string }> = {
  assigned: { hi: 'आवंटित (Assigned)', en: 'Assigned' },
  in_progress: { hi: 'प्रगति पर (In Progress)', en: 'In Progress' },
  submitted: { hi: 'प्रस्तुत (Submitted)', en: 'Submitted' },
  completed: { hi: 'पूर्ण (Completed)', en: 'Completed' },
  cancelled: { hi: 'रद्द (Cancelled)', en: 'Cancelled' },
};

export const ASSIGNMENT_PRIORITY_LABELS: Record<AssignmentPriority, { hi: string; en: string }> = {
  low: { hi: 'सामान्य से कम (Low)', en: 'Low' },
  normal: { hi: 'सामान्य (Normal)', en: 'Normal' },
  high: { hi: 'उच्च (High)', en: 'High' },
  urgent: { hi: 'अति आवश्यक (Urgent)', en: 'Urgent' },
};

export interface NewsAssignment {
  id: string;
  title: string;
  description: string;
  assignedToUserId: string;
  assignedToUserName: string;
  assignedByUserId: string;
  assignedByUserName: string;
  categoryId?: string | null;
  countryId?: string | null;
  stateId?: string | null;
  districtId?: string | null;
  talukaId?: string | null;
  priority: AssignmentPriority;
  status: AssignmentStatus;
  deadline?: any | null;
  submittedArticleId?: string | null;
  notes?: string | null;
  createdAt: any;
  updatedAt: any;
}

export interface CreateAssignmentInput {
  title: string;
  description: string;
  assignedToUserId: string;
  assignedToUserName: string;
  assignedByUserId: string;
  assignedByUserName: string;
  categoryId?: string | null;
  countryId?: string | null;
  stateId?: string | null;
  districtId?: string | null;
  talukaId?: string | null;
  priority?: AssignmentPriority;
  deadline?: any | null;
  notes?: string | null;
}

export interface UpdateAssignmentInput {
  title?: string;
  description?: string;
  assignedToUserId?: string;
  assignedToUserName?: string;
  priority?: AssignmentPriority;
  status?: AssignmentStatus;
  deadline?: any | null;
  submittedArticleId?: string | null;
  notes?: string | null;
}

export interface AssignmentQueryFilter {
  assignedToUserId?: string;
  assignedByUserId?: string;
  status?: AssignmentStatus | AssignmentStatus[];
  priority?: AssignmentPriority;
  stateId?: string;
  districtId?: string;
}
