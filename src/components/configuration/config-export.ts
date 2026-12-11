import type { PropValues } from './property-kinds';

// Configuration export (D-37): a JSON document and a JSX usage line. Values are written as JSON literals,
// so nothing from the configuration is ever turned into executable code by the app.

export type ConfigSource = { asset: string; version: string };

export const configJson = (source: ConfigSource, values: PropValues): string => {
  return `${JSON.stringify({ asset: source.asset, version: source.version, props: values }, null, 2)}\n`;
};

/** "date range picker" → "DateRangePicker"; falls back to "Component". */
export const componentName = (name: string): string => {
  const pascal = name
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join('');
  return /^[A-Za-z]/.test(pascal) ? pascal : 'Component';
};

const PLAIN_TEXT = /^[^"\\{}<>\n\r]*$/;

const attribute = (name: string, value: unknown): string => {
  if (typeof value === 'string' && PLAIN_TEXT.test(value)) return `${name}="${value}"`;
  if (value === true) return name;
  return `${name}={${JSON.stringify(value)}}`;
};

export const configJsx = (name: string, values: PropValues): string => {
  const attributes = Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => attribute(key, value));
  const tag = componentName(name);
  if (attributes.length === 0) return `<${tag} />`;
  const oneLine = `<${tag} ${attributes.join(' ')} />`;
  return oneLine.length <= 80 ? oneLine : `<${tag}\n  ${attributes.join('\n  ')}\n/>`;
};
