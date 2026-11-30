import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReportApi} from '../../src/reporting-and-analytics/infrastructure/report-api.js';
import {installFakeHttp} from '../support/fake-http.js';

const http = installFakeHttp();
const saved = [{id: 'report-1'}];

test("Saved reports are retrieved without a request body or date filter", async () => {
    http.use(() => ({data: saved}));
    const response = await new ReportApi().list();
    assert.deepEqual(http.calls[0], {
        method: 'GET', path: '/reports', body: undefined, authorization: null,
    });
    assert.equal(response.config.params, undefined);
    assert.deepEqual(response.data, saved);
});
