/**
 * Freelance Work Marketplace — Shared Types, Categories & Lifecycle Constants
 *
 * Uses existing Firebase Auth UIDs (`users/{uid}`) and integer-paise amounts.
 * Real payment transfers are NOT executed in this phase (simulated ledger status only).
 */

export type WorkCategoryId =
  | 'news_reporting'
  | 'photography'
  | 'videography'
  | 'video_editing'
  | 'graphic_design'
  | 'content_writing'
  | 'translation'
  | 'typing'
  | 'data_entry'
  | 'social_media_management'
  | 'digital_marketing'
  | 'product_photography'
  | 'agriculture_services'
  | 'education_tutoring'
  | 'local_business_promotion'
  | 'event_coverage'
  | 'remote_professional_services';

export interface WorkCategoryMeta {
  id: WorkCategoryId;
  labelEn: string;
  labelHi: string;
}

export const WORK_CATEGORIES: readonly WorkCategoryMeta[] = [
  { id: 'news_reporting', labelEn: 'News reporting', labelHi: 'समाचार रिपोर्टिंग' },
  { id: 'photography', labelEn: 'Photography', labelHi: 'फोटोग्राफी' },
  { id: 'videography', labelEn: 'Videography', labelHi: 'वीडियोग्राफी' },
  { id: 'video_editing', labelEn: 'Video editing', labelHi: 'वीडियो एडिटिंग' },
  { id: 'graphic_design', labelEn: 'Graphic design', labelHi: 'ग्राफिक डिज़ाइन' },
  { id: 'content_writing', labelEn: 'Content writing', labelHi: 'कंटेंट लेखन' },
  { id: 'translation', labelEn: 'Translation', labelHi: 'अनुवाद' },
  { id: 'typing', labelEn: 'Typing', labelHi: 'टाइपिंग' },
  { id: 'data_entry', labelEn: 'Data entry', labelHi: 'डेटा एंट्री' },
  { id: 'social_media_management', labelEn: 'Social media management', labelHi: 'सोशल मीडिया प्रबंधन' },
  { id: 'digital_marketing', labelEn: 'Digital marketing', labelHi: 'डिजिटल मार्केटिंग' },
  { id: 'product_photography', labelEn: 'Product photography', labelHi: 'प्रोडक्ट फोटोग्राफी' },
  { id: 'agriculture_services', labelEn: 'Agriculture-related services', labelHi: 'कृषि सेवाएँ' },
  { id: 'education_tutoring', labelEn: 'Education and tutoring', labelHi: 'शिक्षा व ट्यूटरिंग' },
  { id: 'local_business_promotion', labelEn: 'Local business promotion', labelHi: 'स्थानीय व्यवसाय प्रचार' },
  { id: 'event_coverage', labelEn: 'Event coverage', labelHi: 'कार्यक्रम कवरेज' },
  { id: 'remote_professional_services', labelEn: 'Remote professional services', labelHi: 'रिमोट पेशेवर सेवाएँ' },
];

export const WORK_CATEGORY_MAP: Record<WorkCategoryId, WorkCategoryMeta> = Object.fromEntries(
  WORK_CATEGORIES.map((c) => [c.id, c])
) as Record<WorkCategoryId, WorkCategoryMeta>;

export type WorkLifecycleStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'APPLICATIONS_OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'REVISION_REQUESTED'
  | 'ACCEPTED'
  | 'COMPLETED'
  | 'PAYMENT_PROCESSING'
  | 'PAID'
  | 'DISPUTED';

export const WORK_STATUS_LABELS: Record<WorkLifecycleStatus, { en: string; hi: string }> = {
  DRAFT: { en: 'Draft', hi: 'ड्राफ्ट' },
  PUBLISHED: { en: 'Published', hi: 'प्रकाशित' },
  APPLICATIONS_OPEN: { en: 'Open for Applications', hi: 'आवेदन खुले' },
  ASSIGNED: { en: 'Assigned', hi: 'आवंटित' },
  IN_PROGRESS: { en: 'In Progress', hi: 'कार्य प्रगति पर' },
  SUBMITTED: { en: 'Submitted', hi: 'सुपुर्द (समीक्षारत)' },
  REVISION_REQUESTED: { en: 'Revision Requested', hi: 'सुधार आवश्यक' },
  ACCEPTED: { en: 'Accepted', hi: 'स्वीकृत' },
  COMPLETED: { en: 'Completed', hi: 'पूर्ण' },
  PAYMENT_PROCESSING: { en: 'Payment Processing (Simulated)', hi: 'भुगतान प्रक्रिया में (सिम्युलेटेड)' },
  PAID: { en: 'Paid (Simulated)', hi: 'भुगतान पूर्ण (सिम्युलेटेड)' },
  DISPUTED: { en: 'Disputed', hi: 'विवादित' },
};

export type ApplicationStatus = 'submitted' | 'shortlisted' | 'assigned' | 'rejected' | 'withdrawn';
export type DeliverableStatus = 'submitted' | 'revision_requested' | 'accepted' | 'rejected';
export type WorkMode = 'remote' | 'onsite' | 'hybrid' | 'field';

export const ALLOWED_DELIVERABLE_MIME_TYPES: readonly string[] = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const MAX_DELIVERABLE_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export interface WorkHistoryEvent {
  id: string;
  at: string;
  actorUid: string;
  actorLabel: string;
  action: string;
  fromStatus?: WorkLifecycleStatus;
  toStatus?: WorkLifecycleStatus;
  note?: string;
}

export interface AgreedAmountRevision {
  id: string;
  requestedByUid: string;
  previousAmountPaise: number;
  proposedAmountPaise: number;
  reason: string;
  status: 'pending' | 'accepted' | 'rejected';
  respondedByUid?: string;
  createdAt: string;
  respondedAt?: string;
}

export interface WorkPost {
  id: string;
  clientUid: string;
  clientDisplayName: string; // Public non-PII label only (no private email/phone!)
  title: string;
  description: string;
  category: WorkCategoryId;
  workMode: WorkMode;
  stateId: string;
  districtName: string;
  skillsRequired: string[];
  budgetMinPaise: number;
  budgetMaxPaise: number;
  agreedAmountPaise: number | null; // Locked once ASSIGNED; changes ONLY via mutual Agreement!
  agreedAmountHistory: AgreedAmountRevision[];
  deadlineDate: string;
  status: WorkLifecycleStatus;
  assignedFreelancerUid: string | null;
  assignedFreelancerName: string | null;
  assignedApplicationId: string | null;
  applicationsCount: number;
  deliverablesCount: number;
  history: WorkHistoryEvent[];
  isTestData?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Public view omits clientUid-sensitive contact fields & private internal records */
export type PublicWorkSummary = Omit<WorkPost, 'history' | 'agreedAmountHistory'> & {
  historyCount: number;
};

export interface WorkApplication {
  id: string; // Deterministic `${workId}_${applicantUid}` — enforces 1 application per user per job
  workId: string;
  clientUid: string;
  applicantUid: string;
  applicantName: string;
  coverLetter: string;
  quotedAmountPaise: number;
  estimatedDays: number;
  portfolioUrl?: string;
  status: ApplicationStatus;
  clientNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeliverableFileMeta {
  name: string;
  mimeType: string;
  sizeBytes: number;
  storagePath?: string; // Firebase Storage path `/private/contracts/{workId}/...`
}

export interface WorkDeliverable {
  id: string;
  workId: string;
  version: number;
  submittedByUid: string;
  submittedByName: string;
  summary: string;
  externalUrl?: string;
  files: DeliverableFileMeta[];
  status: DeliverableStatus;
  reviewerNote?: string;
  reviewedByUid?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface WorkDispute {
  id: string;
  workId: string;
  workTitle: string;
  raisedByUid: string;
  raisedByName: string;
  respondentUid: string;
  reason: string;
  evidenceUrl?: string;
  status: 'open' | 'under_review' | 'resolved_client' | 'resolved_freelancer' | 'resolved_split';
  resolutionNote?: string;
  resolvedByUid?: string;
  previousWorkStatus: WorkLifecycleStatus;
  createdAt: string;
  resolvedAt?: string;
}

export interface WorkFeedback {
  id: string; // Deterministic `${workId}_${reviewerUid}`
  workId: string;
  reviewerUid: string;
  reviewerName: string;
  revieweeUid: string;
  rating: number; // 1..5
  comment: string;
  createdAt: string;
}

export function formatInrFromPaise(paise: number): string {
  const rupees = Math.round(paise) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}
