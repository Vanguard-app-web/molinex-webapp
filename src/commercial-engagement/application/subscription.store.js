import {defineStore} from 'pinia';
import {ref, computed} from 'vue';
import {SubscriptionApi} from '../infrastructure/subscription-api.js';
import {allowsFeature} from '../domain/model/subscription-access.js';
import {ApiErrorHandler} from '../../shared/infrastructure/api-error-handler.js';

export const useSubscriptionStore = defineStore('subscription-access', () => {
    const api = new SubscriptionApi();
    const access = ref(null);
    const owner = ref(null);
    const loaded = ref(false);
    const busy = ref(false);
    const error = ref('');
    const active = computed(() => loaded.value && access.value?.state === 'ACTIVE');
    let checked = 0;
    let generation = 0;
    let loading = null;

    function clear() {
        generation += 1;
        access.value = null;
        owner.value = null;
        loaded.value = false;
        busy.value = false;
        error.value = '';
        checked = 0;
        loading = null;
    }

    function load(userId, force = false) {
        if (!userId) { clear(); return Promise.resolve(null); }
        const identity = String(userId.value ?? userId);
        if (owner.value !== identity) clear();
        owner.value = identity;
        if (loading) return loading;
        if (!force && loaded.value && Date.now() - checked < 10000) return Promise.resolve(access.value);
        const requestGeneration = generation;
        busy.value = true;
        error.value = '';
        loading = (async () => {
            try {
                const {data} = await api.get();
                if (!data || !['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(data.state)
                    || !Array.isArray(data.features) || (data.state === 'ACTIVE' && typeof data.planCode !== 'string')) {
                    throw new Error('Invalid subscription response');
                }
                // A response for a previous session must never grant access to the next user.
                if (requestGeneration !== generation) return null;
                access.value = data;
                loaded.value = true;
                checked = Date.now();
                return data;
            } catch (failure) {
                if (requestGeneration !== generation) return null;
                access.value = null;
                loaded.value = false;
                error.value = ApiErrorHandler.toMessages(failure)[0];
                return null;
            } finally {
                if (requestGeneration === generation) { busy.value = false; loading = null; }
            }
        })();
        return loading;
    }

    return {access, owner, loaded, busy, error, active, load, clear,
        allows: feature => allowsFeature(loaded.value ? access.value : null, feature)};
});
