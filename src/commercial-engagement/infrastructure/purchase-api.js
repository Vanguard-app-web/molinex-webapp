import {BaseApi} from '../../shared/infrastructure/base-api.js';

/** A purchase is private: its recovery token travels in a header, never in a URL. */
export class PurchaseApi extends BaseApi {
    start(data) {
        return this.http.post('/commercial/purchases', data);
    }

    status(id, token) {
        return this.http.get(`/commercial/purchases/${encodeURIComponent(id)}`, {
            headers: {'X-Purchase-Token': token},
        });
    }

    register(data, token) {
        return this.http.post('/iam/sign-up', data, {headers: {'X-Purchase-Token': token}});
    }
}
