import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPurchaseHarness, recovery, recoveryKey} from '../support/purchase-validation-harness.js';
const h = createPurchaseHarness();
let store;
beforeEach(() => { store = h.reset(); });

test('a rejected registration survives another reload and can be retried without a second checkout', async () => {
  h.entries.set(recoveryKey, JSON.stringify(recovery));
  h.http.use(call => call.method === 'POST' ? {status: 409, data: {code: 'EMAIL_ALREADY_REGISTERED'}} : {data: {id: recovery.id, state: 'PAID'}});
  await store.refresh(recovery.id);
  assert.equal(await store.register({password: 'fixture-password'}), null);
  assert.equal(store.error, 'api-errors.email-registered');
  assert.deepEqual(h.newStore().saved(), recovery);
  const retry = h.newStore();
  h.http.use(call => ({data: call.method === 'POST' ? {id: 'retry-owner'} : {id: recovery.id, state: 'PAID'}}));
  await retry.refresh(recovery.id);
  assert.deepEqual(await retry.register({password: 'fixture-password'}), {id: 'retry-owner'});
  assert.equal(h.http.calls.filter(call => call.path === '/commercial/purchases').length, 0);
});
test('a failed payment recheck prevents the registration request and retains its recovery key', async () => {
  h.http.use(() => ({data: {id: recovery.id, state: 'PAID'}}));
  await store.refresh(recovery.id, recovery.token);
  h.http.use(() => ({status: 503, data: {}}));
  assert.equal(await store.register({password: 'fixture-password'}), null);
  assert.equal(h.http.calls.filter(call => call.method === 'POST').length, 0);
  assert.deepEqual(store.saved(), recovery);
  assert.equal(store.busy, false);
});
