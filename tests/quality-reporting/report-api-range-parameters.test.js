import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReportApi} from '../../src/reporting-and-analytics/infrastructure/report-api.js';
import {installFakeHttp} from '../support/fake-http.js';

const http = installFakeHttp();
const period = ['2026-11-01T00:00:00Z', '2026-11-30T23:59:59.999Z'];

test("Report summary passes both timestamps as query parameters", async () => {
    http.use(() => ({data: {records: 0}}));
    const response = await new ReportApi().summary(...period);
    assert.equal(http.calls[0].method, 'GET');
    assert.equal(http.calls[0].path, '/reports/summary');
    assert.deepEqual(response.config.params, {from: period[0], to: period[1]});
});
