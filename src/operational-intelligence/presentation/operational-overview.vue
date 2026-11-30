<script setup>
import {onMounted} from 'vue';
import {useI18n} from 'vue-i18n';
import {useOperationalStore} from '../application/operational.store.js';

const {t, te, locale} = useI18n();
const store = useOperationalStore();
const machineName = id => store.machines.find(machine => String(machine.id) === String(id))?.name ?? id;
const label = (group, value) => te(`operational.${group}.${value}`) ? t(`operational.${group}.${value}`) : value;
onMounted(() => store.refresh());
</script>

<template>
    <section class="page" :aria-busy="store.busy">
        <h1>{{ t('operational.title') }}</h1>
        <p>{{ t('operational.illustrative') }}</p>
        <p v-if="store.error" role="alert">{{ te(store.error) ? t(store.error) : store.error }}</p>
        <p v-if="store.loading" role="status">{{ t('operational.loading') }}</p>
        <button type="button" @click="store.refresh" :disabled="store.busy">{{ t('operational.refresh') }}</button>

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
        </article>
    </section>
</template>

<style scoped>
.table-scroll { overflow: auto; }
table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
th, td { text-align: left; padding: .8rem; border-bottom: 1px solid #ccd7df; }
.anomalous { color: #ad2424; font-weight: bold; }
.alert-card { margin: 1rem 0; }
button { font: inherit; padding: .65rem; border: 1px solid #9bb2c1; border-radius: .4rem; background: #00558c; color: white; cursor: pointer; }
button:disabled { opacity: .65; cursor: wait; }
</style>
