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
import { NAV_ITEMS } from './nav-items';
import { SiteFooter } from './site-footer';

/**
 * Collapsible sidebar + header + routed content. Below the md breakpoint the sidebar is always the icon rail,
 * so content keeps the width of a phone screen (Stage 4 UI review).
 */
export const AppShell = () => {
  const [collapsed, setCollapsed] = useLocalFlag(STORAGE_KEYS.sidebarCollapsed);
  const signedIn = useIsSignedIn();
  const logout = useLogout();
  const navigate = useNavigate();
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
          'border-sidebar-border bg-sidebar text-sidebar-foreground flex shrink-0 flex-col border-r transition-[width]',
          collapsed ? 'w-14' : 'w-14 md:w-60'
        )}
      >
        <div className="flex h-14 items-center justify-between px-3">
          {collapsed ? null : (
            <span className="hidden items-center gap-2 font-semibold md:flex">
              <BrandMark size={24} />
              CodeAtlas
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="hidden md:inline-flex"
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
              <span className={collapsed ? 'sr-only' : 'sr-only md:not-sr-only'}>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-end gap-2 border-b px-4">
          <Button
            variant="outline"
            size="sm"
            className="text-muted-foreground mr-auto justify-start sm:w-56"
            onClick={() =>
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
            }
          >
            <Search aria-hidden /> <span className="sr-only sm:not-sr-only">Search…</span>
            <kbd className="ml-auto hidden rounded border px-1 text-xs sm:inline">Ctrl K</kbd>
          </Button>
          <ThemeToggle />
          {signedIn ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => logout.mutate(undefined, { onSettled: () => navigate({ to: '/' }) })}
            >
              <LogOut aria-hidden /> Sign out
            </Button>
          ) : (
            <Button variant="ghost" size="sm" asChild>
              <Link to="/login">
                <LogIn aria-hidden /> Sign in
              </Link>
            </Button>
          )}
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
