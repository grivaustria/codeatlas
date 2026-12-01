import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

type GuardProps = {
  isAuthenticated: boolean;
  children: ReactNode;
  /** Where to send people who may not see the page. */
  redirectTo?: string;
};

/** Signed-in users only; others go to sign-in and come back afterwards (`state.from`). */
export function ProtectedRoute({ isAuthenticated, children, redirectTo = '/login' }: GuardProps) {
  const location = useLocation();
  return isAuthenticated ? children : <Navigate replace to={redirectTo} state={{ from: location }} />;
}

/** Signed-out users only (sign-in, sign-up); signed-in users go home. */
export function PublicOnlyRoute({ isAuthenticated, children, redirectTo = '/' }: GuardProps) {
  return isAuthenticated ? <Navigate replace to={redirectTo} /> : children;
}
