import { UserRole } from '@prisma/client';

export const Permission = {
  DASHBOARD_READ: 'dashboard:read',
  PRODUCTS_READ: 'products:read',
  PRODUCTS_WRITE: 'products:write',
  CATEGORIES_READ: 'categories:read',
  CATEGORIES_WRITE: 'categories:write',
  MOVEMENTS_READ: 'movements:read',
  MOVEMENTS_WRITE: 'movements:write',
} as const;

export type PermissionKey = (typeof Permission)[keyof typeof Permission];

const ALL_READ: PermissionKey[] = [
  Permission.DASHBOARD_READ,
  Permission.PRODUCTS_READ,
  Permission.CATEGORIES_READ,
  Permission.MOVEMENTS_READ,
];

const ALL_WRITE: PermissionKey[] = [
  Permission.PRODUCTS_WRITE,
  Permission.CATEGORIES_WRITE,
  Permission.MOVEMENTS_WRITE,
];

export const ROLE_PERMISSIONS: Record<UserRole, readonly PermissionKey[]> = {
  [UserRole.ADMIN]: [...ALL_READ, ...ALL_WRITE],
  [UserRole.OPERATOR]: [
    Permission.DASHBOARD_READ,
    Permission.PRODUCTS_READ,
    Permission.CATEGORIES_READ,
    Permission.MOVEMENTS_READ,
    Permission.MOVEMENTS_WRITE,
  ],
  [UserRole.VIEWER]: [...ALL_READ],
};

export function roleHasPermission(
  role: UserRole,
  permission: PermissionKey,
): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}