export { PRIMARY_ROLES, type PrimaryRole } from '@gpmp/shared-types';
// These are identifiers only. No authorization grants until the reviewed RBAC module.
export const PERMISSIONS = ['property:view','property:create','property:approve','listing:publish','application:review','application:approve','lease:manage','payment:refund','maintenance:assign','ticket:resolve','user:manage','system:configure'] as const;
export type Permission = typeof PERMISSIONS[number];
export const ROLE_GRANTS = Object.freeze({}); // deny by default; not the final matrix
