import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness, monitoringSnapshot} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('retry clears the previous error before waiting for a replacement snapshot', async () => {
    h.http.use(() => ({status: 503, data: {detail: 'Temporary monitoring outage'}}));
    assert.equal(await store.refresh(), false);
    assert.equal(store.loaded, false);
    assert.equal(store.error, 'Temporary monitoring outage');
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    h.http.use(async request => { await gate; return monitoringSnapshot(request); });
    const retry = store.refresh();
    assert.equal(store.error, '');
    assert.equal(store.loading, true);
    release();
    assert.equal(await retry, true);
    assert.equal(store.loaded, true);
    assert.equal(store.error, '');
});

test('a second failed attempt exposes its own detail and a later success removes it', async () => {
    for (const detail of ['First failure', 'Second failure']) {
        h.http.use(() => ({status: 503, data: {detail}}));
        assert.equal(await store.refresh(), false);
        assert.equal(store.error, detail);
        assert.equal(store.busy, false);
    }
    h.http.use(monitoringSnapshot);
    assert.equal(await store.refresh(), true);
    assert.equal(store.error, '');
});
