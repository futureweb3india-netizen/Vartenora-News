import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isFirebaseTokenVerificationConfigured,
  verifyFirebaseIdToken,
} from '../../server/firebaseAuthMiddleware';

test('rejects empty bearer token immediately', async () => {
  const result = await verifyFirebaseIdToken('');
  assert.equal(result, null);
});

test('never accepts preview HMAC tokens (vpt.*) as Firebase ID tokens', async () => {
  const result = await verifyFirebaseIdToken('vpt.fakePayload.fakeSig');
  assert.equal(result, null);
});

test('rejects malformed JWT token without crashing', async () => {
  const result = await verifyFirebaseIdToken('not.a.valid.jwt');
  assert.equal(result, null);
});

test('reports configuration status cleanly based on environment variables', () => {
  const configured = isFirebaseTokenVerificationConfigured();
  assert.equal(typeof configured, 'boolean');
});
