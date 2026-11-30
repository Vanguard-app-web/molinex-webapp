import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia} from 'pinia';
import {installFakeHttp} from '../support/fake-http.js';

const http = installFakeHttp();
const {useReportStore} = await import('../../src/reporting-and-analytics/application/report.store.js');
const period = ['2026-11-01T00:00:00Z', '2026-11-30T23:59:59.999Z'];
const summary = {records: 2, processedKilograms: 75, trends: []};
const saved = [{id: 'report-1'}];

test("Saving refreshes saved reports while retaining the selected summary", async () => {
    const store = useReportStore(createPinia());
    http.use(({path}) => ({data: path === '/reports/summary' ? summary : []}));
    await store.refresh(...period);
    const previousSummary = store.summary;
    http.reset();
    http.use(({method}) => method === 'POST' ? {status: 201, data: {id: saved[0].id}} : {data: saved});
    await store.generate(...period);
    assert.equal(store.summary, previousSummary);
    assert.deepEqual(store.reports, saved);
    assert.deepEqual(http.calls.map(({path}) => path), ['/reports', '/reports']);
});
