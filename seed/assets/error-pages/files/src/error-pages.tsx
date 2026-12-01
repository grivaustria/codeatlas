import type { ReactNode } from 'react';
import { Compass, TriangleAlert, type LucideIcon } from 'lucide-react';

type ErrorLayoutProps = {
  icon: LucideIcon;
  code: string;
  title: string;
  message: string;
  children: ReactNode;
};

export function ErrorLayout({ icon: Icon, code, title, message, children }: ErrorLayoutProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md text-center">
        <Icon aria-hidden="true" className="mx-auto size-10 text-primary" />
        <p className="mt-6 font-mono text-xs tracking-[0.3em] text-muted-foreground uppercase">{code}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-3 text-muted-foreground">{message}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>
      </div>
    </main>
  );
}

/** For any address that does not exist. */
export function NotFoundPage({ homeHref = '/' }: { homeHref?: string }) {
  return (
    <ErrorLayout icon={Compass} code="Page not found" title="We can't find that page" message="The link may be old or mistyped.">
      <a href={homeHref} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40">
        Go to the homepage
      </a>
    </ErrorLayout>
  );
}

type ErrorPageProps = {
  title?: string;
  message?: string;
  onRetry: () => void;
  homeHref?: string;
};

/** When a page crashes or fails to load: what happened and a way forward. Never shows raw errors. */
export function ErrorPage({
  title = 'Something went wrong',
  message = 'Try again in a moment. If it keeps happening, reload the page.',
  onRetry,
  homeHref = '/',
}: ErrorPageProps) {
  return (
    <ErrorLayout icon={TriangleAlert} code="Error" title={title} message={message}>
      <button type="button" onClick={onRetry} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40">
        Try again
      </button>
      <a href={homeHref} className="inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40">
        Go to the homepage
      </a>
    </ErrorLayout>
  );
}
