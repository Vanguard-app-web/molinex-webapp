import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createSubscriptionHarness, activeAccess} from '../support/subscription-validation-harness.js';

let h;
let store;
before(async () => { h = await createSubscriptionHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('the successful cache lasts until the exact ten-second boundary', async context => {
    let now = 100000;
    context.mock.method(Date, 'now', () => now);
    const first = await store.load('owner');
    now += 9999;
    assert.deepEqual(await store.load('owner'), first);
    assert.equal(h.http.calls.length, 1);
    h.http.use(() => ({data: activeAccess({planCode: 'PROFESSIONAL', features: ['ASSETS']})}));
    now += 1;
    await store.load('owner');
    assert.equal(h.http.calls.length, 2);
    assert.equal(store.allows('PRODUCTION'), false);
    assert.equal(store.allows('ASSETS'), true);
});

test('a failed refresh removes previous cached benefits and permits an immediate successful retry', async context => {
    let now = 200000;
    context.mock.method(Date, 'now', () => now);
    await store.load('owner');
    now += 10000;
    h.http.use(() => ({status: 503}));
    assert.equal(await store.load('owner'), null);
    assert.equal(store.loaded, false);
    assert.equal(store.access, null);
    assert.equal(store.allows('PRODUCTION'), false);
    h.http.use(() => ({data: activeAccess()}));
    await store.load('owner');
    assert.equal(h.http.calls.length, 3);
    assert.equal(store.active, true);
});
