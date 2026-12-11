import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import type { Tag } from '@/api/tags';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';

type TagPickerProps = {
  id: string;
  label: string;
  /** Active tags to choose from. */
  options: Tag[];
  /** Selected tag uids. */
  value: string[];
  onChange: (uids: string[]) => void;
  /** Creates a tag from the filter text; the picker then selects it. Omit to hide "Create". */
  onCreate?: (name: string) => Promise<Tag>;
  max?: number;
};

/** Multi-select of tags as toggle buttons, with a filter box and optional inline create. */
export const TagPicker = ({
  id,
  label,
  options,
  value,
  onChange,
  onCreate,
  max = 20,
}: TagPickerProps) => {
  const [filter, setFilter] = useState('');
  const [creating, setCreating] = useState(false);
  const term = filter.trim().toLowerCase();
  const shown = options.filter((t) => t.name.toLowerCase().includes(term));
  const exact = options.some((t) => t.name.toLowerCase() === term);
  const full = value.length >= max;

  const toggle = (uid: string) =>
    onChange(value.includes(uid) ? value.filter((v) => v !== uid) : [...value, uid]);

  const create = async () => {
    if (!onCreate || term.length === 0) return;
    setCreating(true);
    try {
      const tag = await onCreate(filter.trim());
      onChange([...value, tag.uid]);
      setFilter('');
    } catch {
      // The caller shows the failure (its mutation's error state); keep the typed name.
    } finally {
      setCreating(false);
    }
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex gap-2">
        <Input
          id={id}
          aria-label={`Filter ${label.toLowerCase()}`}
          placeholder="Filter or type a new tag…"
          value={filter}
          maxLength={50}
          onChange={(e) => setFilter(e.target.value)}
        />
        {onCreate && term.length > 0 && !exact ? (
          <Button
            type="button"
            variant="outline"
            disabled={creating || full}
            onClick={() => void create()}
          >
            <Plus aria-hidden /> Create “{filter.trim()}”
          </Button>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {shown.length === 0 ? (
          <p className="text-muted-foreground text-sm">No tags match.</p>
        ) : (
          shown.map((tag) => {
            const selected = value.includes(tag.uid);
            return (
              <button
                key={tag.uid}
                type="button"
                aria-pressed={selected}
                disabled={!selected && full}
                onClick={() => toggle(tag.uid)}
                className={cn(
                  'focus-visible:ring-ring/50 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs outline-none focus-visible:ring-[3px] disabled:opacity-50',
                  selected
                    ? 'bg-primary text-primary-foreground border-transparent'
                    : 'bg-background'
                )}
              >
                {selected ? <Check className="size-3" aria-hidden /> : null}
                {tag.name}
              </button>
            );
          })
        )}
      </div>
      <p className="text-muted-foreground text-xs">
        {value.length} of at most {max} selected.
      </p>
    </fieldset>
  );
};
