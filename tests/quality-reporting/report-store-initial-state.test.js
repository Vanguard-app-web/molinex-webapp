import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia} from 'pinia';
import {installFakeHttp} from '../support/fake-http.js';

const http = installFakeHttp();
const {useReportStore} = await import('../../src/reporting-and-analytics/application/report.store.js');
const period = ['2026-11-01T00:00:00Z', '2026-11-30T23:59:59.999Z'];
const summary = {records: 2, processedKilograms: 75, trends: []};
const saved = [{id: 'report-1'}];

test("Report snapshots belong to the Pinia instance that loaded them", async () => {
    const first = useReportStore(createPinia());
    const second = useReportStore(createPinia());
    http.use(({path}) => ({data: path === '/reports/summary' ? summary : saved}));
    await first.refresh(...period);
    assert.deepEqual(first.reports, saved);
    assert.equal(second.summary, null);
    assert.deepEqual(second.reports, []);
    assert.equal(second.error, '');
    assert.equal(second.busy, false);
});
