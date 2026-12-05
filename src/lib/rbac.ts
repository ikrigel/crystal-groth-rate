/**
 * Role-based access control (RBAC).
 *
 * Two roles:
 * - `admin`: full access, including user and role management and every formula.
 * - `researcher`: works on their own formulas; can share, export and import;
 *   cannot see other people's formulas unless they were shared.
 *
 * Every API handler and server page must call `can()` before acting. Keep
 * the rules here, in one place, so the permission matrix is testable.
 */

/** Role names, mirrored from the database enum. */
export type Role = 'admin' | 'researcher';

/** Operations that the app authorises. */
export type Action =
  | 'manage_users'
  | 'view_all_formulas'
  | 'create_formula'
  | 'edit_formula'
  | 'share_formula'
  | 'export_formula'
  | 'import_formula';

/** The signed-in person performing an action. */
export interface Actor {
  id: string;
  role: Role;
}

/** The item being acted on. `ownerId` is needed for ownership checks. */
export interface Resource {
  ownerId?: string;
}

/**
 * Decides whether `actor` may perform `action` on `resource`.
 *
 * Rules:
 * - No actor (signed out): always denied.
 * - Admin: always allowed.
 * - Researcher: may create, share, export and import; may edit only items
 *   they own; may not manage users or view all formulas.
 *
 * @param actor the signed-in user, or null when signed out
 * @param action the operation requested
 * @param resource the target item, used for ownership checks
 * @returns true when the action is allowed
 */
export function can(actor: Actor | null, action: Action, resource: Resource = {}): boolean {
  if (!actor) return false;
  if (actor.role === 'admin') return true;

  switch (action) {
    case 'create_formula':
    case 'share_formula':
    case 'export_formula':
    case 'import_formula':
      return true;
    case 'edit_formula':
      // A researcher may change only the formulas they own.
      return resource.ownerId !== undefined && resource.ownerId === actor.id;
    case 'manage_users':
    case 'view_all_formulas':
      return false;
    default:
      return false;
  }
}
