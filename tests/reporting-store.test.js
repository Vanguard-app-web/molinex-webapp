import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia, setActivePinia} from 'pinia';
import {installFakeHttp, installStorage} from './support/fake-http.js';

const http = installFakeHttp();
installStorage();
const {useReportStore} = await import('../src/reporting-and-analytics/application/report.store.js');

const period = ['2026-11-01T00:00:00Z', '2026-11-30T23:59:59.999Z'];
const summary = {records: 2, processedKilograms: 75, trends: []};
const saved = [{id: 'report-1', from: period[0], to: period[1], createdAt: '2026-12-01T00:00:00Z'}];
const snapshot = ({path}) => ({data: path === '/reports/summary' ? summary : saved});
const requests = () => http.calls.map(({method, path}) => method + ' ' + path);
let store;

beforeEach(() => {
    http.reset();
    http.use(snapshot);
    setActivePinia(createPinia());
    store = useReportStore();
});

test('summary refresh accepts an empty saved-report list and restores busy state', async () => {
    http.use(({path}) => ({data: path === '/reports/summary' ? summary : []}));
    const pending = store.refresh(...period);
    assert.equal(store.busy, true);
    await pending;
    assert.deepEqual(requests(), ['GET /reports/summary', 'GET /reports']);
    assert.deepEqual(store.summary, summary);
    assert.deepEqual(store.reports, []);
    assert.equal(store.busy, false);
});

test('failed refresh does not replace only one part of the previous snapshot', async () => {
    await store.refresh(...period);
    http.use(({path}) => path === '/reports/summary'
        ? {data: {...summary, records: 99}}
        : {status: 503, data: {detail: 'Reports unavailable'}});
    await store.refresh(...period);
    assert.deepEqual(store.summary, summary);
    assert.deepEqual(store.reports, saved);
    assert.equal(store.error, 'Reports unavailable');
});

test('generation posts the requested range and reloads the saved report list', async () => {
    http.use(({method}) => method === 'POST' ? {status: 201, data: {id: saved[0].id}} : {data: saved});
    await store.generate(...period);
    assert.deepEqual(requests(), ['POST /reports', 'GET /reports']);
    assert.deepEqual(http.calls[0].body, {from: period[0], to: period[1]});
    assert.deepEqual(store.reports, saved);
    assert.equal(store.busy, false);
});

test('rejected generation neither reloads the list nor appends a report', async () => {
    await store.refresh(...period);
    http.reset();
    http.use(() => ({status: 400, data: {detail: 'Invalid date range'}}));
    await store.generate(...period);
    assert.deepEqual(requests(), ['POST /reports']);
    assert.deepEqual(store.reports, saved);
    assert.equal(store.error, 'Invalid date range');
    assert.equal(store.busy, false);
});

test('report errors prefer detail, then title, then transport message and clear on retry', async () => {
    const failures = [
        [{status: 503, data: {detail: 'Detailed failure', title: 'Request failed'}}, 'Detailed failure'],
        [{status: 503, data: {title: 'Request failed'}}, 'Request failed'],
        ['network', 'Network Error'],
    ];
    for (const [failure, expected] of failures) {
        http.use(() => failure);
        await store.refresh(...period);
        assert.equal(store.error, expected);
        assert.equal(store.busy, false);
    }
    http.use(snapshot);
    const pending = store.refresh(...period);
    assert.equal(store.error, '');
    await pending;
    assert.deepEqual(store.reports, saved);
});
