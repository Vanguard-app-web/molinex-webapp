import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPurchaseHarness, recovery, recoveryKey} from '../support/purchase-validation-harness.js';
const h = createPurchaseHarness();
let store;
beforeEach(() => { store = h.reset(); });

import {PurchaseApi} from '../../src/commercial-engagement/infrastructure/purchase-api.js';
test('status encodes reserved characters in a single path segment and keeps the key in its header', async () => {
  const api = new PurchaseApi();
  const id = 'mill/17?state=paid#ñ %';
  h.http.use(() => ({data: {id, state: 'PENDING_PAYMENT'}}));
  await api.status(id, 'private-contract-key');
  assert.equal(h.http.calls[0].path, '/commercial/purchases/' + encodeURIComponent(id));
  assert.equal(h.http.calls[0].token, 'private-contract-key');
  assert.equal(h.http.calls[0].path.includes('private-contract-key'), false);
});
test('checkout and registration keep their existing POST routes and caller-owned payloads', async () => {
  const api = new PurchaseApi();
  const checkout = {email: 'fixture@example.test', plan: 'BASIC'};
  const registration = {purchaseId: 'fixture-purchase', fullName: 'Fixture Owner', password: 'fixture-password', millName: 'Fixture Mill', millLocation: 'Fixture location'};
  const before = structuredClone(registration);
  await api.start(checkout);
  await api.register(registration, 'private-contract-key');
  assert.deepEqual(h.http.calls.map(({method, path, token}) => ({method, path, token})), [
    {method: 'POST', path: '/commercial/purchases', token: undefined},
    {method: 'POST', path: '/iam/sign-up', token: 'private-contract-key'},
  ]);
  assert.deepEqual(h.http.calls[0].body, checkout);
  assert.deepEqual(h.http.calls[1].body, before);
  assert.deepEqual(registration, before);
});
