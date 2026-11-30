import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createSubscriptionHarness, activeAccess} from '../support/subscription-validation-harness.js';

let h;
let store;
before(async () => { h = await createSubscriptionHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('forced and ordinary callers reuse one pending transport refresh', async () => {
    await store.load('owner');
    let answer;
    h.http.use(() => new Promise(resolve => { answer = resolve; }));
    const forced = store.load('owner', true);
    const secondForced = store.load('owner', true);
    const ordinary = store.load('owner');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(store.busy, true);
    assert.equal(h.http.calls.length, 2);
    answer({data: activeAccess({state: 'SUSPENDED', features: []})});
    const results = await Promise.all([forced, secondForced, ordinary]);
    assert.ok(results.every(result => result.state === 'SUSPENDED'));
    assert.equal(store.busy, false);
    assert.equal(store.active, false);
});

test('concurrent initial requests share a rejection and the next forced request retries', async () => {
    let answer;
    h.http.use(() => new Promise(resolve => { answer = resolve; }));
    const first = store.load('owner', true);
    const next = store.load('owner');
    await new Promise(resolve => setImmediate(resolve));
    answer({status: 503});
    assert.deepEqual(await Promise.all([first, next]), [null, null]);
    assert.equal(h.http.calls.length, 1);
    assert.equal(store.busy, false);
    h.http.use(() => ({data: activeAccess()}));
    await store.load('owner', true);
    assert.equal(h.http.calls.length, 2);
    assert.equal(store.error, '');
});
