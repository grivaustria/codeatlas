import { Search } from 'lucide-react';
import type { ChangeEventHandler } from 'react';

type SearchBarProps = {
  label: string;
  placeholder?: string;
  value?: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
};

export function SearchBar({ label, placeholder, value, onChange }: SearchBarProps) {
  return (
    <div className="relative w-full min-w-0 flex-1">
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="w-full rounded-full border bg-background py-2.5 pr-4 pl-11 text-sm outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-[3px] focus:ring-ring/30"
      />
    </div>
  );
}
