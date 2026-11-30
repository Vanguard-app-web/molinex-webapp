import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createSubscriptionHarness, activeAccess} from '../support/subscription-validation-harness.js';

let h;
let store;
before(async () => { h = await createSubscriptionHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('each missing user form clears a loaded entitlement without issuing a request', async () => {
    for (const userId of [null, undefined, '', 0]) {
        await store.load('fixture-owner', true);
        assert.equal(store.active, true);
        const count = h.http.calls.length;
        assert.equal(await store.load(userId), null);
        assert.equal(h.http.calls.length, count);
        assert.equal(store.owner, null);
        assert.equal(store.access, null);
        assert.equal(store.loaded, false);
        assert.equal(store.active, false);
        assert.equal(store.busy, false);
        assert.equal(store.error, '');
        assert.equal(store.allows('PRODUCTION'), false);
    }
});

test('explicit clear ignores a late failure and leaves the store ready for another owner', async () => {
    let answer;
    h.http.use(() => new Promise(resolve => { answer = resolve; }));
    const pending = store.load('first-owner');
    await new Promise(resolve => setImmediate(resolve));
    store.clear();
    assert.equal(store.busy, false);
    assert.equal(store.owner, null);
    answer({status: 503, data: {detail: 'Late failure after clear'}});
    assert.equal(await pending, null);
    assert.equal(store.error, '');
    h.http.use(() => ({data: activeAccess({planCode: 'ENTERPRISE', features: ['REPORTS']})}));
    await store.load('second-owner');
    assert.equal(store.owner, 'second-owner');
    assert.equal(store.allows('REPORTS'), true);
});
