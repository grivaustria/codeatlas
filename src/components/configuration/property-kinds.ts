import { z } from 'zod';
import type { PropertyKind, PropertySchema, VersionProperty } from '@/api/versions';

// Property kinds and their value rules (D-32). Mirrors the server's PropertyRules.CheckValue; the server
// checks schemas and defaults again on save. Values are JSON data only, never evaluated.

export type PropValues = Record<string, unknown>;

export const PROPERTY_KINDS: { id: PropertyKind; label: string }[] = [
  { id: 'string', label: 'Text' },
  { id: 'number', label: 'Number' },
  { id: 'boolean', label: 'Yes / no' },
  { id: 'select', label: 'Select' },
  { id: 'multiselect', label: 'Multi-select' },
  { id: 'color', label: 'Colour' },
  { id: 'object', label: 'Object (JSON)' },
  { id: 'array', label: 'Array (JSON)' },
];

export const COLOR = /^#[0-9a-fA-F]{6}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const arrayProblem = (schema: PropertySchema | null, value: unknown): string | null => {
  if (!Array.isArray(value)) return 'Enter a JSON array, such as [1, 2].';
  const itemKind = schema?.itemKind;
  if (!itemKind) return null;
  return value.every((item) => typeof item === itemKind)
    ? null
    : `Every item must be a ${itemKind}.`;
};

const numberProblem = (schema: PropertySchema | null, value: unknown): string | null => {
  if (typeof value !== 'number' || Number.isNaN(value)) return 'Enter a number.';
  if (schema?.min !== undefined && value < schema.min) return `At least ${schema.min}.`;
  if (schema?.max !== undefined && value > schema.max) return `At most ${schema.max}.`;
  return null;
};

const VALUE_RULES: Record<
  PropertyKind,
  (schema: PropertySchema | null, v: unknown) => string | null
> = {
  string: (schema, v) => {
    if (typeof v !== 'string') return 'Enter text.';
    return schema?.maxLength !== undefined && v.length > schema.maxLength
      ? `At most ${schema.maxLength} characters.`
      : null;
  },
  number: numberProblem,
  boolean: (_schema, v) => (typeof v === 'boolean' ? null : 'Choose yes or no.'),
  select: (schema, v) =>
    typeof v === 'string' && (schema?.options ?? []).includes(v) ? null : 'Choose an option.',
  multiselect: (schema, v) =>
    Array.isArray(v) &&
    v.every((item) => typeof item === 'string' && (schema?.options ?? []).includes(item)) &&
    new Set(v).size === v.length
      ? null
      : 'Choose from the options.',
  color: (_schema, v) =>
    typeof v === 'string' && COLOR.test(v) ? null : 'Enter a colour such as #3366ff.',
  object: (_schema, v) => (isRecord(v) ? null : 'Enter a JSON object, such as {"a": 1}.'),
  array: arrayProblem,
};

/** Why `value` does not fit the property's kind and schema; null when it fits. */
export const valueProblem = (
  kind: PropertyKind,
  schema: PropertySchema | null,
  value: unknown
): string | null => {
  return VALUE_RULES[kind](schema, value);
};

const FALLBACKS: Record<PropertyKind, (schema: PropertySchema | null) => unknown> = {
  string: () => '',
  number: (schema) => schema?.min ?? 0,
  boolean: () => false,
  select: (schema) => schema?.options?.[0] ?? '',
  multiselect: () => [],
  color: () => '#000000',
  object: () => ({}),
  array: () => [],
};

/** The starting values: each property's default, or a neutral value of its kind. */
export const defaultValues = (properties: readonly VersionProperty[]): PropValues => {
  return Object.fromEntries(
    properties.map((p) => [
      p.name,
      p.defaultValue === null || p.defaultValue === undefined
        ? FALLBACKS[p.kind](p.schema)
        : p.defaultValue,
    ])
  );
};

/** A Zod schema for a whole set of values, built from the properties (used by the configuration panel). */
export const valuesSchema = (properties: readonly VersionProperty[]) => {
  return z.record(z.string(), z.unknown()).superRefine((values, ctx) => {
    properties.forEach((p) => {
      const value = values[p.name];
      const problem =
        p.isRequired && (value === '' || (Array.isArray(value) && value.length === 0))
          ? 'Required.'
          : valueProblem(p.kind, p.schema, value);
      if (problem) ctx.addIssue({ code: 'custom', path: [p.name], message: problem });
    });
  });
};

/** Parses JSON text for an object or array control; returns the value or a message. */
export const parseJsonValue = (
  kind: 'object' | 'array',
  schema: PropertySchema | null,
  text: string
): { value: unknown } | { problem: string } => {
  try {
    const value: unknown = JSON.parse(text);
    const problem = valueProblem(kind, schema, value);
    return problem ? { problem } : { value };
  } catch {
    return { problem: 'Enter valid JSON.' };
  }
};
