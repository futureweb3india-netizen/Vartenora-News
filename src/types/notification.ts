/**
 * Notification TypeScript Models
 * Phase 3.5 — User & Staff Notification System
 */

export type NotificationType =
  | 'breaking_news'
  | 'assignment'
  | 'comment_approval'
  | 'article_status'
  | 'system';

export type NotificationTarget = 'all' | 'role' | 'user';

export interface NotificationDocument {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  target: NotificationTarget;
  targetUserId?: string | null;
  targetRole?: string | null;
  linkUrl?: string | null;
  articleId?: string | null;
  isRead: boolean;
  createdAt: any;
  expiresAt?: any | null;
}

export interface CreateNotificationInput {
  title: string;
  message: string;
  type: NotificationType;
  target: NotificationTarget;
  targetUserId?: string | null;
  targetRole?: string | null;
  linkUrl?: string | null;
  articleId?: string | null;
  expiresAt?: any | null;
}

export interface NotificationFilter {
  targetUserId?: string;
  targetRole?: string;
  unreadOnly?: boolean;
  type?: NotificationType;
}
