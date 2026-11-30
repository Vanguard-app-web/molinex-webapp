import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness, reading, monitoringSnapshot} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('all competing actions remain inert during a pending snapshot', async () => {
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    h.http.use(async request => { await gate; return monitoringSnapshot(request); });
    const pending = store.refresh();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(store.busy, true);
    assert.equal(store.loading, true);
    assert.equal(await store.refresh(), false);
    assert.equal(await store.record(reading()), false);
    assert.equal(await store.acknowledge(21), false);
    assert.equal(h.http.calls.length, 3);
    release();
    await pending;
    assert.equal(store.loading, false);
    assert.equal(store.saving, false);
    assert.equal(store.acknowledging, null);
    assert.equal(store.busy, false);
});

test('an asynchronous rejection releases busy and permits the next attempt', async () => {
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    h.http.use(async () => { await gate; return {status: 500, data: {detail: 'Snapshot failed'}}; });
    const pending = store.refresh();
    assert.equal(store.busy, true);
    release();
    assert.equal(await pending, false);
    assert.equal(store.loading, false);
    assert.equal(store.busy, false);
    h.http.use(monitoringSnapshot);
    assert.equal(await store.refresh(), true);
});
