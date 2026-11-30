import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia} from 'pinia';
import {installFakeHttp} from '../support/fake-http.js';

const http = installFakeHttp();
const {useReportStore} = await import('../../src/reporting-and-analytics/application/report.store.js');
const period = ['2026-11-01T00:00:00Z', '2026-11-30T23:59:59.999Z'];
const summary = {records: 2, processedKilograms: 75, trends: []};
const saved = [{id: 'report-1'}];

test("A successful POST followed by a failed list read preserves the queried snapshot", async () => {
    const store = useReportStore(createPinia());
    http.use(({path}) => ({data: path === '/reports/summary' ? summary : saved}));
    await store.refresh(...period);
    http.reset();
    http.use(({method}) => method === 'POST'
        ? {status: 201, data: {id: 'new'}}
        : {status: 503, data: {detail: 'List unavailable'}});
    await store.generate(...period);
    assert.deepEqual(http.calls.map(({method}) => method), ['POST', 'GET']);
    assert.deepEqual(store.summary, summary);
    assert.deepEqual(store.reports, saved);
    assert.equal(store.error, 'List unavailable');
    assert.equal(store.busy, false);
});
