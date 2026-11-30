import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createSubscriptionHarness} from '../support/subscription-validation-harness.js';

let h;
let store;
before(async () => { h = await createSubscriptionHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('HTTP and network failures revoke every previously cached benefit', async () => {
    for (const rejection of [{status: 401}, {status: 403}, {status: 500}, 'network']) {
        store = h.reset();
        await store.load('owner');
        h.http.use(() => rejection);
        assert.equal(await store.load('owner', true), null);
        assert.equal(store.access, null);
        assert.equal(store.loaded, false);
        assert.equal(store.active, false);
        assert.equal(store.busy, false);
        assert.notEqual(store.error, '');
        for (const feature of ['PRODUCTION', 'QUALITY', 'ASSETS', 'OPERATIONAL', 'REPORTS']) {
            assert.equal(store.allows(feature), false);
        }
    }
});

test('malformed entitlement responses never leave an active plan in the store', async () => {
    for (const data of [
        null, {}, {state: 'EXPIRED', features: []},
        {state: 'ACTIVE', planCode: 'BASIC', features: null},
        {state: 'ACTIVE', planCode: 12, features: ['PRODUCTION']},
        {state: 'ACTIVE', features: ['PRODUCTION']},
    ]) {
        store = h.reset();
        await store.load('owner');
        h.http.use(() => ({data}));
        assert.equal(await store.load('owner', true), null);
        assert.equal(store.error, 'api-errors.invalid-data');
        assert.equal(store.allows('PRODUCTION'), false);
        assert.equal(store.access, null);
    }
});
