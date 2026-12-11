import type { VersionProperty } from '@/api/versions';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { JsonControl } from './json-control';

type PropertyControlProps = {
  property: VersionProperty;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
};

const FieldError = ({ id, error }: { id: string; error?: string }) => {
  return error ? (
    <p id={`${id}-error`} role="alert" className="text-destructive text-xs">
      {error}
    </p>
  ) : null;
};

const TextControl = ({ property, value, error, onChange }: PropertyControlProps) => {
  const id = `prop-${property.name}`;
  const common = {
    id,
    value: typeof value === 'string' ? value : '',
    maxLength: property.schema?.maxLength,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  };
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{property.label}</Label>
      {property.schema?.multiline ? (
        <Textarea rows={3} {...common} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input {...common} onChange={(e) => onChange(e.target.value)} />
      )}
      <FieldError id={id} error={error} />
    </div>
  );
};

const NumberControl = ({ property, value, error, onChange }: PropertyControlProps) => {
  const id = `prop-${property.name}`;
  const shown = typeof value === 'number' && !Number.isNaN(value) ? value : '';
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{property.label}</Label>
      <Input
        id={id}
        type="number"
        value={shown}
        min={property.schema?.min}
        max={property.schema?.max}
        step={property.schema?.step ?? 'any'}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
      />
      <FieldError id={id} error={error} />
    </div>
  );
};

const BooleanControl = ({ property, value, onChange }: PropertyControlProps) => {
  const id = `prop-${property.name}`;
  return (
    <div className="flex items-center gap-2">
      <input
        id={id}
        type="checkbox"
        className="accent-primary size-4"
        checked={value === true}
        onChange={(e) => onChange(e.target.checked)}
      />
      <Label htmlFor={id}>{property.label}</Label>
    </div>
  );
};

const SelectControl = ({ property, value, error, onChange }: PropertyControlProps) => {
  const id = `prop-${property.name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{property.label}</Label>
      <NativeSelect
        id={id}
        value={typeof value === 'string' ? value : ''}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      >
        {(property.schema?.options ?? []).map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </NativeSelect>
      <FieldError id={id} error={error} />
    </div>
  );
};

const MultiSelectControl = ({ property, value, error, onChange }: PropertyControlProps) => {
  const chosen = Array.isArray(value) ? value : [];
  const options = property.schema?.options ?? [];
  const toggle = (option: string, on: boolean) =>
    onChange(options.filter((o) => (o === option ? on : chosen.includes(o))));
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">{property.label}</legend>
      {options.map((option) => (
        <label key={option} className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="accent-primary size-4"
            checked={chosen.includes(option)}
            onChange={(e) => toggle(option, e.target.checked)}
          />
          {option}
        </label>
      ))}
      <FieldError id={`prop-${property.name}`} error={error} />
    </fieldset>
  );
};

const ColorControl = ({ property, value, error, onChange }: PropertyControlProps) => {
  const id = `prop-${property.name}`;
  const color = typeof value === 'string' ? value : '#000000';
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{property.label}</Label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          className="h-9 w-12 cursor-pointer rounded-md border"
          value={color}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="text-muted-foreground font-mono text-xs">{color}</span>
      </div>
      <FieldError id={id} error={error} />
    </div>
  );
};

/** One control for one property, chosen by its kind (D-32). */
export const PropertyControl = (props: PropertyControlProps) => {
  const { property, value, onChange } = props;
  if (property.kind === 'object' || property.kind === 'array')
    return (
      <JsonControl
        id={`prop-${property.name}`}
        label={property.label}
        kind={property.kind}
        schema={property.schema}
        value={value}
        onChange={onChange}
      />
    );
  if (property.kind === 'number') return <NumberControl {...props} />;
  if (property.kind === 'boolean') return <BooleanControl {...props} />;
  if (property.kind === 'select') return <SelectControl {...props} />;
  if (property.kind === 'multiselect') return <MultiSelectControl {...props} />;
  if (property.kind === 'color') return <ColorControl {...props} />;
  return <TextControl {...props} />;
};
