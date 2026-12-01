import { useCallback } from 'react';
import { can, type Action, type Role } from './permissions';

/**
 * `const { can } = usePermission(user?.role)`. Client checks only decide what to show;
 * the API must enforce the same rules.
 */
export function usePermission(role: Role | null | undefined) {
  const check = useCallback((action: Action) => can(role, action), [role]);
  return { can: check };
}
