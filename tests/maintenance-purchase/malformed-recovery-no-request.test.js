import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPurchaseHarness, recovery, recoveryKey} from '../support/purchase-validation-harness.js';
const h = createPurchaseHarness();
let store;
beforeEach(() => { store = h.reset(); });

test('malformed persisted recovery never causes a status request without credentials', async () => {
  const malformed = ['{', 'null', '[]', '{}', '"text"', JSON.stringify({id: recovery.id}),
    JSON.stringify({id: '', token: 'key'}), JSON.stringify({id: recovery.id, token: '   '}),
    JSON.stringify({id: 17, token: 'key'}), JSON.stringify({id: recovery.id, token: 17})];
  for (const raw of malformed) {
    store = h.reset(); h.entries.set(recoveryKey, raw);
    assert.equal(store.saved(), null, raw);
    assert.equal(await store.refresh(recovery.id), null, raw);
    assert.equal(h.http.calls.length, 0, raw);
    assert.equal(store.error, 'purchase.recoveryRequired');
    assert.equal(store.busy, false);
  }
});
test('a missing purchase identity is rejected locally even with an explicit token', async () => {
  assert.equal(await store.refresh('', 'fixture-key'), null);
  assert.equal(h.http.calls.length, 0);
  assert.equal(store.purchase, null);
});
test('malformed JSON can fall back to a valid in-memory key from this same visit', async () => {
  await store.start('fixture@example.test', 'BASIC');
  h.entries.set(recoveryKey, '{');
  assert.deepEqual(store.saved(), recovery);
  assert.equal(h.newStore().saved(), null, 'a fresh visit has no in-memory secret to invent');
});
