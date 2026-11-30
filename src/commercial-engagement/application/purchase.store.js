import {defineStore} from 'pinia';
import {ref} from 'vue';
import {PurchaseApi} from '../infrastructure/purchase-api.js';
import {ApiErrorHandler} from '../../shared/infrastructure/api-error-handler.js';

const RECOVERY_KEY = 'molinex-purchase-recovery';
const isRecovery = value => typeof value?.id === 'string' && value.id.trim() !== ''
    && typeof value?.token === 'string' && value.token.trim() !== '';

export const usePurchaseStore = defineStore('plan-purchase', () => {
    const api = new PurchaseApi();
    const purchase = ref(null);
    const started = ref(null);
    const error = ref('');
    const busy = ref(false);
    const recoveryPersisted = ref(false);
    // Keep the recovery secret out of serializable Pinia state and never persist a password.
    let memoryRecovery = null;

    function saved() {
        try {
            const storage = globalThis.sessionStorage;
            if (!storage) return memoryRecovery;
            const value = JSON.parse(storage.getItem(RECOVERY_KEY) || 'null');
            return isRecovery(value) ? value : null;
        } catch {
            return memoryRecovery;
        }
    }

    function remember(value) {
        memoryRecovery = value;
        recoveryPersisted.value = false;
        try {
            if (globalThis.sessionStorage) {
                globalThis.sessionStorage.setItem(RECOVERY_KEY, JSON.stringify(value));
                recoveryPersisted.value = true;
            }
        } catch {
            // The view still offers a private download before leaving for checkout.
        }
    }

    function forget() {
        memoryRecovery = null;
        recoveryPersisted.value = false;
        try { globalThis.sessionStorage?.removeItem(RECOVERY_KEY); } catch { /* Storage unavailable. */ }
    }

    async function run(work) {
        if (busy.value) return null;
        busy.value = true;
        error.value = '';
        try {
            return await work();
        } catch (failure) {
            error.value = failure?.messageKey ?? ApiErrorHandler.toMessages(failure)[0];
            return null;
        } finally {
            busy.value = false;
        }
    }

    async function start(email, plan) {
        return run(async () => {
            const {data} = await api.start({email: email.trim(), plan});
            if (!isRecovery({id: data?.id, token: data?.recoveryToken}) || !data.checkoutUrl) {
                throw new Error('Invalid checkout response');
            }
            remember({id: data.id, token: data.recoveryToken});
            purchase.value = null;
            // Only the explicit private download reads the secret from saved().
            started.value = {id: data.id, checkoutUrl: data.checkoutUrl};
            return started.value;
        });
    }

    async function refresh(id, token) {
        return run(async () => {
            purchase.value = null;
            const recovery = saved();
            const secret = token?.trim() || (recovery?.id === id ? recovery.token : null);
            if (!id || !secret) throw {messageKey: 'purchase.recoveryRequired'};
            const {data} = await api.status(id, secret);
            if (data?.id !== id) throw new Error('Mismatched purchase response');
            remember({id, token: secret});
            purchase.value = data;
            return data;
        });
    }

    async function register({password, fullName, millName, millLocation}) {
        return run(async () => {
            const recovery = saved();
            if (!recovery || recovery.id !== purchase.value?.id) throw {messageKey: 'purchase.recoveryRequired'};
            // A return URL or an earlier response is not proof of payment. Check the backend again.
            const {data: current} = await api.status(recovery.id, recovery.token);
            purchase.value = current;
            if (current?.id !== recovery.id || current.state !== 'PAID') throw {messageKey: 'purchase.paymentRequired'};
            const {data} = await api.register({purchaseId: recovery.id, password, fullName, millName, millLocation}, recovery.token);
            forget();
            started.value = null;
            purchase.value = null;
            return data;
        });
    }

    return {purchase, started, error, busy, recoveryPersisted, saved, start, refresh, register};
});
