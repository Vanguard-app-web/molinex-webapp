import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness, alert, monitoringSnapshot} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('a rejected acknowledgement exposes backend detail and preserves a complete loaded snapshot', async () => {
    await store.refresh();
    const previous = JSON.stringify([store.readings, store.alerts, store.machines]);
    h.http.reset();
    h.http.use(() => ({status: 404, data: {detail: 'Alert belongs to another fixture mill'}}));
    assert.equal(await store.acknowledge(21), false);
    assert.equal(JSON.stringify([store.readings, store.alerts, store.machines]), previous);
    assert.equal(store.error, 'Alert belongs to another fixture mill');
    assert.equal(h.http.calls.length, 1);
    assert.equal(store.acknowledging, null);
    assert.equal(store.busy, false);
});

test('missing confirmation identity denies local success and a later acknowledgement can retry', async () => {
    store.alerts = [alert()];
    h.http.use(() => ({data: {status: 'ACKNOWLEDGED'}}));
    assert.equal(await store.acknowledge(21), false);
    assert.equal(store.alerts[0].status, 'OPEN');
    assert.equal(store.error, 'api-errors.invalid-data');
    assert.equal(h.http.calls.length, 1);
    h.http.use(request => request.method === 'PUT'
        ? {data: alert({status: 'ACKNOWLEDGED'})}
        : request.path === '/operational-alerts'
            ? {data: [alert({status: 'ACKNOWLEDGED'})]} : monitoringSnapshot(request));
    assert.equal(await store.acknowledge(21), true);
    assert.equal(store.error, '');
    assert.equal(store.alerts[0].status, 'ACKNOWLEDGED');
});
