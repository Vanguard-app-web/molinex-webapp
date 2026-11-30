import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPurchaseHarness, recovery, recoveryKey} from '../support/purchase-validation-harness.js';
const h = createPurchaseHarness();
let store;
beforeEach(() => { store = h.reset(); });

const tick = () => new Promise(resolve => setImmediate(resolve));
test('a pending checkout blocks duplicate requests and releases busy after a server error', async () => {
  let answer;
  h.http.use(() => new Promise(resolve => { answer = resolve; }));
  const pending = store.start('fixture@example.test', 'BASIC');
  await tick();
  assert.equal(store.busy, true);
  assert.equal(await store.start('duplicate@example.test', 'BASIC'), null);
  assert.equal(h.http.calls.length, 1);
  answer({status: 503, data: {}});
  assert.equal(await pending, null);
  assert.equal(store.busy, false);
  assert.equal(store.error, 'api-errors.server');
  h.http.use(h.checkout);
  assert.ok(await store.start('fixture@example.test', 'BASIC'));
  assert.equal(store.error, '');
});
test('a status request restores busy after a network failure', async () => {
  let answer;
  h.http.use(() => new Promise(resolve => { answer = resolve; }));
  const pending = store.refresh(recovery.id, recovery.token);
  await tick();
  assert.equal(store.busy, true);
  answer('network');
  assert.equal(await pending, null);
  assert.equal(store.busy, false);
  assert.equal(store.error, 'api-errors.network');
});
test('pending registration cannot issue a second account write and retains recovery on rejection', async () => {
  h.http.use(() => ({data: {id: recovery.id, state: 'PAID'}}));
  await store.refresh(recovery.id, recovery.token);
  let answer;
  h.http.use(call => call.method === 'POST' ? new Promise(resolve => { answer = resolve; }) : {data: {id: recovery.id, state: 'PAID'}});
  const pending = store.register({password: 'fixture-password'});
  await tick();
  assert.equal(store.busy, true);
  assert.equal(await store.register({password: 'duplicate-password'}), null);
  assert.equal(h.http.calls.filter(call => call.method === 'POST').length, 1);
  answer({status: 409, data: {}});
  assert.equal(await pending, null);
  assert.equal(store.busy, false);
  assert.deepEqual(store.saved(), recovery);
});
test('operation error keys take precedence over generic transport messages', async () => {
  h.http.use(() => { throw Object.assign(new Error('simulated'), {messageKey: 'purchase.recoveryRequired', messages: ['api-errors.network']}); });
  assert.equal(await store.start('fixture@example.test', 'BASIC'), null);
  assert.equal(store.error, 'purchase.recoveryRequired');
  assert.equal(store.busy, false);
});
