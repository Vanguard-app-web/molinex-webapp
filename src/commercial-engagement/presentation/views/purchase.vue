<script setup>
import {ref, onMounted, onUnmounted, computed, watch} from 'vue';
import {useRoute, useRouter} from 'vue-router';
import {useI18n} from 'vue-i18n';
import {usePurchaseStore} from '../../application/purchase.store.js';
import {useSubscriptionStore} from '../../application/subscription.store.js';
import useCommercialStore from '../../application/commercial.store.js';
import useIamStore from '../../../iam/application/iam.store.js';
import {Permission} from '../../../iam/domain/model/permission.js';
import PageHeader from '../../../shared/presentation/components/page-header.vue';

const {t} = useI18n();
const route = useRoute();
const router = useRouter();
const store = usePurchaseStore();
const catalog = useCommercialStore();
const iam = useIamStore();
const subscription = useSubscriptionStore();
watch(() => iam.currentSession?.userId.value, userId => subscription.load(userId), {immediate: true});
const email = ref(iam.currentUser?.email?.value || '');
const plan = ref(typeof route.query.plan === 'string' ? route.query.plan : 'ENTERPRISE');
const token = ref('');
const purchaseId = ref(typeof route.query.purchase === 'string' ? route.query.purchase : store.saved()?.id || '');
const fullName = ref('');
const password = ref('');
const millName = ref('');
const millLocation = ref('');
let timer;
let disposed = false;

const returning = computed(() => route.name === 'commercial-purchase-return');
const canPurchase = computed(() => !iam.isAuthenticated || iam.hasPermission(Permission.MANAGE_USERS));
const canCheckout = computed(() => canPurchase.value && (!iam.isAuthenticated || (subscription.loaded && !subscription.active)));
const needsToken = computed(() => store.saved()?.id !== purchaseId.value);
const currentPurchase = computed(() => store.purchase?.id === purchaseId.value.trim() ? store.purchase : null);
const knownStates = ['PENDING_PAYMENT', 'PAID', 'ACTIVE', 'SUSPENDED'];
const stateLabel = computed(() => t(`purchase.states.${knownStates.includes(currentPurchase.value?.state) ? currentPurchase.value.state : 'UNKNOWN'}`));

watch([() => route.name, () => route.query.purchase], () => {
    if (!returning.value) return;
    purchaseId.value = typeof route.query.purchase === 'string' ? route.query.purchase : store.saved()?.id || '';
    token.value = '';
    refresh();
});

async function refresh() {
    if (purchaseId.value && !store.busy) await store.refresh(purchaseId.value.trim(), token.value || undefined);
}

function downloadRecovery() {
    const recovery = store.saved();
    if (!recovery) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(recovery, null, 2)], {type: 'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'molinex-purchase-PRIVATE.json';
    link.click();
    URL.revokeObjectURL(url);
}

async function register() {
    const result = await store.register({password: password.value, fullName: fullName.value,
        millName: millName.value, millLocation: millLocation.value});
    if (result) {
        password.value = '';
        token.value = '';
        await router.push({name: 'iam-sign-in', query: {registered: '1'}});
    }
}

onMounted(async () => {
    if (!catalog.plansLoaded) await catalog.fetchPlans();
    if (disposed) return;
    if (returning.value && purchaseId.value) await refresh();
    if (disposed) return;
    timer = setInterval(() => {
        if (returning.value && currentPurchase.value?.state === 'PENDING_PAYMENT') refresh();
    }, 5000);
});
onUnmounted(() => { disposed = true; clearInterval(timer); password.value = ''; token.value = ''; });
</script>

<template>
  <section class="page purchase-page">
    <page-header :title="t('purchase.title')" :description="t('purchase.sandbox')"/>
    <pv-message v-if="store.error" severity="error" role="alert">{{ t(store.error) }}</pv-message>
    <pv-message v-if="!canPurchase" severity="info">{{ t('purchase.employeeAccount') }}</pv-message>

    <template v-else-if="!returning">
      <p v-if="subscription.active" class="panel">{{ t('purchase.alreadyActive', {plan: subscription.access.planCode}) }}</p>
      <p v-if="subscription.busy" role="status">{{ t('common.loading') }}</p>
      <pv-message v-if="subscription.error" severity="error">{{ t(subscription.error) }}
        <button type="button" @click="subscription.load(iam.currentSession?.userId.value, true)">{{ t('purchase.refresh') }}</button>
      </pv-message>
      <form v-if="canCheckout && !store.started" class="panel purchase-form" @submit.prevent="canCheckout && store.start(email, plan)">
        <label>{{ t('purchase.email') }}<input v-model="email" required type="email" autocomplete="email"></label>
        <label>{{ t('purchase.plan') }}
          <select v-model="plan" required>
            <option v-for="item in catalog.plans" :key="item.id.value" :value="item.id.value">{{ item.name.value }} · {{ item.price.value }}</option>
          </select>
        </label>
        <button :disabled="store.busy || !catalog.plans.length" type="submit">{{ t('purchase.checkout') }}</button>
      </form>
      <section v-if="canCheckout && store.started" class="panel purchase-form">
        <p>{{ t('purchase.saveRecovery') }}</p>
        <pv-message v-if="!store.recoveryPersisted" severity="warn">{{ t('purchase.memoryRecovery') }}</pv-message>
        <button type="button" @click="downloadRecovery">{{ t('purchase.downloadRecovery') }}</button>
        <a :href="store.started.checkoutUrl" rel="noreferrer">{{ t('purchase.openCheckout') }}</a>
        <router-link :to="{name: 'commercial-purchase-return', query: {purchase: store.started.id}}">{{ t('purchase.refresh') }}</router-link>
      </section>
      <router-link to="/sign-in">{{ t('purchase.existing') }}</router-link>
    </template>

    <template v-else>
      <p v-if="route.query.cancelled === '1'" role="status">{{ t('purchase.cancelled') }}</p>
      <form v-if="!currentPurchase" class="panel purchase-form" @submit.prevent="refresh">
        <p>{{ t('purchase.recovery') }}</p>
        <label>{{ t('purchase.purchaseId') }}<input v-model="purchaseId" required autocomplete="off"></label>
        <label>{{ t('purchase.token') }}<input v-model="token" :required="needsToken" type="password" autocomplete="off"></label>
        <button :disabled="store.busy" type="submit">{{ t('purchase.refresh') }}</button>
      </form>
      <section v-if="currentPurchase" class="panel purchase-form" aria-live="polite">
        <p>{{ t('purchase.status') }}: <strong>{{ stateLabel }}</strong></p>
        <p v-if="currentPurchase.state === 'PENDING_PAYMENT'">{{ t('purchase.pending') }}</p>
        <a v-if="currentPurchase.state === 'PENDING_PAYMENT' && currentPurchase.checkoutUrl" :href="currentPurchase.checkoutUrl" rel="noreferrer">{{ t('purchase.openCheckout') }}</a>
        <button v-if="currentPurchase.state !== 'ACTIVE'" type="button" :disabled="store.busy" @click="refresh">{{ t('purchase.refresh') }}</button>
        <router-link v-if="currentPurchase.state === 'ACTIVE'" :to="iam.isAuthenticated ? '/production' : '/sign-in'">{{ t('purchase.open') }}</router-link>
      </section>
      <form v-if="currentPurchase?.state === 'PAID' && !iam.isAuthenticated" class="panel purchase-form" @submit.prevent="register">
        <h2>{{ t('purchase.register') }}</h2><p>{{ currentPurchase.email }}</p>
        <label>{{ t('purchase.fullName') }}<input v-model="fullName" required maxlength="150" autocomplete="name"></label>
        <label>{{ t('purchase.password') }}<input v-model="password" required type="password" minlength="12" maxlength="72" autocomplete="new-password"></label>
        <label>{{ t('purchase.millName') }}<input v-model="millName" required maxlength="150"></label>
        <label>{{ t('purchase.location') }}<input v-model="millLocation" required maxlength="200"></label>
        <button :disabled="store.busy" type="submit">{{ t('purchase.create') }}</button>
      </form>
    </template>
    <router-link to="/plans">{{ t('purchase.back') }}</router-link>
  </section>
</template>

<style scoped>
.purchase-page { max-width: 48rem; }
.purchase-form { display: grid; gap: var(--molinex-space-m); margin: var(--molinex-space-m) 0; }
.purchase-form label { display: grid; gap: 0.5rem; }
input, select, button { font: inherit; padding: 0.8rem; border: 1px solid var(--molinex-border); border-radius: var(--molinex-radius); width: 100%; }
button { background: var(--molinex-primary, #00558c); color: white; cursor: pointer; }
button:disabled { opacity: 0.6; cursor: wait; }
</style>
