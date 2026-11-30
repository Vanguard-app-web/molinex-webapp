import {BaseApi} from '../../shared/infrastructure/base-api.js';

export class ReportApi extends BaseApi {
    summary(from, to) {
        return this.http.get('/reports/summary', {params: {from, to}});
    }

    list() {
        return this.http.get('/reports');
    }

    generate(from, to) {
        return this.http.post('/reports', {from, to});
    }
}
