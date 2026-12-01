import { describe, expect, it } from 'vitest';
import type { VersionProperty } from '@/api/versions';
import { componentName, configJson, configJsx } from '@/components/configuration/config-export';
import {
  defaultValues,
  parseJsonValue,
  valueProblem,
  valuesSchema,
} from '@/components/configuration/property-kinds';
import { viewportWidth } from '@/components/configuration/viewports';

const prop = (overrides: Partial<VersionProperty>): VersionProperty => ({
  name: 'x',
  label: 'X',
  kind: 'string',
  schema: null,
  defaultValue: null,
  isRequired: false,
  ...overrides,
});

describe('property kinds', () => {
  it('uses the default, or a neutral value of the kind', () => {
    expect(
      defaultValues([
        prop({ name: 'title', defaultValue: 'Hi' }),
        prop({ name: 'count', kind: 'number', schema: { min: 2 } }),
        prop({ name: 'open', kind: 'boolean' }),
        prop({ name: 'size', kind: 'select', schema: { options: ['sm', 'md'] } }),
        prop({ name: 'tags', kind: 'multiselect', schema: { options: ['a'] } }),
        prop({ name: 'accent', kind: 'color' }),
        prop({ name: 'style', kind: 'object' }),
        prop({ name: 'items', kind: 'array' }),
      ])
    ).toEqual({
      title: 'Hi',
      count: 2,
      open: false,
      size: 'sm',
      tags: [],
      accent: '#000000',
      style: {},
      items: [],
    });
  });

  it('checks values against the kind and schema like the server does', () => {
    expect(valueProblem('string', { maxLength: 3 }, 'abcd')).toMatch(/At most 3/);
    expect(valueProblem('number', { min: 1, max: 5 }, 0)).toMatch(/At least 1/);
    expect(valueProblem('number', { max: 5 }, 6)).toMatch(/At most 5/);
    expect(valueProblem('number', null, Number.NaN)).toMatch(/number/);
    expect(valueProblem('select', { options: ['a'] }, 'b')).toMatch(/option/);
    expect(valueProblem('multiselect', { options: ['a', 'b'] }, ['a', 'a'])).not.toBeNull();
    expect(valueProblem('multiselect', { options: ['a', 'b'] }, ['b'])).toBeNull();
    expect(valueProblem('color', null, 'red')).toMatch(/colour/);
    expect(valueProblem('color', null, '#3366ff')).toBeNull();
    expect(valueProblem('object', null, [1])).toMatch(/object/);
    expect(valueProblem('array', { itemKind: 'number' }, [1, 'two'])).toMatch(/number/);
    expect(valueProblem('array', { itemKind: 'boolean' }, [true])).toBeNull();
  });

  it('builds a values schema that also enforces required properties', () => {
    const schema = valuesSchema([prop({ name: 'title', isRequired: true })]);
    expect(schema.safeParse({ title: '' }).success).toBe(false);
    expect(schema.safeParse({ title: 'ok' }).success).toBe(true);
  });

  it('parses JSON text for object and array controls', () => {
    expect(parseJsonValue('object', null, '{"a":1}')).toEqual({ value: { a: 1 } });
    expect(parseJsonValue('object', null, '{oops')).toEqual({ problem: 'Enter valid JSON.' });
    expect(parseJsonValue('array', null, '{}')).toHaveProperty('problem');
  });
});

describe('configuration export and viewports', () => {
  const values = { title: 'Hello', count: 3, open: true, style: { padding: 4 } };

  it('writes JSON with the asset, version and props', () => {
    expect(JSON.parse(configJson({ asset: 'stat-card', version: '1.2.0' }, values))).toEqual({
      asset: 'stat-card',
      version: '1.2.0',
      props: values,
    });
  });

  it('writes a JSX line with values as JSON literals', () => {
    expect(componentName('stat card 2')).toBe('StatCard2');
    expect(componentName('2 fast')).toBe('Component');
    expect(configJsx('Stat card', values)).toBe(
      '<StatCard title="Hello" count={3} open style={{"padding":4}} />'
    );
    expect(configJsx('Card', { label: 'say "hi"' })).toBe('<Card label={"say \\"hi\\""} />');
    expect(configJsx('Card', {})).toBe('<Card />');
  });

  it('maps viewport presets to widths', () => {
    expect(viewportWidth('mobile')).toBe(375);
    expect(viewportWidth('full')).toBeNull();
  });
});
