import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createOperationsHarness} from '../support/operations-validation-harness.js';

let h;
before(async () => { h = await createOperationsHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { h.reset(); });

test('record serializes a frozen draft and preserves zero and fractional values', async () => {
    for (const value of [0, -0.25, 12.75]) {
        const draft = Object.freeze({machineId: 17, metric: 'CURRENT', unit: 'AMPERE', value,
            recordedAt: '2026-11-30T10:15:00.000Z'});
        const original = structuredClone(draft);
        h.http.use(() => ({status: 201, data: {...draft, id: 91}}));
        const response = await h.api.record(draft);
        assert.deepEqual(h.http.calls.at(-1).body, original);
        assert.deepEqual(draft, original);
        assert.equal(response.data.id, 91);
        assert.equal(Object.hasOwn(draft, 'id'), false);
    }
});

test('a Date in a caller draft is serialized without replacing or changing it', async () => {
    const date = new Date('2026-11-30T10:00:00Z');
    const draft = Object.freeze({machineId: 17, metric: 'VIBRATION', unit: 'MM_PER_SECOND', value: 2.5, recordedAt: date});
    h.http.use(() => ({status: 400, data: {detail: 'Fixture rejection'}}));
    await assert.rejects(h.api.record(draft));
    assert.equal(draft.recordedAt, date);
    assert.equal(date.toISOString(), '2026-11-30T10:00:00.000Z');
    assert.equal(h.http.calls[0].body.recordedAt, date.toISOString());
});
