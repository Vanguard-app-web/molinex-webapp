import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness} from '../support/operations-validation-harness.js';

let h;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { h.reset(); });

test('read adapters preserve response objects and use exactly one GET per collection', async () => {
    const responses = {
        '/operational-readings': [{id: 701, machineId: 17}],
        '/operational-alerts': [{id: 702, status: 'OPEN'}],
        '/machines': [{id: 703, name: 'Source machine'}],
    };
    h.http.use(request => ({data: responses[request.path]}));
    for (const [method, path] of [['readings', '/operational-readings'], ['alerts', '/operational-alerts'], ['machines', '/machines']]) {
        assert.deepEqual((await h.api[method]()).data, responses[path]);
    }
    assert.deepEqual(h.http.calls.map(({method, path, body}) => ({method, path, body})), [
        {method: 'GET', path: '/operational-readings', body: undefined},
        {method: 'GET', path: '/operational-alerts', body: undefined},
        {method: 'GET', path: '/machines', body: undefined},
    ]);
});

test('empty API collections remain flat arrays without wrappers or generated records', async () => {
    h.http.use(() => ({data: []}));
    for (const method of ['readings', 'alerts', 'machines']) {
        const response = await h.api[method]();
        assert.ok(Array.isArray(response.data));
        assert.deepEqual(response.data, []);
    }
});
