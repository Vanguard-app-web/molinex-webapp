import {ref} from 'vue';
import {defineStore} from 'pinia';
import {ReportApi} from '../infrastructure/report-api.js';

export const useReportStore = defineStore('reporting-and-analytics', () => {
    const api = new ReportApi();
    const summary = ref(null);
    const reports = ref([]);
    const busy = ref(false);
    const error = ref('');

    async function run(work) {
        if (busy.value) return;

        busy.value = true;
        error.value = '';
        try {
            await work();
        } catch (cause) {
            error.value = cause.response?.data?.detail || cause.response?.data?.title || cause.message;
        } finally {
            busy.value = false;
        }
    }

    async function load(from, to) {
        const [summaryResponse, reportsResponse] = await Promise.all([
            api.summary(from, to),
            api.list(),
        ]);
        summary.value = summaryResponse.data;
        reports.value = reportsResponse.data;
    }

    function refresh(from, to) {
        return run(() => load(from, to));
    }

    function generate(from, to) {
        return run(async () => {
            await api.generate(from, to);
            const {data} = await api.list();
            reports.value = data;
        });
    }

    return {summary, reports, busy, error, refresh, generate};
});
