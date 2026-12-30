import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Unified Notification Center Engine
 * Persists per-user notifications & channel/language preferences across
 * News, Marketplace, Vigyapan, Earnings, Ecosystem, Roles, and Disputes.
 */

export type NotificationModule =
  | 'news'
  | 'marketplace'
  | 'vigyapan'
  | 'earnings'
  | 'ecosystem'
  | 'roles'
  | 'disputes';

export interface UnifiedNotification {
  id: string;
  recipientUid: string;
  module: NotificationModule;
  titleHi: string;
  titleEn: string;
  bodyHi: string;
  bodyEn: string;
  actionView?: string;
  actionTab?: string;
  read: boolean;
  idempotencyKey?: string;
  createdAt: string;
}

export interface NotificationPreferences {
  preferredLanguage: 'hi' | 'en';
  emailDigest: boolean;
  mutedModules: NotificationModule[];
  updatedAt: string;
}

export interface NotificationHubState {
  items: UnifiedNotification[];
  preferences: Record<string, NotificationPreferences>;
  idempotencyKeys: Record<string, string>;
}

const DATA_FILE = path.resolve(process.cwd(), 'data', 'notifications_ledger.json');
const VALID_MODULES: NotificationModule[] = [
  'news',
  'marketplace',
  'vigyapan',
  'earnings',
  'ecosystem',
  'roles',
  'disputes',
];

export const defaultNotificationPrefs = (): NotificationPreferences => ({
  preferredLanguage: 'hi',
  emailDigest: false,
  mutedModules: [],
  updatedAt: new Date().toISOString(),
});

export function createEmptyNotificationHubState(): NotificationHubState {
  return {
    items: [],
    preferences: {},
    idempotencyKeys: {},
  };
}

export function loadNotificationHubState(filePath = DATA_FILE): NotificationHubState {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as NotificationHubState;
      if (parsed && Array.isArray(parsed.items) && parsed.preferences && parsed.idempotencyKeys) {
        return parsed;
      }
    }
  } catch {
    // initialize clean
  }
  return createEmptyNotificationHubState();
}

export function saveNotificationHubState(state: NotificationHubState, filePath = DATA_FILE): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  } catch (err) {
    console.warn('Could not persist notifications hub ledger:', err);
  }
}

export function pushUnifiedNotification(
  state: NotificationHubState,
  input: Omit<UnifiedNotification, 'id' | 'read' | 'createdAt'>
): UnifiedNotification {
  if (!input.recipientUid) throw new Error('INVALID_RECIPIENT');
  if (!VALID_MODULES.includes(input.module)) throw new Error('INVALID_MODULE');
  if (input.idempotencyKey && state.idempotencyKeys[input.idempotencyKey]) {
    const existing = state.items.find((n) => n.id === state.idempotencyKeys[input.idempotencyKey]);
    if (existing) return existing;
  }

  const item: UnifiedNotification = {
    ...input,
    id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
    titleHi: String(input.titleHi || '').trim().slice(0, 180),
    titleEn: String(input.titleEn || '').trim().slice(0, 180),
    bodyHi: String(input.bodyHi || '').trim().slice(0, 400),
    bodyEn: String(input.bodyEn || '').trim().slice(0, 400),
    read: false,
    createdAt: new Date().toISOString(),
  };

  state.items.unshift(item);
  if (input.idempotencyKey) {
    state.idempotencyKeys[input.idempotencyKey] = item.id;
  }
  if (state.items.length > 2000) {
    state.items = state.items.slice(0, 2000);
  }
  return item;
}

function ensureWelcomeNotifications(state: NotificationHubState, uid: string): boolean {
  const hasAny = state.items.some((n) => n.recipientUid === uid);
  if (hasAny) return false;
  const keyBase = `welcome_${uid}`;
  pushUnifiedNotification(state, {
    recipientUid: uid,
    module: 'ecosystem',
    titleHi: 'अवसर मैचिंग व कौशल केंद्र सक्रिय',
    titleEn: 'Opportunity Matching & Skills Hub Active',
    bodyHi: 'अपने कौशल व ज़िले के आधार पर सत्यापित काम, कोर्स और स्थानीय व्यापार के सुझाव देखें।',
    bodyEn: 'Explore skill-matched work, verifiable courses, and local businesses based on your region.',
    actionView: 'ecosystem',
    actionTab: 'matches',
    idempotencyKey: `${keyBase}_eco`,
  });
  pushUnifiedNotification(state, {
    recipientUid: uid,
    module: 'vigyapan',
    titleHi: 'विज्ञापन प्रबंधन व प्रतिस्थापन सुविधा',
    titleEn: 'Ad Management & Slot Replacement Ready',
    bodyHi: 'अब आप अपने विज्ञापन को सीधे संपादित, बंद, नवीनीकृत या उसी स्थान पर बदल सकते हैं।',
    bodyEn: 'You can now edit, pause, close, renew, or replace your active ads in the same slot.',
    actionView: 'user-portal',
    actionTab: 'ads',
    idempotencyKey: `${keyBase}_vig`,
  });
  return true;
}

export function listNotificationsForUser(
  state: NotificationHubState,
  uid: string,
  options: { module?: string; unreadOnly?: boolean; limit?: number } = {}
): {
  items: UnifiedNotification[];
  unreadCount: number;
  seeded: boolean;
} {
  const seeded = ensureWelcomeNotifications(state, uid);
  const maxItems = Math.max(1, Math.min(100, Math.round(options.limit || 40)));
  const own = state.items.filter((n) => n.recipientUid === uid);
  const unreadCount = own.filter((n) => !n.read).length;

  const filtered = own.filter((n) => {
    if (options.unreadOnly && n.read) return false;
    if (options.module && options.module !== 'all' && n.module !== options.module) return false;
    return true;
  });

  return {
    items: filtered.slice(0, maxItems),
    unreadCount,
    seeded,
  };
}

export function markNotificationRead(
  state: NotificationHubState,
  uid: string,
  notificationId: string
): UnifiedNotification {
  const found = state.items.find((n) => n.id === notificationId);
  if (!found) throw new Error('NOTIFICATION_NOT_FOUND');
  if (found.recipientUid !== uid) throw new Error('FORBIDDEN_NOTIFICATION_ACCESS');
  found.read = true;
  return found;
}

export function markAllNotificationsRead(state: NotificationHubState, uid: string): number {
  let updated = 0;
  for (const n of state.items) {
    if (n.recipientUid === uid && !n.read) {
      n.read = true;
      updated += 1;
    }
  }
  return updated;
}

export function getNotificationPreferences(state: NotificationHubState, uid: string): NotificationPreferences {
  return state.preferences[uid] || defaultNotificationPrefs();
}

export function updateNotificationPreferences(
  state: NotificationHubState,
  uid: string,
  patch: Partial<{ preferredLanguage: string; emailDigest: boolean; mutedModules: string[] }>
): NotificationPreferences {
  const current = getNotificationPreferences(state, uid);
  const nextLang = patch.preferredLanguage === 'en' ? 'en' : patch.preferredLanguage === 'hi' ? 'hi' : current.preferredLanguage;
  const muted = Array.isArray(patch.mutedModules)
    ? patch.mutedModules.filter((m): m is NotificationModule => VALID_MODULES.includes(m as NotificationModule))
    : current.mutedModules;

  const saved: NotificationPreferences = {
    preferredLanguage: nextLang,
    emailDigest: typeof patch.emailDigest === 'boolean' ? patch.emailDigest : current.emailDigest,
    mutedModules: [...new Set(muted)],
    updatedAt: new Date().toISOString(),
  };
  state.preferences[uid] = saved;
  return saved;
}
