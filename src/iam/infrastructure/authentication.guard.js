import useIamStore from "../application/iam.store.js";
import {canActivate, landingRoute, safeRedirectPath} from "./access-rules.js";
import {useSubscriptionStore} from "../../commercial-engagement/application/subscription.store.js";
import {featureForPath} from "../../commercial-engagement/domain/model/subscription-access.js";

export {canActivate, landingRoute, safeRedirectPath};

/**
 * Router guard (`router.beforeEach`). It waits for the stored session to be recovered, then lets
 * the user through, sends visitors to sign-in (remembering where they were going) or shows the
 * access-denied page to signed-in users who lack the permission. The rules live in access-rules.js.
 * @param {import('vue-router').RouteLocationNormalized} to
 */
export async function authenticationGuard(to) {
    const iam = useIamStore();
    await iam.restoreSession();
    const session = iam.currentSession;
    if (!session) useSubscriptionStore().clear();

    if (to.name === 'home') return landingRoute(session);
    if (canActivate(to.meta, session)) {
        const feature = featureForPath(to.path);
        if (!session || to.meta.public || !feature) return true;

        const subscription = useSubscriptionStore();
        // Revalidate protected navigation, including a new login by the same account.
        await subscription.load(session.userId.value, true);

        if (!iam.currentSession) {
            subscription.clear();
            return {name: 'iam-sign-in', query: {redirect: to.fullPath}};
        }
        // A response for a session that ended while loading cannot authorize its replacement.
        if (iam.currentSession !== session || !canActivate(to.meta, iam.currentSession)) {
            return {name: 'access-denied', query: {from: to.fullPath}};
        }
        if (!subscription.allows(feature)) {
            return {name: 'access-denied', query: {from: to.fullPath, plan: 'required'}};
        }
        return true;
    }
    if (to.meta.guestOnly) return safeRedirectPath(to.query.redirect) ?? landingRoute(session);
    if (!session) return {name: 'iam-sign-in', query: {redirect: to.fullPath}};
    return {name: 'access-denied', query: {from: to.fullPath}};
}
