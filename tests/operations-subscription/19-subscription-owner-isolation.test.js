import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createSubscriptionHarness, activeAccess} from '../support/subscription-validation-harness.js';

let h;
let store;
before(async () => { h = await createSubscriptionHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('scalar and value-object forms of one identity share a cache while another identity resets it', async () => {
    await store.load({value: 17});
    await store.load('17');
    await store.load(17);
    assert.equal(h.http.calls.length, 1);
    assert.equal(store.owner, '17');
    h.http.use(() => ({data: {state: 'INACTIVE', features: []}}));
    await store.load({value: 18});
    assert.equal(h.http.calls.length, 2);
    assert.equal(store.owner, '18');
    assert.equal(store.active, false);
    assert.equal(store.allows('PRODUCTION'), false);
});

test('returning to an earlier owner cannot accept the earlier request generation', async () => {
    let oldAnswer;
    h.http.use(() => new Promise(resolve => { oldAnswer = resolve; }));
    const oldRequest = store.load('owner-a');
    await new Promise(resolve => setImmediate(resolve));
    h.http.use(() => ({data: activeAccess({planCode: 'PROFESSIONAL', features: ['ASSETS']})}));
    await store.load('owner-b');
    h.http.use(() => ({data: {state: 'INACTIVE', features: []}}));
    await store.load('owner-a');
    oldAnswer({data: activeAccess({planCode: 'ENTERPRISE', features: ['REPORTS']})});
    assert.equal(await oldRequest, null);
    assert.equal(store.owner, 'owner-a');
    assert.equal(store.access.state, 'INACTIVE');
    assert.equal(store.allows('REPORTS'), false);
    assert.equal(store.busy, false);
});
