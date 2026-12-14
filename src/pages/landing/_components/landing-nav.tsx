import { Link } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { BrandMark } from '@/components/shared/brand-mark';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { Button } from '@/components/ui/button';
import { SECTION_LINKS } from './landing-data';
import { openSearch } from './open-search';

/** Visitor navigation: sections of this page, search, theme, and the way into the library. */
export const LandingNav = () => {
  return (
    <header className="bg-background/95 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <a href="#top" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <BrandMark size={28} />
          CodeAtlas
        </a>
        <nav aria-label="On this page" className="hidden flex-1 md:block">
          <ul className="flex gap-5">
            {SECTION_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex min-h-10 items-center rounded-sm text-sm font-medium outline-none focus-visible:ring-[3px]"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" className="text-muted-foreground h-10" onClick={openSearch}>
            <Search aria-hidden />
            <span className="sr-only sm:not-sr-only">Search assets</span>
            <kbd className="hidden rounded border px-1 text-xs sm:inline">Ctrl K</kbd>
          </Button>
          <ThemeToggle />
          <Button asChild className="h-10">
            <Link to="/library/$section" params={{ section: 'components' }}>
              Explore the library
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
};
