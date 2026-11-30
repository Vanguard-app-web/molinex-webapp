import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia} from 'pinia';
import {installFakeHttp} from '../support/fake-http.js';

const http = installFakeHttp();
const {useReportStore} = await import('../../src/reporting-and-analytics/application/report.store.js');
const period = ['2026-11-01T00:00:00Z', '2026-11-30T23:59:59.999Z'];
const saved = [{id: 'report-1'}];

test("Saving a report stays busy until the list reload resolves", async () => {
    let completeList;
    let listRequested;
    const listStarted = new Promise(resolve => { listRequested = resolve; });
    http.use(({method}) => {
        if (method === 'POST') return {status: 201, data: {id: saved[0].id}};
        return new Promise(resolve => { completeList = resolve; listRequested(); });
    });
    const store = useReportStore(createPinia());
    const pending = store.generate(...period);
    await listStarted;
    assert.equal(store.busy, true);
    assert.deepEqual(store.reports, []);
    completeList({data: saved});
    await pending;
    assert.deepEqual(store.reports, saved);
    assert.equal(store.busy, false);
});
