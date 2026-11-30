/**
 * Capabilities a role grants across administration, operations, monitoring and reporting.
 * @readonly
 * @enum {string}
 */
export const Permission = Object.freeze({
    MANAGE_USERS: 'MANAGE_USERS',
    MANAGE_PRODUCTION: 'MANAGE_PRODUCTION',
    MANAGE_MAINTENANCE: 'MANAGE_MAINTENANCE',
    VIEW_OPERATIONAL_INFORMATION: 'VIEW_OPERATIONAL_INFORMATION',
    VIEW_REPORTS: 'VIEW_REPORTS',
});

export const permissions = Object.freeze(Object.values(Permission));

/** @param {unknown} value */
export function isPermission(value) {
    return permissions.includes(value);
}
