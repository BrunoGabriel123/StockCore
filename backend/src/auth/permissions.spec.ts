import { UserRole } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { Permission, roleHasPermission } from './permissions.js';

describe('RBAC permissions', () => {
  it('ADMIN tem acesso de escrita', () => {
    expect(roleHasPermission(UserRole.ADMIN, Permission.PRODUCTS_WRITE)).toBe(
      true,
    );
    expect(
      roleHasPermission(UserRole.ADMIN, Permission.CATEGORIES_WRITE),
    ).toBe(true);
    expect(roleHasPermission(UserRole.ADMIN, Permission.MOVEMENTS_WRITE)).toBe(
      true,
    );
  });

  it('OPERATOR não gerencia produtos ou categorias', () => {
    expect(
      roleHasPermission(UserRole.OPERATOR, Permission.PRODUCTS_WRITE),
    ).toBe(false);
    expect(
      roleHasPermission(UserRole.OPERATOR, Permission.CATEGORIES_WRITE),
    ).toBe(false);
    expect(
      roleHasPermission(UserRole.OPERATOR, Permission.MOVEMENTS_WRITE),
    ).toBe(true);
  });

  it('VIEWER é somente leitura', () => {
    expect(roleHasPermission(UserRole.VIEWER, Permission.DASHBOARD_READ)).toBe(
      true,
    );
    expect(roleHasPermission(UserRole.VIEWER, Permission.MOVEMENTS_WRITE)).toBe(
      false,
    );
    expect(roleHasPermission(UserRole.VIEWER, Permission.PRODUCTS_WRITE)).toBe(
      false,
    );
  });
});