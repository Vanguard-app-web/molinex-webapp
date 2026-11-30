import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness} from '../support/operations-validation-harness.js';

let h;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { h.reset(); });

test('acknowledgement encodes an identifier as one path segment and sends an empty body', async () => {
    for (const id of [21, '21', 'alert /?#é']) {
        h.http.use(() => ({data: {id, status: 'ACKNOWLEDGED', notificationStatus: 'PENDING'}}));
        const result = await h.api.acknowledge(id);
        assert.equal(result.data.id, id);
        const request = h.http.calls.at(-1);
        assert.equal(request.method, 'PUT');
        assert.equal(request.path, '/operational-alerts/' + encodeURIComponent(id) + '/acknowledgement');
        assert.deepEqual(request.body, {});
        assert.equal(Object.hasOwn(request.body, 'notificationStatus'), false);
    }
});

test('the acknowledgement adapter preserves backend status and delivery fields', async () => {
    const resource = {id: 21, status: 'ACKNOWLEDGED', notificationStatus: 'FAILED', message: 'Provider unavailable'};
    h.http.use(() => ({data: resource}));
    assert.deepEqual((await h.api.acknowledge(21)).data, resource);
    assert.equal(h.http.calls.length, 1);
});
