import type { ReactNode } from 'react';
import { vi } from 'vitest';

/**
 * Stand-in for @tanstack/react-router in page unit tests (layout only: no router is mounted).
 * Links render as plain anchors; navigation is a spy.
 */
export const navigateSpy = vi.fn();

export const routerMock = {
  Link: ({ children, to, ...rest }: { children: ReactNode; to: string; className?: string }) => (
    <a href={to} className={rest.className}>
      {children}
    </a>
  ),
  useNavigate: () => navigateSpy,
  useBlocker: () => undefined,
};
