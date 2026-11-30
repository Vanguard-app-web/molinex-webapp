import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness, reading, alert, machine} from '../support/operations-validation-harness.js';

let h;
let store;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('a snapshot is replaced only after the last independently delayed collection arrives', async () => {
    store.readings = [reading({id: 1})];
    store.alerts = [alert({id: 2})];
    store.machines = [machine({id: 3})];
    const replies = new Map();
    h.http.use(request => new Promise(resolve => replies.set(request.path, resolve)));
    const pending = store.refresh();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(replies.size, 3);
    replies.get('/machines')({data: [machine({id: 103})]});
    replies.get('/operational-alerts')({data: [alert({id: 102})]});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(store.machines[0].id, 3);
    assert.equal(store.alerts[0].id, 2);
    assert.equal(store.loaded, false);
    replies.get('/operational-readings')({data: [reading({id: 101})]});
    assert.equal(await pending, true);
    assert.equal(store.readings[0].id, 101);
    assert.equal(store.alerts[0].id, 102);
    assert.equal(store.machines[0].id, 103);
    assert.equal(store.loaded, true);
});

test('a confirmed refresh replaces old collections instead of accumulating obsolete records', async () => {
    await store.refresh();
    h.http.use(request => ({data: request.path === '/machines' ? [machine({id: 99})] : []}));
    assert.equal(await store.refresh(), true);
    assert.deepEqual(store.readings, []);
    assert.deepEqual(store.alerts, []);
    assert.equal(store.machines.length, 1);
    assert.equal(store.machines[0].id, 99);
});
