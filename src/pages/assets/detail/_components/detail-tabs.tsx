import { cn } from '@/utils/cn';
import { DETAIL_TABS, type DetailTab } from './detail-tab-ids';

type DetailTabsProps = {
  active: DetailTab;
  onChange: (tab: DetailTab) => void;
  /** The Tests tab only appears when the version has test files. */
  hasTests: boolean;
};

export const DetailTabs = ({ active, onChange, hasTests }: DetailTabsProps) => {
  const tabs = DETAIL_TABS.filter((t) => t.id !== 'tests' || hasTests);
  return (
    // Phones: one row that scrolls sideways instead of several wrapped rows; the chosen tab scrolls into view.
    <div
      className="flex items-center gap-1 overflow-x-auto border-b md:flex-wrap md:overflow-visible"
      role="tablist"
      aria-label="Asset"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`tab-${tab.id}`}
          aria-selected={active === tab.id}
          aria-controls={`panel-${tab.id}`}
          onClick={(e) => {
            e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            onChange(tab.id);
          }}
          className={cn(
            'focus-visible:ring-ring/50 min-h-11 shrink-0 border-b-2 px-3 py-2 text-sm whitespace-nowrap outline-none focus-visible:ring-[3px] focus-visible:ring-inset md:-mb-px md:min-h-0',
            active === tab.id
              ? 'border-primary font-medium'
              : 'text-muted-foreground hover:text-foreground border-transparent'
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};
