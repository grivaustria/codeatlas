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
      <div className="mx-auto flex max-w-6xl items-center gap-x-6 px-4 py-2 sm:px-6 sm:py-3">
        <a
          href="#top"
          className="flex min-h-11 items-center gap-2 text-lg font-bold tracking-tight"
        >
          <BrandMark size={28} />
          CodeAtlas
        </a>
        {/* Section links and the full search button need about 1000px; below lg the header keeps one row. */}
        <nav aria-label="On this page" className="hidden flex-1 lg:block">
          <ul className="flex gap-5">
            {SECTION_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex min-h-10 items-center rounded-sm text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-[3px]"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            aria-label="Search assets"
            className="text-muted-foreground size-11 p-0 lg:h-10 lg:w-auto lg:px-4"
            onClick={openSearch}
          >
            <Search aria-hidden />
            <span className="hidden lg:inline">Search assets</span>
            <kbd className="hidden rounded border px-1 text-xs lg:inline">Ctrl K</kbd>
          </Button>
          <ThemeToggle />
          {/* The hero repeats this call to action right below, so phones skip it here to keep one row. */}
          <Button asChild className="hidden h-10 whitespace-nowrap sm:inline-flex">
            <Link to="/library/$section" params={{ section: 'components' }}>
              Explore the library
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
};
