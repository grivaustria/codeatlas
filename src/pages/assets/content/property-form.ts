import { z } from 'zod';
import type { PropertyKind, PropertySchema, VersionInput } from '@/api/versions';
import { valueProblem } from '@/components/configuration/property-kinds';

// Property rows in Edit content (D-31, D-32). Mirrors the server's PropertyRules; the server checks again.

export const MAX_PROPERTIES = 40;
const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/;
const RESERVED = new Set(['key', 'ref']);

type PropertyBody = NonNullable<VersionInput['properties']>[number];

export const propertyRowSchema = z.object({
  name: z.string(),
  label: z.string().max(64, 'At most 64 characters.'),
  kind: z.enum([
    'string',
    'number',
    'boolean',
    'select',
    'multiselect',
    'color',
    'object',
    'array',
  ]),
  isRequired: z.boolean(),
  /** select / multiselect: one option per line. */
  options: z.string(),
  min: z.string(),
  max: z.string(),
  step: z.string(),
  maxLength: z.string(),
  multiline: z.boolean(),
  itemKind: z.enum(['', 'string', 'number', 'boolean']),
  /** The default as text: plain text, a number, true/false, one option per line, or JSON for object/array. */
  defaultText: z.string(),
});

export type PropertyRow = z.infer<typeof propertyRowSchema>;

export const EMPTY_PROPERTY: PropertyRow = {
  name: '',
  label: '',
  kind: 'string',
  isRequired: false,
  options: '',
  min: '',
  max: '',
  step: '',
  maxLength: '',
  multiline: false,
  itemKind: '',
  defaultText: '',
};

const lines = (text: string) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

const numberOrUndefined = (text: string) => (text.trim() === '' ? undefined : Number(text));

/** The JSON schema a row describes; only the keys of its kind. */
export const rowSchema = (row: PropertyRow): PropertySchema | null => {
  if (row.kind === 'select' || row.kind === 'multiselect') return { options: lines(row.options) };
  if (row.kind === 'number') {
    const kept = Object.entries({
      min: numberOrUndefined(row.min),
      max: numberOrUndefined(row.max),
      step: numberOrUndefined(row.step),
    }).filter(([, v]) => v !== undefined);
    return kept.length > 0 ? Object.fromEntries(kept) : null;
  }
  if (row.kind === 'string') {
    const maxLength = numberOrUndefined(row.maxLength);
    if (maxLength === undefined && !row.multiline) return null;
    return {
      ...(maxLength === undefined ? {} : { maxLength }),
      ...(row.multiline ? { multiline: true } : {}),
    };
  }
  if (row.kind === 'array' && row.itemKind) return { itemKind: row.itemKind };
  return null;
};

/** The default a row's text means for its kind; undefined when blank, or a problem. */
export const rowDefault = (row: PropertyRow): { value: unknown } | { problem: string } => {
  const text = row.defaultText.trim();
  if (text === '') return { value: undefined };
  if (row.kind === 'string') return { value: row.defaultText };
  if (row.kind === 'number') return { value: Number(text) };
  if (row.kind === 'boolean')
    return text === 'true' || text === 'false'
      ? { value: text === 'true' }
      : { problem: 'Enter true or false.' };
  if (row.kind === 'multiselect') return { value: lines(row.defaultText) };
  if (row.kind === 'object' || row.kind === 'array') {
    try {
      return { value: JSON.parse(text) as unknown };
    } catch {
      return { problem: 'Enter valid JSON.' };
    }
  }
  return { value: text };
};

const schemaProblem = (
  row: PropertyRow,
  schema: PropertySchema | null
): [string, string] | null => {
  const numbers: [keyof PropertyRow, string][] = [
    ['min', row.min],
    ['max', row.max],
    ['step', row.step],
    ['maxLength', row.maxLength],
  ];
  const notNumber = numbers.find(([, v]) => v.trim() !== '' && Number.isNaN(Number(v)));
  if (notNumber) return [notNumber[0], 'Enter a number.'];
  if (row.kind === 'select' || row.kind === 'multiselect') {
    const options = schema?.options ?? [];
    if (options.length === 0 || options.length > 50) return ['options', 'Enter 1 to 50 options.'];
    if (new Set(options).size !== options.length) return ['options', 'Options must not repeat.'];
    if (options.some((o) => o.length > 100)) return ['options', 'At most 100 characters each.'];
  }
  if (schema?.min !== undefined && schema.max !== undefined && schema.min > schema.max)
    return ['max', 'Must not be below min.'];
  if (schema?.step !== undefined && schema.step <= 0) return ['step', 'Must be greater than 0.'];
  const ml = schema?.maxLength;
  if (ml !== undefined && (!Number.isInteger(ml) || ml < 1 || ml > 100000))
    return ['maxLength', 'A whole number from 1 to 100000.'];
  return null;
};

/** Adds an issue per invalid property row; `at` builds the issue path under the rows' field name. */
export const checkPropertyRows = (
  rows: readonly PropertyRow[],
  addIssue: (index: number, field: keyof PropertyRow, message: string) => void
) => {
  const names = new Set<string>();
  rows.forEach((row, i) => {
    const name = row.name.trim();
    if (!IDENTIFIER.test(name) || RESERVED.has(name))
      addIssue(i, 'name', 'Use a JavaScript identifier such as title (not key or ref).');
    if (names.has(name)) addIssue(i, 'name', 'This name is used twice.');
    names.add(name);
    const schema = rowSchema(row);
    const problem = schemaProblem(row, schema);
    if (problem) {
      addIssue(i, problem[0] as keyof PropertyRow, problem[1]);
      return;
    }
    const parsed = rowDefault(row);
    if ('problem' in parsed) {
      addIssue(i, 'defaultText', parsed.problem);
      return;
    }
    if (parsed.value === undefined) return;
    const valueIssue = valueProblem(row.kind, schema, parsed.value);
    if (valueIssue) addIssue(i, 'defaultText', valueIssue);
  });
};

const defaultText = (kind: PropertyKind, value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (kind === 'string' || kind === 'select' || kind === 'color') return String(value);
  if (kind === 'multiselect' && Array.isArray(value)) return value.join('\n');
  if (kind === 'object' || kind === 'array') return JSON.stringify(value, null, 2);
  return String(value);
};

export const toPropertyRow = (p: PropertyBody): PropertyRow => {
  const s = p.schema ?? {};
  return {
    name: p.name,
    label: p.label && p.label !== p.name ? p.label : '',
    kind: p.kind,
    isRequired: p.isRequired,
    options: (s.options ?? []).join('\n'),
    min: s.min === undefined ? '' : String(s.min),
    max: s.max === undefined ? '' : String(s.max),
    step: s.step === undefined ? '' : String(s.step),
    maxLength: s.maxLength === undefined ? '' : String(s.maxLength),
    multiline: s.multiline === true,
    itemKind: s.itemKind ?? '',
    defaultText: defaultText(p.kind, p.defaultValue),
  };
};

/** A valid row as the request body. */
export const toPropertyBody = (row: PropertyRow): PropertyBody => {
  const parsed = rowDefault(row);
  return {
    name: row.name.trim(),
    label: row.label.trim() || null,
    kind: row.kind,
    schema: rowSchema(row),
    defaultValue: 'value' in parsed && parsed.value !== undefined ? parsed.value : null,
    isRequired: row.isRequired,
  };
};
