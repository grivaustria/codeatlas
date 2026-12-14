import {
  FileDown,
  FileText,
  FileUp,
  Lock,
  Search,
  SquareTerminal,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { openSearch } from './open-search';

type Feature = { icon: LucideIcon; title: string; body: ReactNode };

const FEATURES: Feature[] = [
  {
    icon: FileUp,
    title: 'Import anything',
    body: 'Drop a project ZIP, a CodeAtlas export or loose files. Preview what will be created, then import all of it or none.',
  },
  {
    icon: FileDown,
    title: 'Export without loss',
    body: 'Download a version, its docs, or a whole library page as a ZIP. Every export imports back exactly as it was.',
  },
  {
    icon: Lock,
    title: 'Public or Private',
    body: 'Private assets stay hidden everywhere: lists, search, counts and downloads. Visitors read only what is marked Public, with its licence.',
  },
  {
    icon: FileText,
    title: 'Docs in 11 sections',
    body: 'From Overview to Changelog, in Markdown with a live preview, plus examples with their input and output.',
  },
  {
    icon: SquareTerminal,
    title: 'Optional server runs',
    body: 'C#, Python and SQL run in a throw-away container with no network and strict time and memory limits, never in the server itself.',
  },
  {
    icon: Search,
    title: 'Find it in seconds',
    body: (
      <>
        Ctrl+K searches names, summaries, tags and documentation from any page.{' '}
        <button
          type="button"
          onClick={openSearch}
          className="text-primary focus-visible:ring-ring/50 rounded-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-[3px]"
        >
          Try it here
        </button>
      </>
    ),
  },
];

export const FeatureGrid = () => {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {FEATURES.map((feature) => (
        <li key={feature.title} className="bg-card flex flex-col gap-2 rounded-lg border p-5">
          <feature.icon className="text-primary size-6" aria-hidden />
          <h3 className="text-lg font-semibold">{feature.title}</h3>
          <p className="text-muted-foreground text-sm">{feature.body}</p>
        </li>
      ))}
    </ul>
  );
};
