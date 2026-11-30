<script setup>
import {computed, onMounted, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {useOperationalStore} from '../application/operational.store.js';
import useIamStore from '../../iam/application/iam.store.js';
import {Permission} from '../../iam/domain/model/permission.js';

const {t, te, locale} = useI18n();
const store = useOperationalStore();
const iam = useIamStore();
const machine = ref(''), metric = ref('TEMPERATURE'), value = ref(45);
const validation = ref(''), notice = ref('');
const units = {TEMPERATURE: 'CELSIUS', VIBRATION: 'MM_PER_SECOND', CURRENT: 'AMPERE'};
const manage = computed(() => iam.hasPermission(Permission.MANAGE_USERS) || iam.hasPermission(Permission.MANAGE_MAINTENANCE));
const machineName = id => store.machines.find(machine => String(machine.id) === String(id))?.name ?? id;
const label = (group, value) => te(`operational.${group}.${value}`) ? t(`operational.${group}.${value}`) : value;
onMounted(() => store.refresh());

async function save() {
    if (!manage.value || store.busy) return;
    validation.value = '';
    notice.value = '';
    if (!store.machines.some(candidate => String(candidate.id) === String(machine.value)) ||
        !units[metric.value] || value.value === '' || value.value == null || !Number.isFinite(Number(value.value))) {
        validation.value = 'operational.invalidReading';
        return;
    }
    if (await store.record({machineId: Number(machine.value), metric: metric.value, unit: units[metric.value],
        value: Number(value.value), recordedAt: new Date().toISOString()})) notice.value = 'operational.recorded';
}

async function acknowledge(id) {
    if (!manage.value || store.busy || !store.alerts.some(alert => alert.id === id && alert.status === 'OPEN')) return;
    notice.value = '';
    if (await store.acknowledge(id)) notice.value = 'operational.acknowledgedNotice';
}
</script>

<template>
    <section class="page" :aria-busy="store.busy">
        <h1>{{ t('operational.title') }}</h1>
        <p>{{ t('operational.illustrative') }}</p>
        <p v-if="store.error" role="alert">{{ te(store.error) ? t(store.error) : store.error }}</p>
        <p v-if="store.loading" role="status">{{ t('operational.loading') }}</p>
        <p v-if="notice" role="status">{{ t(notice) }}</p>
        <button type="button" @click="store.refresh" :disabled="store.busy">{{ t('operational.refresh') }}</button>

        <form v-if="manage" @submit.prevent="save" class="panel entry-form" :aria-label="t('operational.record')">
            <p v-if="validation" role="alert">{{ t(validation) }}</p>
            <p v-if="store.loaded && !store.machines.length">{{ t('operational.noMachines') }}</p>
            <label for="operational-machine">{{ t('operational.machine') }}
                <select id="operational-machine" v-model="machine" required :disabled="store.busy">
                    <option disabled value="">{{ t('operational.chooseMachine') }}</option>
                    <option v-for="candidate in store.machines" :key="candidate.id" :value="candidate.id">{{ candidate.name }}</option>
                </select>
            </label>
            <label for="operational-metric">{{ t('operational.metric') }}
                <select id="operational-metric" v-model="metric" :disabled="store.busy">
                    <option v-for="(_, name) in units" :key="name" :value="name">{{ label('metrics', name) }}</option>
                </select>
            </label>
            <label for="operational-value">{{ t('operational.value') }} ({{ label('units', units[metric]) }})
                <input id="operational-value" v-model="value" type="number" step="any" required :disabled="store.busy">
            </label>
            <button type="submit" :disabled="store.busy || !store.machines.length">{{ t('operational.record') }}</button>
        </form>
        <p v-else>{{ t('operational.readOnly') }}</p>

        <h2>{{ t('operational.readings') }}</h2>
        <p v-if="store.loaded && !store.readings.length">{{ t('operational.noReadings') }}</p>
        <div v-if="store.readings.length" class="table-scroll">
            <table>
                <thead><tr>
                    <th>{{ t('operational.machine') }}</th><th>{{ t('operational.metric') }}</th>
                    <th>{{ t('operational.value') }}</th><th>{{ t('operational.date') }}</th>
                    <th>{{ t('operational.range') }}</th><th>{{ t('operational.state') }}</th>
                </tr></thead>
                <tbody><tr v-for="reading in store.readings" :key="reading.id">
                    <td>{{ machineName(reading.machineId) }}</td>
                    <td>{{ label('metrics', reading.metric) }}</td>
                    <td>{{ reading.value }} {{ label('units', reading.unit) }}</td>
                    <td>{{ new Date(reading.recordedAt).toLocaleString(locale) }}</td>
                    <td>{{ reading.minimum }} – {{ reading.maximum }} {{ label('units', reading.unit) }}</td>
                    <td :class="{anomalous: reading.anomalous}">{{ reading.anomalous ? t('operational.anomaly') : t('operational.normal') }}</td>
                </tr></tbody>
            </table>
        </div>

        <h2>{{ t('operational.alerts') }}</h2>
        <p v-if="store.loaded && !store.alerts.length">{{ t('operational.noAlerts') }}</p>
        <article v-for="alert in store.alerts" :key="alert.id" class="panel alert-card">
            <p>{{ machineName(alert.machineId) }}: {{ alert.message }}</p>
            <p>{{ t('operational.state') }}: {{ label('statuses', alert.status) }}</p>
            <p>{{ t('operational.notification') }}: {{ label('notifications', alert.notificationStatus) }}</p>
            <button v-if="manage && alert.status === 'OPEN'" type="button" :disabled="store.busy" @click="acknowledge(alert.id)">{{ t('operational.acknowledge') }}</button>
        </article>
    </section>
</template>

<style scoped>
.table-scroll { overflow: auto; }
table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
th, td { text-align: left; padding: .8rem; border-bottom: 1px solid #ccd7df; }
.anomalous { color: #ad2424; font-weight: bold; }
.alert-card { margin: 1rem 0; }
.entry-form { display: flex; flex-wrap: wrap; gap: 1rem; margin: 1rem 0; align-items: end; }
label { display: grid; gap: .4rem; }
input, select, button { font: inherit; padding: .65rem; border: 1px solid #9bb2c1; border-radius: .4rem; }
button { background: #00558c; color: white; cursor: pointer; }
button:disabled { opacity: .65; cursor: wait; }
</style>
