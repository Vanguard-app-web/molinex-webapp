import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia} from 'pinia';
import {installFakeHttp} from '../support/fake-http.js';

const http = installFakeHttp();
const {useReportStore} = await import('../../src/reporting-and-analytics/application/report.store.js');
const period = ['2026-11-01T00:00:00Z', '2026-11-30T23:59:59.999Z'];
const summary = {records: 2, processedKilograms: 75, trends: []};
const saved = [{id: 'report-1'}];

test("A failed summary query cannot publish a newly returned reports list", async () => {
    const store = useReportStore(createPinia());
    http.use(({path}) => ({data: path === '/reports/summary' ? summary : saved}));
    await store.refresh(...period);
    http.use(({path}) => path === '/reports/summary'
        ? {status: 422, data: {title: 'Invalid period'}}
        : {data: []});
    await store.refresh(...period);
    assert.deepEqual(store.reports, saved);
    assert.deepEqual(store.summary, summary);
    assert.equal(store.error, 'Invalid period');
});
