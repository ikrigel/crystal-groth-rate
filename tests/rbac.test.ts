import { describe, expect, it } from 'vitest';
import { can, type Actor } from '../src/lib/rbac';

const admin: Actor = { id: 'a1', role: 'admin' };
const alice: Actor = { id: 'r1', role: 'researcher' };
const bob: Actor = { id: 'r2', role: 'researcher' };

describe('RBAC matrix', () => {
  it('denies everything when signed out', () => {
    expect(can(null, 'create_formula')).toBe(false);
    expect(can(null, 'manage_users')).toBe(false);
  });

  it('gives the admin every action, including on others\' items', () => {
    expect(can(admin, 'manage_users')).toBe(true);
    expect(can(admin, 'view_all_formulas')).toBe(true);
    expect(can(admin, 'edit_formula', { ownerId: 'r1' })).toBe(true);
  });

  it('lets researchers create, share, export and import', () => {
    for (const action of ['create_formula', 'share_formula', 'export_formula', 'import_formula'] as const) {
      expect(can(alice, action)).toBe(true);
    }
  });

  it('lets a researcher edit only their own formulas', () => {
    expect(can(alice, 'edit_formula', { ownerId: 'r1' })).toBe(true);
    expect(can(alice, 'edit_formula', { ownerId: 'r2' })).toBe(false);
    expect(can(bob, 'edit_formula', {})).toBe(false);
  });

  it('keeps user management and global views from researchers', () => {
    expect(can(alice, 'manage_users')).toBe(false);
    expect(can(alice, 'view_all_formulas')).toBe(false);
  });
});
