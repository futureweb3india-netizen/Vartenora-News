/**
 * Firestore Database Collection Architecture for Vartenora News
 * Phase 3.5 — Scalable Multi-Tier Indian News Portal Schema
 */

export const FIRESTORE_COLLECTIONS = {
  // 1. Users collection
  USERS: 'users',

  // 2. News / Editorial articles collection
  NEWS: 'news',

  // 3 & 4. Category & Subcategory taxonomy
  CATEGORIES: 'categories',
  SUBCATEGORIES: 'subcategories',

  // 5-9. Dynamic Location Hierarchy (Country -> State -> District -> Taluka/Tehsil -> City/Village)
  COUNTRIES: 'countries',
  STATES: 'states',
  DISTRICTS: 'districts',
  TALUKAS: 'talukas',
  CITIES: 'cities',
  VILLAGES: 'villages',

  // 10. Article Comments & Moderation
  COMMENTS: 'comments',

  // 11. User & Staff Notifications
  NOTIFICATIONS: 'notifications',

  // 12. Editorial Beat Assignments (Reporters & Correspondents)
  ASSIGNMENTS: 'assignments',

  // 13. Advertisements & Banner Campaigns
  ADVERTISEMENTS: 'advertisements',

  // 14. Portal Configuration & Website Settings
  SETTINGS: 'settings',

  // 15. Audit & Activity Logs
  ACTIVITY_LOGS: 'activity_logs',

  // 16-26. Media Performance, Trust Score & Leaderboard System (Additive Migration v1)
  PERFORMANCE_POINT_RULES: 'performance_point_rules',
  PERFORMANCE_POINT_TRANSACTIONS: 'performance_point_transactions',
  USER_PERFORMANCE_SUMMARIES: 'user_performance_summaries',
  TRUST_SCORE_RECORDS: 'trust_score_records',
  TRUST_SCORE_HISTORY: 'trust_score_history',
  LEADERBOARD_PERIODS: 'leaderboard_periods',
  LEADERBOARD_ENTRIES: 'leaderboard_entries',
  REWARD_DEFINITIONS: 'reward_definitions',
  REWARD_ALLOCATIONS: 'reward_allocations',
  PERFORMANCE_DISPUTES: 'performance_disputes',
  PERFORMANCE_AUDIT_LOGS: 'performance_audit_logs',

  // Additive Migration Tracking & Duplicate-Prevention Locks
  PERFORMANCE_MIGRATIONS: 'performance_migrations',
  PERFORMANCE_TX_LOCKS: 'performance_tx_locks',
} as const;

export type FirestoreCollectionKey = keyof typeof FIRESTORE_COLLECTIONS;
export type FirestoreCollectionName = typeof FIRESTORE_COLLECTIONS[FirestoreCollectionKey];
