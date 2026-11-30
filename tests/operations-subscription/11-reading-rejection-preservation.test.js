import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness, reading} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('a rejected write keeps a previously loaded snapshot and never starts a success reload', async () => {
    await store.refresh();
    const previous = JSON.stringify([store.readings, store.alerts, store.machines]);
    h.http.reset();
    const draft = Object.freeze({machineId: 7, metric: 'TEMPERATURE', unit: 'CELSIUS', value: 45});
    h.http.use(() => ({status: 422, data: {detail: 'Fixture business rejection'}}));
    assert.equal(await store.record(draft), false);
    assert.equal(JSON.stringify([store.readings, store.alerts, store.machines]), previous);
    assert.equal(h.http.calls.length, 1);
    assert.equal(h.http.calls[0].method, 'POST');
    assert.equal(store.error, 'Fixture business rejection');
    assert.equal(store.loaded, true);
    assert.equal(store.saving, false);
    assert.equal(draft.value, 45);
});

test('a success status without an assigned identity cannot append or reload a reading', async () => {
    for (const data of [null, {}, {id: null, machineId: 7}]) {
        store = h.reset();
        h.http.use(() => ({status: 201, data}));
        assert.equal(await store.record({machineId: 7}), false);
        assert.equal(store.error, 'api-errors.invalid-data');
        assert.deepEqual(store.readings, []);
        assert.equal(h.http.calls.length, 1);
    }
});
