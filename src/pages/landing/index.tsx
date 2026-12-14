import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SiteFooter } from '@/layouts/site-footer';
import { EditorDemo } from './_components/editor-demo';
import { FeatureGrid } from './_components/feature-grid';
import { HeroTypeCase } from './_components/hero-type-case';
import { HERO_FACTS } from './_components/landing-data';
import { LandingNav } from './_components/landing-nav';
import { PublicAssets } from './_components/public-assets';
import { VersionsDemo } from './_components/versions-demo';

const Section = ({
  id,
  eyebrow,
  title,
  intro,
  sample,
  muted,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro?: string;
  /** Marks a section whose demo runs on built-in sample data. */
  sample?: boolean;
  muted?: boolean;
  children: ReactNode;
}) => {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={muted ? 'bg-muted/40 scroll-mt-16 border-y' : 'scroll-mt-16'}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-7 px-4 py-20 sm:px-6">
        <div className="flex max-w-2xl flex-col gap-2.5">
          <p className="text-primary flex items-center gap-2 text-sm font-semibold">
            {eyebrow}
            {sample ? <Badge variant="muted">Sample data</Badge> : null}
          </p>
          <h2 id={`${id}-title`} className="text-3xl font-bold tracking-tight sm:text-4xl">
            {title}
          </h2>
          {intro ? <p className="text-muted-foreground text-lg">{intro}</p> : null}
        </div>
        {children}
      </div>
    </section>
  );
};

/** What signed-out visitors see at `/`: what CodeAtlas is, its Public assets, and the way in. */
export const LandingPage = () => {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="bg-background focus-visible:ring-ring sr-only z-50 rounded-md px-3 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus-visible:ring-2"
      >
        Skip to content
      </a>
      <LandingNav />
      {/* The hero's tilted type case can reach past the screen edge; clip it there, no sideways scroll. */}
      <main id="main" tabIndex={-1} className="flex-1 overflow-x-clip outline-none">
        <section
          id="top"
          aria-labelledby="top-title"
          className="mx-auto max-w-6xl px-4 pt-16 pb-12 sm:px-6 lg:pt-24"
        >
          <div className="flex flex-wrap items-center gap-12">
            <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-6">
              <p className="bg-secondary text-secondary-foreground self-start rounded-md px-3 py-1 text-sm font-semibold">
                A personal engineering library
              </p>
              <h1
                id="top-title"
                className="text-4xl leading-[1.05] font-bold tracking-tight sm:text-6xl"
              >
                Your engineering knowledge, organized and reusable.
              </h1>
              <p className="text-muted-foreground max-w-xl text-lg">
                Components, helpers, hooks and snippets in one place, each with its docs, versions
                and a live preview. Everything marked Public is open to read, try and download.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="h-12 px-6 text-base">
                  <Link to="/library/$section" params={{ section: 'components' }}>
                    Explore the library <ArrowRight aria-hidden />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-12 px-6 text-base">
                  <a href="#preview">See a live preview</a>
                </Button>
              </div>
              <dl className="grid grid-cols-2 gap-4 border-t pt-6 sm:grid-cols-4">
                {HERO_FACTS.map((fact) => (
                  <div key={fact.label}>
                    <dt className="text-muted-foreground text-sm">{fact.label}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="min-w-0 flex-[1_1_420px]">
              <HeroTypeCase />
            </div>
          </div>
        </section>

        <Section
          id="library"
          eyebrow="Library"
          title="The newest Public assets"
          intro="Open one to read its docs, try its preview, or download it with its licence."
          muted
        >
          <PublicAssets />
        </Section>

        <Section
          id="preview"
          eyebrow="Editor and live preview"
          title="Change a prop. See it at once."
          intro="Assets are written in a browser editor with a sandboxed preview. On any Public asset you can open the same preview and try its props, at any screen size. Try it on this sample Button."
          sample
        >
          <EditorDemo />
        </Section>

        <Section
          id="versions"
          eyebrow="Versions"
          title="Nothing is overwritten. Ever."
          intro="Each change becomes a new semver version with a note on what changed. Compare any two, or bring an old one back as a new version."
          sample
          muted
        >
          <VersionsDemo />
        </Section>

        <Section id="features" eyebrow="And the rest" title="Built for code you'd hate to rewrite">
          <FeatureGrid />
        </Section>

        <section
          aria-labelledby="cta-title"
          className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6"
        >
          <div className="bg-primary text-primary-foreground flex flex-wrap items-center justify-between gap-8 rounded-xl p-8 sm:p-12">
            <div className="flex max-w-xl flex-col gap-2">
              <h2 id="cta-title" className="text-3xl font-bold tracking-tight">
                Everything marked Public is open to read.
              </h2>
              <p className="text-lg opacity-90">
                Each asset comes with its docs, examples and licence. Download any of them as a ZIP
                and reuse it under that licence.
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              className="text-primary h-12 border-transparent px-6 text-base"
            >
              <Link to="/library/$section" params={{ section: 'components' }}>
                Explore the library
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <p className="text-muted-foreground mx-auto w-full max-w-6xl px-4 pb-2 text-sm sm:px-6">
        Own this library?{' '}
        <Link to="/login" className="text-primary font-medium underline-offset-4 hover:underline">
          Owner sign-in
        </Link>
      </p>
      <SiteFooter />
    </div>
  );
};
