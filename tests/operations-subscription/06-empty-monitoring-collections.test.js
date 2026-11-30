import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness, monitoringSnapshot} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('refreshing populated monitoring with three empty arrays removes every previous record', async () => {
    await store.refresh();
    h.http.use(() => ({data: []}));
    assert.equal(await store.refresh(), true);
    assert.deepEqual([store.readings, store.alerts, store.machines], [[], [], []]);
    assert.equal(store.loaded, true);
    assert.equal(store.error, '');
});

test('an empty collection does not erase the other successfully returned collections', async () => {
    for (const emptyPath of ['/machines', '/operational-readings', '/operational-alerts']) {
        store = h.reset();
        h.http.use(request => request.path === emptyPath ? {data: []} : monitoringSnapshot(request));
        assert.equal(await store.refresh(), true);
        const lengths = [store.readings.length, store.alerts.length, store.machines.length];
        assert.equal(lengths.reduce((sum, value) => sum + value, 0), 2);
        assert.equal(store.loaded, true);
        assert.equal(store.busy, false);
    }
});
