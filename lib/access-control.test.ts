import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_PASSCODE,
  canEditSystemPrompt,
  consumeQuota,
  createAuthSession,
  getModelById,
  getQuotaHaloState,
  MAGPIE_MODELS,
  validateSixDigitPasscode,
} from './access-control';

test('validateSixDigitPasscode distinguishes invalid, user, and admin codes', () => {
  assert.equal(validateSixDigitPasscode('12345').valid, false);
  assert.equal(validateSixDigitPasscode('abcdef').valid, false);
  assert.equal(validateSixDigitPasscode('').valid, false);

  const userRes = validateSixDigitPasscode('882046');
  assert.equal(userRes.valid, true);
  assert.equal(userRes.role, 'user');

  const adminRes = validateSixDigitPasscode(ADMIN_PASSCODE);
  assert.equal(adminRes.valid, true);
  assert.equal(adminRes.role, 'admin');
});

test('only admin role can edit system prompt', () => {
  assert.equal(canEditSystemPrompt('guest'), false);
  assert.equal(canEditSystemPrompt('user'), false);
  assert.equal(canEditSystemPrompt('admin'), true);
});

test('consumeQuota deducts credits accurately and blocks when exhausted', () => {
  const guest = createAuthSession('guest');
  assert.equal(guest.remainingQuota, 30);

  const step1 = consumeQuota(guest, 4);
  assert.equal(step1.allowed, true);
  assert.equal(step1.nextSession.remainingQuota, 26);

  const nearlyEmpty = { ...guest, remainingQuota: 1 };
  const blocked = consumeQuota(nearlyEmpty, 2);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.nextSession.remainingQuota, 1);

  const admin = createAuthSession('admin', ADMIN_PASSCODE);
  const adminUse = consumeQuota(admin, 100);
  assert.equal(adminUse.allowed, true);
  assert.equal(adminUse.nextSession.remainingQuota, admin.remainingQuota);
});

test('getQuotaHaloState maps remaining ratio to visual halo tiers', () => {
  const guest = createAuthSession('guest');
  assert.equal(getQuotaHaloState(guest).tier, 'high');
  assert.equal(getQuotaHaloState({ ...guest, remainingQuota: 12 }).tier, 'medium');
  assert.equal(getQuotaHaloState({ ...guest, remainingQuota: 5 }).tier, 'low');
  assert.equal(getQuotaHaloState({ ...guest, remainingQuota: 0 }).tier, 'empty');

  const admin = createAuthSession('admin', ADMIN_PASSCODE);
  assert.equal(getQuotaHaloState(admin).tier, 'admin');
  assert.equal(getQuotaHaloState(admin).ratio, 1);
});

test('invented Magpie models catalog is complete and resolvable', () => {
  assert.ok(MAGPIE_MODELS.length >= 4);
  assert.equal(getModelById('magpie-vision-x').supportsImageFocus, true);
  assert.equal(getModelById('unknown-model').id, 'magpie-4-omni');
});
