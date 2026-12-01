import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export type TabItem = { id: string; label: string; panel: () => ReactNode };

type UrlTabsProps = {
  label: string;
  tabs: TabItem[];
  /** The tab from the URL; unknown or missing → the first tab. */
  value: string | undefined;
  /** Write the tab back to the URL (replace, not push). */
  onChange: (id: string) => void;
};

export function UrlTabs({ label, tabs, value, onChange }: UrlTabsProps) {
  const active = tabs.find((t) => t.id === value) ?? tabs[0];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent, index: number) => {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const target = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : delta ? (index + delta + tabs.length) % tabs.length : -1;
    if (target < 0) return;
    e.preventDefault();
    refs.current[target]?.focus();
    onChange(tabs[target].id);
  };

  return (
    <div>
      <div role="tablist" aria-label={label} className="flex gap-1 border-b">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === active.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={t.id === active.id ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${t.id === active.id ? 'border-primary font-medium' : 'border-transparent text-muted-foreground'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${active.id}`} aria-labelledby={`tab-${active.id}`} className="pt-4">
        {active.panel()}
      </div>
    </div>
  );
}
