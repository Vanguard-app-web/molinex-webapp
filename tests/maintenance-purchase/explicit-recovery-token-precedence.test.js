import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPurchaseHarness, recovery, recoveryKey} from '../support/purchase-validation-harness.js';
const h = createPurchaseHarness();
let store;
beforeEach(() => { store = h.reset(); });

test('an explicit trimmed key takes precedence and can recover a different purchase', async () => {
  await store.start('fixture@example.test', 'BASIC');
  h.http.use(({token}) => ({data: {id: 'second-purchase', state: token === 'second-key' ? 'PAID' : 'PENDING_PAYMENT'}}));
  const result = await store.refresh('second-purchase', '  second-key  ');
  assert.equal(result.state, 'PAID');
  assert.equal(h.http.calls.at(-1).token, 'second-key');
  assert.deepEqual(store.saved(), {id: 'second-purchase', token: 'second-key'});
});
test('a rejected explicit key cannot overwrite saved recovery or silently retry with the saved key', async () => {
  await store.start('fixture@example.test', 'BASIC');
  const before = h.http.calls.length;
  h.http.use(() => ({status: 403, data: {}}));
  assert.equal(await store.refresh(recovery.id, 'wrong-explicit-key'), null);
  assert.equal(h.http.calls.length, before + 1);
  assert.equal(h.http.calls.at(-1).token, 'wrong-explicit-key');
  assert.deepEqual(store.saved(), recovery);
});
