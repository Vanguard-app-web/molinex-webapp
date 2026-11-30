import {BaseApi} from '../../shared/infrastructure/base-api.js';

export class OperationalApi extends BaseApi {
    readings() { return this.http.get('/operational-readings'); }
    alerts() { return this.http.get('/operational-alerts'); }
    machines() { return this.http.get('/machines'); }
    record(data) { return this.http.post('/operational-readings', data); }
    acknowledge(id) { return this.http.put(`/operational-alerts/${encodeURIComponent(id)}/acknowledgement`, {}); }
}
