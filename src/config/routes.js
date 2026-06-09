/**
 * Centralized route configuration.
 *
 * ROUTE_ROLES: maps each route path to an array of allowed roles.
 *   - `null` / empty array: open to all authenticated users.
 *   - `['officer']`: restricted to officers only.
 *
 * Helpers:
 *   - getRouteRoles(path)  → roles array or null
 *   - canAccess(path, userRole) → boolean
 *   - filterRoutesByRole(routes, userRole) → filter nav items
 */

export const ROUTE_ROLES = {
  '/':           null,   // Dashboard — everyone
  '/files':      null,
  '/reports':    null,
  '/accounting': null,
  '/signature':  ['officer'],
  '/users':      ['officer'],
  '/settings':   null,
};

/**
 * Return the allowed roles array for a given path, or null if unrestricted.
 */
export function getRouteRoles(path) {
  return ROUTE_ROLES[path] ?? null;
}

/**
 * Check whether a user with `userRole` can access the given `path`.
 */
export function canAccess(path, userRole) {
  const roles = getRouteRoles(path);
  if (!roles || roles.length === 0) return true;
  if (!userRole) return false;
  return roles.includes(userRole);
}

/**
 * Filter an array of sidebar nav items (objects with `href`) to only
 * include items the user has role to access.
 */
export function filterRoutesByRole(items, userRole) {
  return items.filter((item) => {
    const path = item.href;
    const roles = getRouteRoles(path);
    if (!roles || roles.length === 0) return true;
    if (!userRole) return false;
    return roles.includes(userRole);
  });
}
