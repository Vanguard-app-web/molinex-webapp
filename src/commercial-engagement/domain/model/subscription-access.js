const moduleFeatures = Object.freeze({
    production: 'PRODUCTION', quality: 'QUALITY', assets: 'ASSETS', operational: 'OPERATIONAL', reports: 'REPORTS',
});

export function featureForPath(path) {
    if (typeof path !== 'string') return null;
    try {
        // Vue Router accepts case-insensitive and percent-encoded module paths.
        const module = decodeURIComponent(path.split(/[/?#]/)[1] ?? '').toLowerCase();
        return moduleFeatures[module] ?? null;
    } catch {
        return null;
    }
}

export function allowsFeature(subscription, feature) {
    return !feature || (subscription?.state === 'ACTIVE'
        && Array.isArray(subscription.features) && subscription.features.includes(feature));
}
