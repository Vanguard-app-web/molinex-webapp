import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness, reading, monitoringSnapshot} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('a confirmed reading replaces its old identity while a snapshot is pending', async () => {
    store.readings = [reading({id: 11, value: 1}), reading({id: 12, value: 2})];
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    h.http.use(async request => {
        if (request.method === 'POST') return {status: 201, data: reading({id: 11, value: 55})};
        await gate;
        return monitoringSnapshot(request);
    });
    const pending = store.record({machineId: 7, metric: 'TEMPERATURE', value: 55, unit: 'CELSIUS'});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(store.readings.filter(item => item.id === 11).length, 1);
    assert.equal(store.readings[0].value, 55);
    assert.equal(store.readings[1].id, 12);
    assert.equal(store.saving, true);
    assert.equal(store.loading, true);
    assert.equal(await store.record(reading()), false);
    assert.equal(await store.acknowledge(21), false);
    release();
    assert.equal(await pending, true);
    assert.equal(store.busy, false);
    assert.equal(h.http.calls.filter(call => call.method === 'POST').length, 1);
    assert.equal(h.http.calls.filter(call => call.method === 'GET').length, 3);
});

test('the refreshed snapshot determines the final displayed reading fields', async () => {
    h.http.use(request => request.method === 'POST'
        ? {status: 201, data: reading({id: 81, value: 42})}
        : request.path === '/operational-readings'
            ? {data: [reading({id: 81, value: 43, anomalous: true})]}
            : monitoringSnapshot(request));
    assert.equal(await store.record({machineId: 7, value: 40}), true);
    assert.equal(store.readings[0].id, 81);
    assert.equal(store.readings[0].value, 43);
    assert.equal(store.readings[0].anomalous, true);
});
