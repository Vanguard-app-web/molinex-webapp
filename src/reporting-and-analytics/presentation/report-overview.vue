<script setup>
import {computed, onMounted, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {useReportStore} from '../application/report.store.js';

const {t} = useI18n();
const store = useReportStore();
const today = new Date();
const firstDay = new Date(today);
firstDay.setUTCDate(firstDay.getUTCDate() - 30);
const from = ref(firstDay.toISOString().slice(0, 10));
const to = ref(today.toISOString().slice(0, 10));
const trendMaximum = computed(() => store.summary?.trends.reduce(
    (maximum, point) => Math.max(maximum, point.processedKilograms), 1,
) ?? 1);

function period() {
    return [from.value + 'T00:00:00Z', to.value + 'T23:59:59.999Z'];
}

function refresh() {
    return store.refresh(...period());
}

onMounted(refresh);
</script>

<template>
  <section class="page">
    <h1>{{ t('reports.title') }}</h1>
    <p>{{ t('reports.description') }}</p>
    <p v-if="store.error" role="alert">{{ store.error }}</p>
    <form class="panel filters" @submit.prevent="refresh">
      <label>{{ t('reports.from') }} <input v-model="from" type="date" required></label>
      <label>{{ t('reports.to') }} <input v-model="to" type="date" required :min="from"></label>
      <button :disabled="store.busy">{{ t('reports.consult') }}</button>
    </form>

    <template v-if="store.summary">
      <div class="metrics">
        <article class="panel"><h2>{{ t('reports.records') }}</h2><strong>{{ store.summary.records }}</strong></article>
        <article class="panel"><h2>{{ t('reports.processed') }}</h2><strong>{{ store.summary.processedKilograms }} kg</strong></article>
        <article class="panel"><h2>{{ t('reports.quality') }}</h2><strong>{{ store.summary.qualityAssessments }}</strong></article>
        <article class="panel">
          <h2>{{ t('reports.waste') }}</h2>
          <strong>{{ store.summary.wasteKilograms }} kg</strong>
          <span v-if="store.summary.wastePercentage != null"> · {{ store.summary.wastePercentage }}%</span>
        </article>
      </div>

      <h2>{{ t('reports.trends') }}</h2>
      <div v-for="point in store.summary.trends" :key="point.date" class="trend">
        <span>{{ point.date.slice(0, 10) }}</span>
        <meter :value="point.processedKilograms" min="0" :max="trendMaximum" :aria-label="point.date"/>
        <span>{{ point.processedKilograms }} kg</span>
      </div>
    </template>
  </section>
</template>

<style scoped>
.filters { display: flex; gap: 1rem; flex-wrap: wrap; margin: 1rem 0; }
.filters label { display: grid; gap: .5rem; }
.metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: 1rem; }
h2 { font-size: 1.1rem; }
strong { font-size: 1.5rem; }
button, input { font: inherit; padding: .7rem; border: 1px solid #abc0ce; border-radius: .4rem; }
button { background: #00558c; color: white; cursor: pointer; }
.trend { display: flex; gap: 1rem; align-items: center; margin: .6rem 0; }
.trend meter { flex: 1; min-width: 3rem; height: 1.5rem; }
</style>
