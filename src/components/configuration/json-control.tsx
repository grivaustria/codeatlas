import { useState } from 'react';
import type { PropertySchema } from '@/api/versions';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { parseJsonValue } from './property-kinds';

type JsonControlProps = {
  id: string;
  label: string;
  kind: 'object' | 'array';
  schema: PropertySchema | null;
  value: unknown;
  onChange: (value: unknown) => void;
};

/**
 * Validated JSON text for object and array properties (D-32). Invalid text shows a message and keeps the
 * last valid value, so the preview never receives a broken configuration.
 */
export const JsonControl = ({ id, label, kind, schema, value, onChange }: JsonControlProps) => {
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [problem, setProblem] = useState<string | null>(null);

  const change = (next: string) => {
    setText(next);
    const parsed = parseJsonValue(kind, schema, next);
    if ('problem' in parsed) {
      setProblem(parsed.problem);
      return;
    }
    setProblem(null);
    onChange(parsed.value);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        rows={4}
        spellCheck={false}
        className="font-mono text-xs"
        value={text}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? `${id}-error` : undefined}
        onChange={(e) => change(e.target.value)}
      />
      {problem ? (
        <p id={`${id}-error`} role="alert" className="text-destructive text-xs">
          {problem} The preview keeps the last valid value.
        </p>
      ) : null}
    </div>
  );
};
