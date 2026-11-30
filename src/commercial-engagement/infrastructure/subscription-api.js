import {BaseApi} from '../../shared/infrastructure/base-api.js';

export class SubscriptionApi extends BaseApi {
    get() {
        return this.http.get('/commercial/subscription');
    }
}
