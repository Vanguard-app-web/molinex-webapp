import {computed} from "vue";
import {useRouter} from "vue-router";
import useIamStore from "../../application/iam.store.js";
import {canActivate} from "../../infrastructure/access-rules.js";
import {useSubscriptionStore} from "../../../commercial-engagement/application/subscription.store.js";
import {featureForPath} from "../../../commercial-engagement/domain/model/subscription-access.js";

/**
 * Access checks for the interface. They only decide what to show; the router guard and the API
 * enforce access independently.
 */
export function useAccessControl() {
    const iam = useIamStore();
    const router = useRouter();
    const subscription = useSubscriptionStore();

    const session = computed(() => iam.currentSession);

    /** @param {string} permission a Permission. */
    const can = permission => iam.hasPermission(permission);

    /**
     * Whether a link should be offered. Visitors still see links to protected routes (following
     * one leads to sign-in); signed-in users never see a link they cannot use.
     * @param {import('vue-router').RouteLocationRaw} location
     */
    const canOffer = location => {
        if (!session.value) return true;
        try {
            const target = router.resolve(location);
            if (!canActivate(target.meta, session.value)) return false;
            const feature = featureForPath(target.path);
            return !feature || (subscription.loaded && subscription.allows(feature));
        } catch {
            return true;
        }
    };

    return {session, can, canOffer};
}
