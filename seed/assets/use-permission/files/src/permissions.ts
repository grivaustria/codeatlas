export type Role = 'viewer' | 'editor' | 'admin';

/** The one place that says which role may do what. Keep it in sync with the server's policy. */
const PERMISSIONS = {
  'record.read': ['viewer', 'editor', 'admin'],
  'record.create': ['editor', 'admin'],
  'record.update': ['editor', 'admin'],
  'record.archive': ['admin'],
  'settings.manage': ['admin'],
} as const satisfies Record<string, readonly Role[]>;

export type Action = keyof typeof PERMISSIONS;

export function can(role: Role | null | undefined, action: Action): boolean {
  return role !== null && role !== undefined && (PERMISSIONS[action] as readonly Role[]).includes(role);
}
