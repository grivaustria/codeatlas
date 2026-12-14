import { describe, expect, it } from 'vitest';
import { consoleText } from '@/components/preview/console-format';

describe('consoleText', () => {
  it('joins plain arguments with spaces, as before', () => {
    expect(consoleText(['Saved', 3, { ok: true }])).toBe('Saved 3 {"ok":true}');
    expect(consoleText(undefined)).toBe('');
  });

  it('fills %s, %d and %i placeholders from the arguments that follow', () => {
    expect(consoleText(['%s has %d items', 'Cart', 3])).toBe('Cart has 3 items');
    expect(consoleText(['%i%% done', 42.9])).toBe('42% done');
  });

  it('fills %f, %o, %O and %j, and drops %c styling', () => {
    expect(consoleText(['%f', '1.5'])).toBe('1.5');
    expect(consoleText(['%o / %O / %j', { a: 1 }, [2], 'x'])).toBe('{"a":1} / [2] / "x"');
    expect(consoleText(['%cBold', 'font-weight: bold'])).toBe('Bold');
  });

  it("formats React's error warning without leaving placeholders", () => {
    const text = consoleText([
      '%s\n\n%s\n',
      'An error occurred in the <SortDropdown> component.',
      'Consider adding an error boundary to your tree.',
    ]);
    expect(text).not.toContain('%s');
    expect(text).toContain('An error occurred in the <SortDropdown> component.');
  });

  it('keeps placeholders that have no argument and appends extra arguments', () => {
    expect(consoleText(['%s and %s', 'one'])).toBe('one and %s');
    expect(consoleText(['%s', 'one', 'two'])).toBe('one two');
  });

  it('does not treat a non-string first argument as a format', () => {
    expect(consoleText([7, '%s'])).toBe('7 %s');
  });
});
