/**
 * Activity Log TypeScript Models
 * Phase 3.5 — Audit & Activity Logging
 */

export type ActivityActionType =
  | 'user_login'
  | 'user_register'
  | 'user_update'
  | 'role_change'
  | 'article_create'
  | 'article_update'
  | 'article_status_change'
  | 'article_delete'
  | 'comment_create'
  | 'comment_moderated'
  | 'assignment_create'
  | 'assignment_update'
  | 'setting_update'
  | 'ad_create'
  | 'ad_update'
  | 'performance_points_awarded'
  | 'performance_points_reversed'
  | 'trust_score_updated'
  | 'leaderboard_period_published'
  | 'reward_allocated'
  | 'dispute_resolved'
  | 'scoring_rule_updated'
  | 'db_migration_applied'
  | 'db_migration_rolled_back';

export type ActivityEntityType =
  | 'user'
  | 'news'
  | 'category'
  | 'location'
  | 'comment'
  | 'assignment'
  | 'ad'
  | 'settings'
  | 'performance';

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: ActivityActionType;
  entityType: ActivityEntityType;
  entityId?: string | null;
  description: string;
  metadata?: Record<string, any>;
  ipAddress?: string | null;
  createdAt: any;
}

export interface CreateActivityLogInput {
  userId: string;
  userName: string;
  userRole: string;
  action: ActivityActionType;
  entityType: ActivityEntityType;
  entityId?: string | null;
  description: string;
  metadata?: Record<string, any>;
  ipAddress?: string | null;
}

export interface ActivityLogFilter {
  userId?: string;
  action?: ActivityActionType;
  entityType?: string;
  limitCount?: number;
}
