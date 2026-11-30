import {PlanId} from "./plan-id.js";
import {PlanName} from "./plan-name.js";
import {PriceLabel} from "./price-label.js";

/**
 * Read Model of a plan the API publishes. The application only displays it.
 */
export class Plan {
    #id;
    #name;
    #price;
    #description;
    #features;
    #featureAvailability;

    /**
     * @param {{id: PlanId, name: PlanName, price: PriceLabel, description?: string,
     *          features: string[], featureAvailability?: {code: string, label: string, included: boolean}[]}} props
     */
    constructor({id, name, price, description = '', features, featureAvailability = null}) {
        if (!(id instanceof PlanId)) throw new Error('A plan requires its id.');
        if (!(name instanceof PlanName)) throw new Error('A plan requires its name.');
        if (!(price instanceof PriceLabel)) throw new Error('A plan requires its price label.');
        if (typeof description !== 'string') throw new Error('A plan description must be text.');
        if (!Array.isArray(features) || !features.every(feature => typeof feature === 'string' && feature.trim())) {
            throw new Error('A plan requires its list of features.');
        }
        const availability = featureAvailability ?? features.map((label, index) => ({
            code: `LEGACY_${index + 1}`, label, included: true,
        }));
        if (!Array.isArray(availability) || !availability.every(feature =>
            feature && typeof feature.code === 'string' && feature.code.trim()
            && typeof feature.label === 'string' && feature.label.trim()
            && typeof feature.included === 'boolean')) {
            throw new Error('A plan requires valid feature availability.');
        }
        this.#id = id;
        this.#name = name;
        this.#price = price;
        this.#description = description.trim();
        this.#features = Object.freeze(features.map(feature => feature.trim()));
        this.#featureAvailability = Object.freeze(availability.map(feature => Object.freeze({
            code: feature.code.trim(), label: feature.label.trim(), included: feature.included,
        })));
    }

    get id() {
        return this.#id;
    }

    get name() {
        return this.#name;
    }

    get price() {
        return this.#price;
    }

    get description() {
        return this.#description;
    }

    get features() {
        return this.#features;
    }

    get featureAvailability() {
        return this.#featureAvailability;
    }
}
