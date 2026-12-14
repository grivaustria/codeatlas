import { Outlet, useRouterState } from '@tanstack/react-router';
import { CommandPalette } from '@/components/shared/command-palette';
import { useIsSignedIn } from '@/stores/auth-store';
import { AppShell } from './app-shell';

/**
 * Visitors at `/` get the full-width landing page with no sidebar or app header. Every other screen, and `/`
 * for the signed-in owner, sits in the app shell. Ctrl+K search works on both.
 */
export const RootLayout = () => {
  const signedIn = useIsSignedIn();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (signedIn || pathname !== '/') return <AppShell />;
  return (
    <>
      <CommandPalette />
      <Outlet />
    </>
  );
};
