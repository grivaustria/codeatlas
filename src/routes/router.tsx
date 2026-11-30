import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
} from '@tanstack/react-router';
import { ensureSession } from '@/api/auth';
import { NotFoundPage, RouteErrorPage } from '@/components/shared/error-pages';
import { AppShell } from '@/layouts/app-shell';

/** Guard for signed-in-only routes: renews the session from the refresh token, else sends to /login. */
async function requireSession({ location }: { location: { href: string } }) {
  if (!(await ensureSession()))
    throw redirect({ to: '/login', search: { redirect: location.href } });
}

const rootRoute = createRootRoute({
  component: AppShell,
  notFoundComponent: NotFoundPage,
  errorComponent: ({ error }) => <RouteErrorPage error={error} />,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: lazyRouteComponent(() => import('@/pages/home'), 'HomePage'),
});

const LoginPageLazy = lazyRouteComponent(() => import('@/pages/auth/login'), 'LoginPage');

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect:
      typeof search.redirect === 'string' && search.redirect.startsWith('/')
        ? search.redirect
        : undefined,
  }),
  component: function LoginRoute() {
    const { redirect: redirectTo } = loginRoute.useSearch();
    return <LoginPageLazy redirectTo={redirectTo} />;
  },
});

const accountRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/account',
  beforeLoad: requireSession,
  component: lazyRouteComponent(() => import('@/pages/account'), 'AccountPage'),
});

const routeTree = rootRoute.addChildren([homeRoute, loginRoute, accountRoute]);

export const router = createRouter({ routeTree, defaultPreload: 'intent' });

declare module '@tanstack/react-router' {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation needs an interface
  interface Register {
    router: typeof router;
  }
}
