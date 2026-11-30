import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createSubscriptionHarness, activeAccess} from '../support/subscription-validation-harness.js';

let h;
let store;
before(async () => { h = await createSubscriptionHarness(); });
after(async () => { await h?.close(); });
beforeEach(() => { store = h.reset(); });

test('all five current module prefixes map at nested paths and ignore unrelated prefixes', () => {
    const {featureForPath} = h.rules;
    for (const [module, feature] of Object.entries({
        production: 'PRODUCTION', quality: 'QUALITY', assets: 'ASSETS', operational: 'OPERATIONAL', reports: 'REPORTS',
    })) {
        assert.equal(featureForPath('/' + module), feature);
        assert.equal(featureForPath('/' + module + '/details?view=recent#row'), feature);
        assert.equal(featureForPath('/' + module + '-other'), null);
    }
    for (const path of [null, undefined, 17, '', '/', '/plans', '/profile', '/sign-in']) {
        assert.equal(featureForPath(path), null);
    }
});

test('every benefit requires the exact active state and its own feature entry', () => {
    const {allowsFeature} = h.rules;
    const features = ['PRODUCTION', 'QUALITY', 'ASSETS', 'OPERATIONAL', 'REPORTS'];
    for (const feature of features) {
        assert.equal(allowsFeature(activeAccess({features: [feature]}), feature), true);
        assert.equal(allowsFeature(activeAccess({features: features.filter(value => value !== feature)}), feature), false);
        assert.equal(allowsFeature(activeAccess({state: 'INACTIVE', features}), feature), false);
        assert.equal(allowsFeature(activeAccess({state: 'SUSPENDED', features}), feature), false);
        assert.equal(allowsFeature(activeAccess({features: feature}), feature), false);
    }
    assert.equal(allowsFeature(null, 'PRODUCTION'), false);
    assert.equal(allowsFeature(null, null), true);
});
