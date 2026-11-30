import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPurchaseHarness, recovery, recoveryKey} from '../support/purchase-validation-harness.js';
const h = createPurchaseHarness();
let store;
beforeEach(() => { store = h.reset(); });

test('paid registration after a reload clears the persisted key for every fresh store', async () => {
  await store.start('fixture@example.test', 'BASIC');
  const reloaded = h.newStore();
  h.http.use(call => ({data: call.method === 'POST' ? {id: 'new-owner', millId: 'new-mill'} : {id: recovery.id, state: 'PAID'}}));
  await reloaded.refresh(recovery.id);
  const registered = await reloaded.register({password: 'fixture-password', fullName: 'Fixture Owner', millName: 'Fixture Mill', millLocation: 'Fixture location'});
  assert.deepEqual(registered, {id: 'new-owner', millId: 'new-mill'});
  assert.equal(h.entries.has(recoveryKey), false);
  assert.equal(h.newStore().saved(), null);
  assert.equal(store.saved(), null, 'an older store must also observe storage cleanup');
  assert.equal(reloaded.purchase, null);
  assert.equal(reloaded.started, null);
  assert.equal(reloaded.recoveryPersisted, false);
  assert.equal(await reloaded.register({password: 'fixture-password'}), null);
  assert.equal(h.http.calls.filter(call => call.path === '/iam/sign-up').length, 1, 'the cleared purchase cannot be reused');
});
