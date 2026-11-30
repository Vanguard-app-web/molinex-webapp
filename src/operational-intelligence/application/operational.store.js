import {computed, ref} from 'vue';
import {defineStore} from 'pinia';
import {OperationalApi} from '../infrastructure/operational-api.js';

export const useOperationalStore = defineStore('operational-intelligence', () => {
    const api = new OperationalApi();
    const readings = ref([]), alerts = ref([]), machines = ref([]);
    const loading = ref(false), saving = ref(false), acknowledging = ref(null);
    const loaded = ref(false), error = ref('');
    const busy = computed(() => loading.value || saving.value || acknowledging.value !== null);

    function report(failure) {
        error.value = failure.response?.data?.detail || failure.messages?.[0] || failure.message || 'api-errors.unexpected';
    }

    async function loadSnapshot() {
        loading.value = true;
        try {
            const responses = await Promise.all([api.readings(), api.alerts(), api.machines()]);
            if (!responses.every(response => Array.isArray(response.data))) throw new Error('api-errors.invalid-data');
            [readings.value, alerts.value, machines.value] = responses.map(response => response.data);
            loaded.value = true;
            return true;
        } catch (failure) {
            report(failure);
            return false;
        } finally {
            loading.value = false;
        }
    }

    async function refresh() {
        if (busy.value) return false;
        error.value = '';
        return loadSnapshot();
    }

    async function record(data) {
        if (busy.value) return false;
        saving.value = true;
        error.value = '';
        try {
            const response = await api.record(data);
            if (response.data?.id == null) throw new Error('api-errors.invalid-data');
            readings.value = [response.data, ...readings.value.filter(reading => reading.id !== response.data.id)];
            // A failed reload does not turn an API-confirmed write into a failed write to retry.
            await loadSnapshot();
            return true;
        } catch (failure) {
            report(failure);
            return false;
        } finally {
            saving.value = false;
        }
    }

    async function acknowledge(id) {
        if (busy.value) return false;
        acknowledging.value = id;
        error.value = '';
        try {
            const response = await api.acknowledge(id);
            if (response.data?.id == null) throw new Error('api-errors.invalid-data');
            alerts.value = alerts.value.map(alert => String(alert.id) === String(id) ? response.data : alert);
            await loadSnapshot();
            return true;
        } catch (failure) {
            report(failure);
            return false;
        } finally {
            acknowledging.value = null;
        }
    }

    return {readings, alerts, machines, loading, saving, acknowledging, loaded, busy, error, refresh, record, acknowledge};
});
