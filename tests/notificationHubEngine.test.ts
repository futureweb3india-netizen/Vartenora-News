import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createEmptyNotificationHubState,
  getNotificationPreferences,
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
  pushUnifiedNotification,
  updateNotificationPreferences,
} from '../server/notificationHubEngine';

test('notifications are owner-isolated, deduplicated by idempotencyKey, and filterable', () => {
  const state = createEmptyNotificationHubState();

  const n1 = pushUnifiedNotification(state, {
    recipientUid: 'alice',
    module: 'roles',
    titleHi: 'भूमिका स्वीकृत',
    titleEn: 'Role Approved',
    bodyHi: 'फ्रीलांसर भूमिका सक्रिय है।',
    bodyEn: 'Freelancer role is active.',
    idempotencyKey: 'role_alice_fl',
  });
  const n1Dup = pushUnifiedNotification(state, {
    recipientUid: 'alice',
    module: 'roles',
    titleHi: 'डुप्लीकेट',
    titleEn: 'Duplicate',
    bodyHi: 'Skip me',
    bodyEn: 'Skip me',
    idempotencyKey: 'role_alice_fl',
  });
  assert.equal(n1.id, n1Dup.id);

  const bobList = listNotificationsForUser(state, 'bob');
  assert.equal(bobList.items.some((x) => x.id === n1.id), false);

  // Bob cannot mark Alice's notification as read
  assert.throws(() => markNotificationRead(state, 'bob', n1.id), /FORBIDDEN_NOTIFICATION_ACCESS/);

  // Alice filters by module and marks read
  const roleOnly = listNotificationsForUser(state, 'alice', { module: 'roles' });
  assert.equal(roleOnly.items.length, 1);
  markNotificationRead(state, 'alice', n1.id);
  assert.equal(listNotificationsForUser(state, 'alice', { module: 'roles', unreadOnly: true }).items.length, 0);
});

test('markAllNotificationsRead and notification preferences validate safely', () => {
  const state = createEmptyNotificationHubState();
  const initial = listNotificationsForUser(state, 'user-1');
  assert.ok(initial.seeded);
  assert.ok(initial.unreadCount >= 2);

  const count = markAllNotificationsRead(state, 'user-1');
  assert.equal(count, initial.unreadCount);
  assert.equal(listNotificationsForUser(state, 'user-1').unreadCount, 0);

  const updated = updateNotificationPreferences(state, 'user-1', {
    preferredLanguage: 'en',
    emailDigest: true,
    mutedModules: ['vigyapan', 'invalid_module_ignored' as any],
  });
  assert.equal(updated.preferredLanguage, 'en');
  assert.equal(updated.emailDigest, true);
  assert.deepEqual(updated.mutedModules, ['vigyapan']);
  assert.equal(getNotificationPreferences(state, 'user-1').preferredLanguage, 'en');
});
