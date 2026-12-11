import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, FileJson, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { VersionProperty } from '@/api/versions';
import { Button } from '@/components/ui/button';
import { downloadText } from '@/utils/download-text';
import { configJson, configJsx, type ConfigSource } from './config-export';
import { PropertyControl } from './property-control';
import { defaultValues, valuesSchema, type PropValues } from './property-kinds';

type ConfigPanelProps = {
  properties: VersionProperty[];
  /** Called with every valid set of values (and once with the defaults). */
  onChange: (values: PropValues) => void;
  /** When given, the panel offers Download JSON and Copy JSX (D-37). */
  source?: ConfigSource & { name: string };
};

/**
 * Controls built from a version's property schema (FR-RUN-01, D-32). Only valid values reach `onChange`, so
 * the preview always receives data that fits the schema (D-33).
 */
export const ConfigPanel = ({ properties, onChange, source }: ConfigPanelProps) => {
  const defaults = useMemo(() => defaultValues(properties), [properties]);
  const schema = useMemo(() => valuesSchema(properties), [properties]);
  const { control, reset, formState } = useForm<PropValues>({
    defaultValues: defaults,
    resolver: zodResolver(schema),
    mode: 'onChange',
  });
  const values = useWatch({ control });
  const [copied, setCopied] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const latest = useRef(onChange);
  const valid = schema.safeParse(values).success;

  useEffect(() => {
    latest.current = onChange;
  });

  useEffect(() => {
    if (schema.safeParse(values).success) latest.current({ ...values });
  }, [values, schema]);

  const copyJsx = async () => {
    if (!source) return;
    try {
      await navigator.clipboard.writeText(configJsx(source.name, values));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section aria-label="Configuration" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Configuration</h2>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            reset(defaults);
            setResetKey((k) => k + 1);
          }}
        >
          <RotateCcw aria-hidden /> Reset
        </Button>
      </div>
      <form key={resetKey} className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
        {properties.map((p) => (
          <Controller
            key={p.name}
            name={p.name}
            control={control}
            render={({ field }) => (
              <PropertyControl
                property={p}
                value={field.value}
                error={formState.errors[p.name]?.message}
                onChange={field.onChange}
              />
            )}
          />
        ))}
      </form>
      {source ? (
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <Button
            size="sm"
            variant="outline"
            disabled={!valid}
            onClick={() =>
              downloadText(
                `${source.asset}-${source.version}.config.json`,
                configJson(source, values),
                'application/json'
              )
            }
          >
            <FileJson aria-hidden /> Download JSON
          </Button>
          <Button size="sm" variant="outline" disabled={!valid} onClick={copyJsx}>
            <Copy aria-hidden /> {copied ? 'Copied' : 'Copy JSX'}
          </Button>
        </div>
      ) : null}
    </section>
  );
};
