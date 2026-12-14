import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { CodeBlock } from '@/components/shared/code-block';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/utils/cn';
import {
  BUTTON_SOURCE,
  DEMO_SIZES,
  DEMO_TONES,
  DEMO_VARIANTS,
  DEMO_VIEWPORTS,
  INITIAL_DEMO_PROPS,
  previewSource,
  type DemoProps,
  type DemoSize,
  type DemoTone,
  type DemoVariant,
  type DemoViewport,
} from './landing-data';

const FILES = ['preview.tsx', 'button.tsx'] as const;
type DemoFile = (typeof FILES)[number];

// Full class names so Tailwind keeps them; colours are theme tokens only.
const SOLID: Record<DemoTone, string> = {
  primary: 'bg-primary text-primary-foreground border-primary',
  info: 'bg-info text-background border-info',
  neutral: 'bg-foreground text-background border-foreground',
};
const OUTLINE: Record<DemoTone, string> = {
  primary: 'bg-background text-primary border-primary',
  info: 'bg-background text-info border-info',
  neutral: 'bg-background text-foreground border-foreground',
};
const GHOST: Record<DemoTone, string> = {
  primary: 'border-transparent text-primary underline',
  info: 'border-transparent text-info underline',
  neutral: 'border-transparent text-foreground underline',
};
const SIZE: Record<DemoSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
};

const sampleClass = ({ variant, tone, size, disabled }: DemoProps) => {
  const look = variant === 'primary' ? SOLID : variant === 'secondary' ? OUTLINE : GHOST;
  return cn(
    'rounded-md border-2 font-semibold',
    look[tone],
    SIZE[size],
    disabled && 'cursor-not-allowed opacity-50'
  );
};

const Choice = <T extends string>({
  legend,
  options,
  value,
  onChange,
  labelOf = (option) => option,
}: {
  legend: string;
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
  labelOf?: (option: T) => string;
}) => {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-1">
        {options.map((option) => (
          <Button
            key={option}
            type="button"
            variant={option === value ? 'default' : 'outline'}
            className="h-10 flex-1"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
          >
            {labelOf(option)}
          </Button>
        ))}
      </div>
    </fieldset>
  );
};

/**
 * A working miniature of the editor's Props panel on a sample Button: the controls rewrite `preview.tsx`
 * and re-render the preview at the chosen viewport. Sample code, not an asset from the library.
 */
export const EditorDemo = () => {
  const [props, setProps] = useState<DemoProps>(INITIAL_DEMO_PROPS);
  const [file, setFile] = useState<DemoFile>('preview.tsx');
  const [viewport, setViewport] = useState<DemoViewport>('desktop');
  const set = <K extends keyof DemoProps>(key: K, value: DemoProps[K]) =>
    setProps((prev) => ({ ...prev, [key]: value }));
  const frame = DEMO_VIEWPORTS.find((v) => v.id === viewport) ?? DEMO_VIEWPORTS[0];

  return (
    <div className="bg-card flex flex-wrap overflow-hidden rounded-xl border">
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-3 border-b p-4 md:border-r md:border-b-0">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="File" className="flex gap-1">
            {FILES.map((f) => (
              <Button
                key={f}
                type="button"
                variant={f === file ? 'secondary' : 'ghost'}
                className="h-10 font-mono text-xs"
                aria-pressed={f === file}
                onClick={() => setFile(f)}
              >
                {f}
              </Button>
            ))}
          </div>
          <Badge variant="muted" className="ml-auto">
            Sample code
          </Badge>
        </div>
        <CodeBlock
          code={file === 'button.tsx' ? BUTTON_SOURCE : previewSource(props)}
          language="tsx"
          title={file}
        />
      </div>

      <div className="flex min-w-0 flex-[1_1_420px] flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <span className="mr-auto text-sm font-medium">Preview</span>
          <div role="group" aria-label="Viewport" className="flex gap-1">
            {DEMO_VIEWPORTS.map((v) => (
              <Button
                key={v.id}
                type="button"
                size="sm"
                variant={v.id === viewport ? 'default' : 'outline'}
                className="h-10"
                aria-pressed={v.id === viewport}
                onClick={() => setViewport(v.id)}
              >
                {v.label}
              </Button>
            ))}
          </div>
        </div>
        <div className="bg-muted/40 flex flex-col items-center gap-2 p-5">
          <div
            className={cn(
              'bg-background grid h-44 max-w-full place-items-center rounded-lg border transition-[width]',
              frame.width
            )}
          >
            <button type="button" disabled={props.disabled} className={sampleClass(props)}>
              {props.label.trim() || 'Button'}
            </button>
          </div>
          <span className="text-muted-foreground font-mono text-xs">{frame.caption}</span>
        </div>
        <form
          aria-label="Props"
          className="grid gap-4 border-t p-4 sm:grid-cols-2"
          onSubmit={(e) => e.preventDefault()}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="demo-label">Label</Label>
            <Input
              id="demo-label"
              className="h-10"
              maxLength={28}
              value={props.label}
              onChange={(e) => set('label', e.target.value)}
            />
          </div>
          <Choice<DemoVariant>
            legend="Variant"
            options={DEMO_VARIANTS}
            value={props.variant}
            onChange={(v) => set('variant', v)}
          />
          <Choice<DemoSize>
            legend="Size"
            options={DEMO_SIZES}
            value={props.size}
            onChange={(v) => set('size', v)}
          />
          <Choice<DemoTone>
            legend="Tone"
            options={DEMO_TONES.map((t) => t.id)}
            value={props.tone}
            onChange={(v) => set('tone', v)}
            labelOf={(id) => DEMO_TONES.find((t) => t.id === id)?.label ?? id}
          />
          <label className="flex min-h-10 items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="accent-primary size-5"
              checked={props.disabled}
              onChange={(e) => set('disabled', e.target.checked)}
            />
            Disabled
          </label>
          <Button
            type="button"
            variant="ghost"
            className="text-muted-foreground h-10 justify-self-start"
            onClick={() => setProps(INITIAL_DEMO_PROPS)}
          >
            <RotateCcw aria-hidden /> Reset
          </Button>
        </form>
      </div>
    </div>
  );
};
