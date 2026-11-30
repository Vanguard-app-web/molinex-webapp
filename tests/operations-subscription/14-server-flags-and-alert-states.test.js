import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness, reading, alert, machine, monitoringSnapshot} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('the store preserves contradictory illustrative ranges and unknown server states verbatim', async () => {
    const readings = [reading({value: 999, anomalous: false, minimum: 10, maximum: 20}),
        reading({id: 12, value: 15, anomalous: true, minimum: 10, maximum: 20})];
    const alerts = [alert({status: 'QUEUED', notificationStatus: 'RETRYING', message: 'Provider-defined state'})];
    h.http.use(request => ({data: request.path === '/operational-readings' ? readings
        : request.path === '/operational-alerts' ? alerts : [machine()]}));
    await store.refresh();
    assert.deepEqual([...store.readings], readings);
    assert.deepEqual([...store.alerts], alerts);
    assert.equal(store.readings[0].anomalous, false);
    assert.equal(store.readings[1].anomalous, true);
    assert.equal(store.alerts[0].notificationStatus, 'RETRYING');
});

test('refresh reflects backend notification transitions without deriving them from acknowledgement', async () => {
    for (const notificationStatus of ['PENDING', 'FAILED', 'DELIVERED']) {
        h.http.use(request => request.path === '/operational-alerts'
            ? {data: [alert({status: 'ACKNOWLEDGED', notificationStatus})]}
            : monitoringSnapshot(request));
        await store.refresh();
        assert.equal(store.alerts[0].status, 'ACKNOWLEDGED');
        assert.equal(store.alerts[0].notificationStatus, notificationStatus);
    }
});
