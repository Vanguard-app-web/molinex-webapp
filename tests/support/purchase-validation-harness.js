import axios, {AxiosError} from 'axios';
import {createPinia} from 'pinia';
import {usePurchaseStore} from '../../src/commercial-engagement/application/purchase.store.js';
export const recoveryKey = 'molinex-purchase-recovery';
export const recovery = Object.freeze({id: 'fixture-purchase', token: 'fixture-private-key'});
export function createPurchaseHarness() {
  const entries = new Map(), calls = [];
  let handler;
  const checkout = () => ({data: {id: recovery.id, recoveryToken: recovery.token, checkoutUrl: 'https://checkout.example.test/fixture'}});
  Object.defineProperty(globalThis, 'sessionStorage', {configurable: true, value: {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: key => entries.delete(key),
  }});
  axios.defaults.baseURL = 'http://api.test/api/v1';
  // Every request is intercepted here, including invalid paths. No real network fallback exists.
  axios.defaults.adapter = async config => {
    const call = {method: config.method.toUpperCase(), path: config.url,
      token: config.headers.get('X-Purchase-Token'), body: config.data ? JSON.parse(config.data) : undefined};
    calls.push(call);
    const result = await handler(call);
    if (result === 'network') throw new AxiosError('Simulated offline', 'ERR_NETWORK', config, {});
    const response = {data: result.data ?? null, status: result.status ?? 200, statusText: '', headers: {}, config};
    if (response.status >= 400) throw new AxiosError('Simulated rejection', 'ERR_BAD_REQUEST', config, {}, response);
    return response;
  };
  const newStore = () => usePurchaseStore(createPinia());
  return {entries, newStore, checkout,
    http: {calls, use: next => { handler = next; }},
    reset() { entries.clear(); calls.length = 0; handler = checkout; return newStore(); },
  };
}
