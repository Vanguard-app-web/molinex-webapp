import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness, alert, monitoringSnapshot} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('confirmation updates a string-matched alert and retains unrelated alerts until reload', async () => {
    store.alerts = [alert({id: '21'}), alert({id: 22, message: 'Unrelated'})];
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    h.http.use(async request => {
        if (request.method === 'PUT') return {data: alert({id: 21, status: 'ACKNOWLEDGED', notificationStatus: 'FAILED'})};
        await gate;
        return monitoringSnapshot(request);
    });
    const pending = store.acknowledge(21);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(store.alerts[0].status, 'ACKNOWLEDGED');
    assert.equal(store.alerts[0].notificationStatus, 'FAILED');
    assert.equal(store.alerts[1].message, 'Unrelated');
    assert.equal(store.acknowledging, 21);
    assert.equal(store.busy, true);
    assert.equal(await store.acknowledge(21), false);
    assert.equal(await store.refresh(), false);
    release();
    assert.equal(await pending, true);
    assert.equal(store.acknowledging, null);
    assert.equal(h.http.calls.length, 4);
});

test('a confirmed acknowledgement stays successful when its follow-up snapshot fails', async () => {
    store.alerts = [alert()];
    h.http.use(request => request.method === 'PUT'
        ? {data: alert({status: 'ACKNOWLEDGED'})}
        : {status: 503, data: {detail: 'Refresh unavailable after acknowledgement'}});
    assert.equal(await store.acknowledge(21), true);
    assert.equal(store.alerts[0].status, 'ACKNOWLEDGED');
    assert.equal(store.alerts[0].notificationStatus, 'PENDING');
    assert.equal(store.error, 'Refresh unavailable after acknowledgement');
    assert.equal(store.busy, false);
});
