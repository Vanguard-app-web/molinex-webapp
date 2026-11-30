import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPurchaseHarness, recovery, recoveryKey} from '../support/purchase-validation-harness.js';
const h = createPurchaseHarness();
let store;
beforeEach(() => { store = h.reset(); });

test('a fresh store recovers a checkout started before the simulated page reload', async () => {
  h.entries.set(recoveryKey, JSON.stringify({id: 'old-purchase', token: 'old-key'}));
  const started = await store.start('fixture@example.test', 'BASIC');
  const reloaded = h.newStore();
  assert.equal(started.id, recovery.id);
  assert.deepEqual(reloaded.saved(), recovery);
  assert.equal(reloaded.started, null, 'checkout UI state does not need to survive a reload');
  assert.equal(reloaded.purchase, null);
  assert.equal(h.http.calls[0].token, undefined, 'starting a new purchase cannot send the previous recovery key');
  assert.equal(JSON.stringify([...h.entries.values()]).includes('old-key'), false);
});
test('a failed replacement checkout leaves the original recovery reference usable', async () => {
  await store.start('fixture@example.test', 'BASIC');
  h.http.use(() => ({status: 503, data: {}}));
  assert.equal(await store.start('second@example.test', 'ENTERPRISE'), null);
  assert.deepEqual(h.newStore().saved(), recovery);
  assert.equal(store.started.id, recovery.id);
});
