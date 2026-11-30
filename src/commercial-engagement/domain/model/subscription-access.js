const moduleFeatures = Object.freeze({
    production: 'PRODUCTION', quality: 'QUALITY', assets: 'ASSETS', operational: 'OPERATIONAL', reports: 'REPORTS',
});

export function featureForPath(path) {
    return typeof path === 'string' ? moduleFeatures[path.split(/[/?#]/)[1]] ?? null : null;
}

export function allowsFeature(subscription, feature) {
    return !feature || (subscription?.state === 'ACTIVE'
        && Array.isArray(subscription.features) && subscription.features.includes(feature));
}
