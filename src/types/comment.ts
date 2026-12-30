/**
 * Comment TypeScript Models & Moderation Statuses
 * Phase 3.5 — Firestore Database Foundation
 */

export type CommentStatus = 'pending' | 'approved' | 'rejected' | 'spam';

export const COMMENT_STATUS_LABELS: Record<CommentStatus, { hi: string; en: string }> = {
  pending: { hi: 'प्रतीक्षारत (Pending)', en: 'Pending' },
  approved: { hi: 'स्वीकृत (Approved)', en: 'Approved' },
  rejected: { hi: 'अस्वीकृत (Rejected)', en: 'Rejected' },
  spam: { hi: 'स्पैम (Spam)', en: 'Spam' },
};

export interface CommentDocument {
  id: string;
  articleId: string;
  userId?: string | null;
  userName: string;
  userEmail?: string | null;
  userAvatar?: string | null;
  content: string;
  status: CommentStatus;
  parentId?: string | null; // For threaded comments/replies
  likes: number;
  reportsCount: number;
  ipAddress?: string | null;
  moderatedBy?: string | null;
  moderatedAt?: any | null;
  createdAt: any;
  updatedAt: any;
}

export interface CreateCommentInput {
  articleId: string;
  userId?: string | null;
  userName: string;
  userEmail?: string | null;
  userAvatar?: string | null;
  content: string;
  parentId?: string | null;
  ipAddress?: string | null;
  status?: CommentStatus;
}

export interface UpdateCommentInput {
  content?: string;
  status?: CommentStatus;
  moderatedBy?: string | null;
  moderatedAt?: any | null;
}

export interface CommentQueryFilter {
  articleId?: string;
  userId?: string;
  status?: CommentStatus;
  parentId?: string | null;
}
