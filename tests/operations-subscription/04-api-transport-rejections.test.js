import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness} from '../support/operations-validation-harness.js';

let h;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { h.reset(); });

test('all operational methods propagate HTTP rejection details without retrying', async () => {
    const methods = [() => h.api.readings(), () => h.api.alerts(), () => h.api.machines(),
        () => h.api.record({machineId: 7}), () => h.api.acknowledge(21)];
    for (const status of [400, 401, 403, 409, 500]) {
        for (const invoke of methods) {
            h.http.reset();
            h.http.use(() => ({status, data: {code: 'FIXTURE_ERROR', detail: 'Original backend detail'}}));
            await assert.rejects(invoke(), failure => {
                assert.equal(failure.response.status, status);
                assert.equal(failure.response.data.detail, 'Original backend detail');
                assert.ok(Array.isArray(failure.messages));
                return true;
            });
            assert.equal(h.http.calls.length, 1);
        }
    }
});

test('network rejection remains a transport failure on read and write methods', async () => {
    h.http.use(() => 'network');
    for (const invoke of [() => h.api.readings(), () => h.api.alerts(), () => h.api.machines(),
        () => h.api.record({machineId: 7}), () => h.api.acknowledge(21)]) {
        await assert.rejects(invoke(), failure => failure.response === undefined
            && failure.messages.includes('api-errors.network'));
    }
    assert.equal(h.http.calls.length, 5);
});
