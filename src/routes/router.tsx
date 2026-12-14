import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  notFound,
  redirect,
} from '@tanstack/react-router';
import { ensureSession } from '@/api/auth';
import type { Visibility } from '@/api/assets';
import { NotFoundPage, RouteErrorPage } from '@/components/shared/error-pages';
import { RootLayout } from '@/layouts/root-layout';
import { isContentPart, type ContentPart } from '@/pages/assets/content/content-parts';
import { isDetailTab, type DetailTab } from '@/pages/assets/detail/_components/detail-tab-ids';
import { isLegalSlug } from '@/pages/legal/legal.types';
import type { LibrarySearch } from '@/pages/library';
import { PAGE_SIZE_OPTIONS } from '@/constants/search';
import { useIsSignedIn } from '@/stores/auth-store';

/** Guard for signed-in-only routes: renews the session from the refresh token, else sends to /login. */
const requireSession = async ({ location }: { location: { href: string } }) => {
  if (!(await ensureSession()))
    throw redirect({ to: '/login', search: { redirect: location.href } });
};

/** Restores a session on first load (if a refresh token exists) so owner-only data appears without a click. */
const trySession = async () => {
  await ensureSession();
};

const text = (v: unknown) => (typeof v === 'string' && v.length > 0 ? v : undefined);
const positive = (v: unknown) => (typeof v === 'number' && v > 1 ? Math.floor(v) : undefined);

const rootRoute = createRootRoute({
  beforeLoad: trySession,
  component: RootLayout,
  notFoundComponent: NotFoundPage,
  errorComponent: ({ error }) => <RouteErrorPage error={error} />,
});

const DashboardPageLazy = lazyRouteComponent(() => import('@/pages/dashboard'), 'DashboardPage');
const LandingPageLazy = lazyRouteComponent(() => import('@/pages/landing'), 'LandingPage');

// Visitors get the landing page at `/`; the signed-in owner gets the dashboard (RootLayout drops the shell for visitors).
const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: function HomeRoute() {
    return useIsSignedIn() ? <DashboardPageLazy /> : <LandingPageLazy />;
  },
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

const LibraryPageLazy = lazyRouteComponent(() => import('@/pages/library'), 'LibraryPage');

const libraryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/library/$section',
  validateSearch: (search: Record<string, unknown>): LibrarySearch => ({
    q: text(search.q),
    category: text(search.category),
    technology: text(search.technology),
    tag: text(search.tag),
    sort: text(search.sort),
    page: positive(search.page),
    pageSize: PAGE_SIZE_OPTIONS.find((size) => size === Number(search.pageSize)),
    view: search.view === 'card' || search.view === 'table' ? search.view : undefined,
    visibility:
      search.visibility === 'Public' || search.visibility === 'Private'
        ? (search.visibility as Visibility)
        : undefined,
    archived: search.archived === true ? true : undefined,
  }),
  component: function LibraryRoute() {
    const { section } = libraryRoute.useParams();
    const search = libraryRoute.useSearch();
    const navigate = libraryRoute.useNavigate();
    return (
      <LibraryPageLazy
        key={section}
        section={section}
        search={search}
        onSearchChange={(patch: Partial<LibrarySearch>) =>
          navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })
        }
      />
    );
  },
});

const AssetFormLazy = lazyRouteComponent(() => import('@/pages/assets/form'), 'AssetFormPage');

const newAssetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/assets/new',
  beforeLoad: requireSession,
  validateSearch: (search: Record<string, unknown>): { type?: string } => ({
    type: text(search.type),
  }),
  component: function NewAssetRoute() {
    const { type } = newAssetRoute.useSearch();
    return <AssetFormLazy typeCode={type} />;
  },
});

const AssetDetailLazy = lazyRouteComponent(
  () => import('@/pages/assets/detail'),
  'AssetDetailPage'
);

const assetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/assets/$slug',
  validateSearch: (search: Record<string, unknown>): { tab?: DetailTab } => ({
    tab: isDetailTab(search.tab) && search.tab !== 'overview' ? search.tab : undefined,
  }),
  component: function AssetRoute() {
    const { slug } = assetRoute.useParams();
    const { tab } = assetRoute.useSearch();
    const navigate = assetRoute.useNavigate();
    return (
      <AssetDetailLazy
        key={slug}
        slug={slug}
        tab={tab}
        onTabChange={(next: DetailTab) =>
          navigate({ search: { tab: next === 'overview' ? undefined : next }, replace: true })
        }
      />
    );
  },
});

const editAssetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/assets/$slug/edit',
  beforeLoad: requireSession,
  component: function EditAssetRoute() {
    const { slug } = editAssetRoute.useParams();
    return <AssetFormLazy key={slug} slug={slug} />;
  },
});

const AssetContentLazy = lazyRouteComponent(
  () => import('@/pages/assets/content'),
  'AssetContentPage'
);

const assetContentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/assets/$slug/content',
  beforeLoad: requireSession,
  validateSearch: (search: Record<string, unknown>): { part?: ContentPart; section?: string } => ({
    part: isContentPart(search.part) ? search.part : undefined,
    section: text(search.section),
  }),
  component: function AssetContentRoute() {
    const { slug } = assetContentRoute.useParams();
    const { part, section } = assetContentRoute.useSearch();
    return <AssetContentLazy key={slug} slug={slug} part={part} section={section} />;
  },
});

const AssetVersionLazy = lazyRouteComponent(
  () => import('@/pages/assets/version'),
  'AssetVersionPage'
);

// Read-only view of one version; visibility follows the asset (anonymous for Public assets).
const assetVersionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/assets/$slug/versions/$version',
  component: function AssetVersionRoute() {
    const { slug, version } = assetVersionRoute.useParams();
    return <AssetVersionLazy key={`${slug}-${version}`} slug={slug} version={version} />;
  },
});

const AssetCompareLazy = lazyRouteComponent(
  () => import('@/pages/assets/compare'),
  'AssetComparePage'
);

// Two versions side by side (D-42); the version pair lives in the URL so it can be shared.
const assetCompareRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/assets/$slug/compare',
  validateSearch: (search: Record<string, unknown>): { from?: string; to?: string } => ({
    from: text(search.from),
    to: text(search.to),
  }),
  component: function AssetCompareRoute() {
    const { slug } = assetCompareRoute.useParams();
    const { from, to } = assetCompareRoute.useSearch();
    const navigate = assetCompareRoute.useNavigate();
    return (
      <AssetCompareLazy
        key={slug}
        slug={slug}
        from={from}
        to={to}
        onChange={(next) => navigate({ search: next, replace: true })}
      />
    );
  },
});

// Monaco and the editor load only on this route (NFR-PERF-02).
const AssetWorkspaceLazy = lazyRouteComponent(
  () => import('@/pages/assets/workspace'),
  'AssetWorkspacePage'
);

const assetWorkspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/assets/$slug/workspace',
  beforeLoad: requireSession,
  component: function AssetWorkspaceRoute() {
    const { slug } = assetWorkspaceRoute.useParams();
    return <AssetWorkspaceLazy key={slug} slug={slug} />;
  },
});

const scratchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/scratch',
  beforeLoad: requireSession,
  component: lazyRouteComponent(() => import('@/pages/scratch'), 'ScratchPage'),
});

const importRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/import',
  beforeLoad: requireSession,
  component: lazyRouteComponent(() => import('@/pages/import'), 'ImportPage'),
});

// The scratch editor shares the lazy editor chunk with the asset editor (NFR-PERF-02).
const ScratchWorkspaceLazy = lazyRouteComponent(
  () => import('@/pages/scratch/workspace'),
  'ScratchWorkspacePage'
);

const scratchWorkspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/scratch/$uid',
  beforeLoad: requireSession,
  component: function ScratchWorkspaceRoute() {
    const { uid } = scratchWorkspaceRoute.useParams();
    return <ScratchWorkspaceLazy key={uid} uid={uid} />;
  },
});

const categoriesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/categories',
  component: lazyRouteComponent(() => import('@/pages/categories'), 'CategoriesPage'),
});

const DocumentationLazy = lazyRouteComponent(
  () => import('@/pages/documentation'),
  'DocumentationPage'
);

const documentationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/documentation',
  validateSearch: (search: Record<string, unknown>): { asset?: string } => ({
    asset: text(search.asset),
  }),
  component: function DocumentationRoute() {
    const { asset } = documentationRoute.useSearch();
    const navigate = documentationRoute.useNavigate();
    return (
      <DocumentationLazy
        asset={asset}
        onSelect={(slug: string) => navigate({ search: { asset: slug } })}
      />
    );
  },
});

const tagsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tags',
  beforeLoad: requireSession,
  component: lazyRouteComponent(() => import('@/pages/tags'), 'TagsPage'),
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  beforeLoad: requireSession,
  component: lazyRouteComponent(() => import('@/pages/settings'), 'SettingsPage'),
});

// Legal pages are public and static (D-57); unknown documents fall through to the 404 page.
const legalIndexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/legal',
  component: lazyRouteComponent(() => import('@/pages/legal'), 'LegalIndexPage'),
});

const LegalDocumentLazy = lazyRouteComponent(() => import('@/pages/legal'), 'LegalDocumentPage');

const legalDocumentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/legal/$doc',
  beforeLoad: ({ params }) => {
    if (!isLegalSlug(params.doc)) throw notFound();
  },
  component: function LegalDocumentRoute() {
    const { doc } = legalDocumentRoute.useParams();
    return isLegalSlug(doc) ? <LegalDocumentLazy slug={doc} /> : <NotFoundPage />;
  },
});

const routeTree = rootRoute.addChildren([
  dashboardRoute,
  loginRoute,
  accountRoute,
  libraryRoute,
  newAssetRoute,
  assetRoute,
  editAssetRoute,
  assetContentRoute,
  assetWorkspaceRoute,
  assetVersionRoute,
  assetCompareRoute,
  scratchRoute,
  importRoute,
  scratchWorkspaceRoute,
  categoriesRoute,
  documentationRoute,
  tagsRoute,
  settingsRoute,
  legalIndexRoute,
  legalDocumentRoute,
]);

export const router = createRouter({ routeTree, defaultPreload: 'intent' });

declare module '@tanstack/react-router' {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation needs an interface
  interface Register {
    router: typeof router;
  }
}
