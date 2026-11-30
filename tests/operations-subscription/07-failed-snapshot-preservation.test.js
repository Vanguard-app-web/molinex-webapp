import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('each individually rejected collection preserves all three prior snapshot arrays', async () => {
    for (const failedPath of ['/operational-readings', '/operational-alerts', '/machines']) {
        store = h.reset();
        await store.refresh();
        const previous = JSON.parse(JSON.stringify({readings: store.readings, alerts: store.alerts, machines: store.machines}));
        h.http.use(request => request.path === failedPath
            ? {status: 503, data: {detail: 'Only this collection failed'}}
            : {data: [{id: 900, name: 'Replacement must remain invisible'}]});
        assert.equal(await store.refresh(), false);
        assert.deepEqual({readings: [...store.readings], alerts: [...store.alerts], machines: [...store.machines]}, previous);
        assert.equal(store.loaded, true);
        assert.equal(store.error, 'Only this collection failed');
    }
});

test('one malformed collection rejects the complete replacement despite two valid arrays', async () => {
    await store.refresh();
    h.http.use(request => request.path === '/machines' ? {data: {items: []}} : {data: []});
    assert.equal(await store.refresh(), false);
    assert.equal(store.error, 'api-errors.invalid-data');
    assert.equal(store.readings.length, 1);
    assert.equal(store.alerts.length, 1);
    assert.equal(store.machines.length, 1);
});
