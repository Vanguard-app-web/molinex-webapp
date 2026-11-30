import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPurchaseHarness, recovery, recoveryKey} from '../support/purchase-validation-harness.js';
const h = createPurchaseHarness();
let store;
beforeEach(() => { store = h.reset(); });

test('status refresh after reload uses the saved key without needing it in the return URL', async () => {
  await store.start('fixture@example.test', 'BASIC');
  const reloaded = h.newStore();
  h.http.use(() => ({data: {id: recovery.id, state: 'PENDING_PAYMENT', email: 'fixture@example.test'}}));
  const status = await reloaded.refresh(recovery.id);
  assert.equal(status.state, 'PENDING_PAYMENT');
  assert.deepEqual(reloaded.purchase, status);
  assert.equal(h.http.calls.at(-1).token, recovery.token);
  assert.equal(h.http.calls.at(-1).path, '/commercial/purchases/' + recovery.id);
  assert.deepEqual(reloaded.saved(), recovery);
});
test('a mismatched status response cannot replace recovered purchase state', async () => {
  await store.start('fixture@example.test', 'BASIC');
  h.http.use(() => ({data: {id: 'another-purchase', state: 'PAID'}}));
  const reloaded = h.newStore();
  assert.equal(await reloaded.refresh(recovery.id), null);
  assert.equal(reloaded.purchase, null);
  assert.equal(reloaded.error, 'api-errors.invalid-data');
  assert.deepEqual(reloaded.saved(), recovery);
});
