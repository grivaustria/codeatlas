import { Link, Outlet, useNavigate } from '@tanstack/react-router';
import { LogIn, LogOut, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import { useLogout } from '@/api/auth';
import { CommandPalette } from '@/components/shared/command-palette';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { BrandMark } from '@/components/shared/brand-mark';
import { Button } from '@/components/ui/button';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { useLocalFlag } from '@/hooks/use-local-flag';
import { useIsSignedIn } from '@/stores/auth-store';
import { cn } from '@/utils/cn';
import { MobileNav } from './mobile-nav';
import { NAV_ITEMS } from './nav-items';
import { SiteFooter } from './site-footer';

/** Sign in, or sign out when signed in: in the header on wider screens, at the foot of the phone drawer. */
const AccountButton = ({ className }: { className?: string }) => {
  const signedIn = useIsSignedIn();
  const logout = useLogout();
  const navigate = useNavigate();

  if (signedIn)
    return (
      <Button
        variant="ghost"
        size="sm"
        className={className}
        onClick={() => logout.mutate(undefined, { onSettled: () => navigate({ to: '/' }) })}
      >
        <LogOut aria-hidden /> Sign out
      </Button>
    );

  return (
    <Button variant="ghost" size="sm" className={className} asChild>
      <Link to="/login">
        <LogIn aria-hidden /> Sign in
      </Link>
    </Button>
  );
};

/**
 * Collapsible sidebar + header + routed content. Below the md breakpoint the sidebar gives way to a menu
 * button and a labelled drawer (`MobileNav`), so content gets the full width of a phone screen.
 */
export const AppShell = () => {
  const [collapsed, setCollapsed] = useLocalFlag(STORAGE_KEYS.sidebarCollapsed);
  const signedIn = useIsSignedIn();
  const items = NAV_ITEMS.filter((item) => !item.requiresAuth || signedIn);

  return (
    <div className="flex min-h-screen">
      {/* First stop for keyboard users: past the sidebar and header straight to the page (WCAG 2.4.1). */}
      <a
        href="#main"
        className="bg-background focus-visible:ring-ring sr-only z-50 rounded-md px-3 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus-visible:ring-2"
      >
        Skip to content
      </a>
      <aside
        aria-label="Main navigation"
        className={cn(
          'border-sidebar-border bg-sidebar text-sidebar-foreground hidden shrink-0 flex-col border-r transition-[width] md:flex',
          collapsed ? 'w-14' : 'w-60'
        )}
      >
        <div className="flex h-14 items-center justify-between px-3">
          {collapsed ? null : (
            <span className="flex items-center gap-2 font-semibold">
              <BrandMark size={24} />
              CodeAtlas
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}
          </Button>
        </div>
        <nav className="flex flex-col gap-1 px-2">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              disabled={Boolean(item.comingSoon)}
              title={item.comingSoon ?? (collapsed ? item.label : undefined)}
              className="hover:bg-sidebar-accent data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground flex items-center gap-3 rounded-md px-2 py-2 text-sm aria-disabled:opacity-50 data-[status=active]:font-medium"
            >
              <item.icon className="size-4 shrink-0" aria-hidden />
              <span className={collapsed ? 'sr-only' : undefined}>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background/95 sticky top-0 z-30 flex h-14 items-center justify-end gap-1 border-b px-2 backdrop-blur sm:gap-2 md:static md:px-4">
          <MobileNav
            items={items}
            footer={<AccountButton className="h-11 w-full justify-start px-3 text-base" />}
          />
          <Link
            to="/"
            className="focus-visible:ring-ring/50 flex min-h-11 items-center gap-2 rounded-md px-1 font-semibold outline-none focus-visible:ring-[3px] md:hidden"
          >
            <BrandMark size={24} />
            <span className="sr-only min-[360px]:not-sr-only">CodeAtlas</span>
          </Link>
          <Button
            variant="outline"
            size="sm"
            aria-label="Search"
            className="text-muted-foreground max-md:ml-auto max-md:size-11 max-md:p-0 md:mr-auto md:w-56 md:justify-start"
            onClick={() =>
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
            }
          >
            <Search aria-hidden /> <span className="hidden md:inline">Search…</span>
            <kbd className="ml-auto hidden rounded border px-1 text-xs md:inline">Ctrl K</kbd>
          </Button>
          <ThemeToggle />
          <AccountButton className="hidden md:inline-flex" />
        </header>
        <CommandPalette />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none sm:p-6">
          <Outlet />
        </main>
        <SiteFooter />
      </div>
    </div>
  );
};
