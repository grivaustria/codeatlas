import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/cn';
import { DETAIL_TABS, type DetailTab } from './detail-tab-ids';

/** Sections later phases fill in (FR-LIB-03): shown disabled with their phase, never mocked. */
const COMING = [
  { label: 'Preview', phase: 'Phase 4' },
  { label: 'Configuration', phase: 'Phase 5' },
];

type DetailTabsProps = {
  active: DetailTab;
  onChange: (tab: DetailTab) => void;
  /** The Tests tab only appears when the version has test files. */
  hasTests: boolean;
};

export function DetailTabs({ active, onChange, hasTests }: DetailTabsProps) {
  const tabs = DETAIL_TABS.filter((t) => t.id !== 'tests' || hasTests);
  return (
    <div className="flex flex-wrap items-center gap-1 border-b" role="tablist" aria-label="Asset">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`tab-${tab.id}`}
          aria-selected={active === tab.id}
          aria-controls={`panel-${tab.id}`}
          onClick={() => onChange(tab.id)}
          className={cn(
            'focus-visible:ring-ring/50 -mb-px border-b-2 px-3 py-2 text-sm outline-none focus-visible:ring-[3px]',
            active === tab.id
              ? 'border-primary font-medium'
              : 'text-muted-foreground hover:text-foreground border-transparent'
          )}
        >
          {tab.label}
        </button>
      ))}
      {COMING.map((c) => (
        <span
          key={c.label}
          aria-disabled
          className="text-muted-foreground flex items-center gap-1.5 px-3 py-2 text-sm opacity-70"
        >
          {c.label} <Badge variant="muted">{c.phase}</Badge>
        </span>
      ))}
    </div>
  );
}
