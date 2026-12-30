import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const readText = (relPath: string): string =>
  fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');

const stripComments = (src: string): string => src.replace(/\/\/.*$/gm, '');

const countBalancedBraces = (src: string): number => {
  const clean = stripComments(src);
  let depth = 0;
  for (const ch of clean) {
    if (ch === '{') depth += 1;
    if (ch === '}') depth -= 1;
    assert.ok(depth >= 0, 'Unbalanced closing brace detected in rules file');
  }
  return depth;
};

test('firestore.rules and storage.rules have valid rules_version and balanced braces', () => {
  for (const file of ['firestore.rules', 'DRAFT_firestore.rules', 'storage.rules', 'DRAFT_storage.rules']) {
    const content = readText(file);
    assert.match(content, /^rules_version = '2';/, `${file} must declare rules_version = '2'`);
    assert.equal(countBalancedBraces(content), 0, `${file} must have balanced braces`);
  }
});

test('firestore.rules blocks public news/ad counter tampering, guest comments, and client audit forgery', () => {
  const rules = stripComments(readText('firestore.rules'));

  // News update restricted to editor or owning reporter on draft/rejected
  const newsBlock = rules.slice(rules.indexOf('match /news/{articleId}'), rules.indexOf('match /categories/{categoryId}'));
  assert.doesNotMatch(newsBlock, /request\.auth == null/, 'news rules must not grant unauthenticated writes');
  assert.doesNotMatch(newsBlock, /views.*commentsCount/, 'news rules must not allow public counter updates');

  // Comments require active authenticated user matching userId
  const commentsBlock = rules.slice(rules.indexOf('match /comments/{commentId}'), rules.indexOf('match /notifications/{notificationId}'));
  assert.match(commentsBlock, /allow create: if isValidId\(commentId\) && isActiveUser\(\) && isValidCommentCreate\(incoming\(\)\);/);
  assert.doesNotMatch(commentsBlock, /userId == null/);

  // Advertisements writable only by admin
  const adsBlock = rules.slice(rules.indexOf('match /advertisements/{adId}'), rules.indexOf('match /settings/{settingDoc}'));
  assert.match(adsBlock, /allow create, update, delete: if isAdmin\(\);/);

  // Audit logs immutable and server-only
  const activityBlock = rules.slice(rules.indexOf('match /activity_logs/{logId}'), rules.indexOf('match /activityLogs/{logId}'));
  assert.match(activityBlock, /allow create, update, delete: if false;/);

  const perfAuditBlock = rules.slice(rules.indexOf('match /performance_audit_logs/{logId}'), rules.indexOf('match /performance_migrations/{migrationId}'));
  assert.match(perfAuditBlock, /allow create, update, delete: if false;/);
});

test('firestore.rules covers all core and additive platform collections with default deny', () => {
  const rules = readText('firestore.rules');
  const requiredMatches = [
    'match /users/{userId}',
    'match /user_roles/{roleAssignmentId}',
    'match /news/{articleId}',
    'match /comments/{commentId}',
    'match /advertisements/{adId}',
    'match /activity_logs/{logId}',
    'match /performance_point_rules/{ruleId}',
    'match /performance_point_transactions/{txId}',
    'match /trust_score_records/{userId}',
    'match /leaderboard_entries/{entryId}',
    'match /reward_allocations/{allocationId}',
    'match /performance_audit_logs/{logId}',
    'match /earning_wallets/{userId}',
    'match /earnings_records/{recordId}',
    'match /earnings_transactions/{txId}',
    'match /earnings_disputes/{disputeId}',
    'match /earnings_audit_logs/{logId}',
    'match /directory_slots/{slotId}',
    'match /vacancy_applications/{appId}',
    'match /vigyapan_campaigns/{campaignId}',
    'match /vigyapan_rate_cards/{cardId}',
    'match /career_applications/{appId}',
    'match /civic_issues/{issueId}',
    'match /freelance_gigs/{gigId}',
    'match /freelance_proposals/{proposalId}',
    'match /freelance_contracts/{contractId}',
    'match /business_profiles/{bizId}',
    'match /skill_courses/{courseId}',
    'match /skill_enrollments/{enrollmentId}',
    'match /skill_certificates/{certId}',
    'match /message_threads/{threadId}',
    'match /{document=**}',
  ];

  for (const needle of requiredMatches) {
    assert.ok(rules.includes(needle), `firestore.rules missing ${needle}`);
  }
});

test('firestore.rules allows safe admin updates without role escalation and blocks escrow wallets', () => {
  const rules = readText('firestore.rules');

  // Admin can update non-admin/non-super_admin users only with unchanged role
  const usersBlock = rules.slice(rules.indexOf('match /users/{userId}'), rules.indexOf('match /public/{docId}'));
  assert.match(usersBlock, /!\(existing\(\)\.role in \['super_admin', 'admin'\]\)/);
  assert.match(usersBlock, /incoming\(\)\.role == existing\(\)\.role/);

  // Stored-value wallet disabled
  const walletBlock = rules.slice(rules.indexOf('match /earning_wallets/{userId}'), rules.indexOf('match /earnings_records/{recordId}'));
  assert.match(walletBlock, /allow read, write: if false;/);

  // Vigyapan 3-tier validation
  assert.match(rules, /data\.adType in \['text', 'image_text', 'video_text'\]/);
});

test('storage.rules and DRAFT_storage.rules enforce ownership on classifieds media and block SVG uploads', () => {
  for (const file of ['storage.rules', 'DRAFT_storage.rules']) {
    const rules = stripComments(readText(file));
    const classifiedsBlock = rules.slice(
      rules.indexOf('match /media/classifieds/{campaignId}/{fileName}'),
      rules.indexOf('match /media/business/{bizId}/{fileName}')
    );
    assert.match(classifiedsBlock, /submittedByUid == request\.auth\.uid/, `${file} must enforce campaign ownership`);
    assert.match(classifiedsBlock, /isVideoMp4\(\) && maxBytes\(50\)/, `${file} must cap MP4 video uploads`);
    assert.doesNotMatch(rules, /svg/i, `${file} must not permit SVG uploads`);
    assert.match(rules, /match \/\{allPaths=\*\*\}/, `${file} must end with default deny`);
  }
});

test('client auth source contains zero hardcoded plaintext staff passwords', () => {
  for (const file of [
    'src/services/userService.ts',
    'src/context/AuthContext.tsx',
    'src/components/auth/AuthModal.tsx',
  ]) {
    const src = readText(file);
    for (const bad of ["'admin123'", "'editor123'", "'reporter123'", "'user123'"]) {
      assert.ok(!src.includes(bad), `${file} must not contain hardcoded password ${bad}`);
    }
  }
});
