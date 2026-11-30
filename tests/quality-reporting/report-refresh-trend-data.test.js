import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia} from 'pinia';
import {installFakeHttp} from '../support/fake-http.js';

const http = installFakeHttp();
const {useReportStore} = await import('../../src/reporting-and-analytics/application/report.store.js');
const period = ['2026-11-01T00:00:00Z', '2026-11-30T23:59:59.999Z'];
const summary = {records: 2, processedKilograms: 75, trends: []};

test("Refresh retains the API dates, zero totals, and fractional weights", async () => {
    const store = useReportStore(createPinia());
    const trends = [
        {date: '2026-11-02T00:00:00Z', records: 0, processedKilograms: 0},
        {date: '2026-11-03T00:00:00Z', records: 2, processedKilograms: 48.75},
    ];
    http.use(({path}) => ({data: path === '/reports/summary' ? {...summary, trends} : []}));
    await store.refresh(...period);
    assert.deepEqual(store.summary.trends, trends);
});
