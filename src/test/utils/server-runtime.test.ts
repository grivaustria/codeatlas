import { describe, expect, it } from 'vitest';
import { serverRuntime } from '@/utils/server-runtime';

describe('serverRuntime', () => {
  it.each([
    [['Program.cs', 'Lib/Util.cs'], 'dotnet'],
    [['main.py', 'README.md'], 'python'],
    [['schema.sql'], 'sql'],
    [['index.tsx', 'query.sql'], null],
    [['a.py', 'b.cs'], null],
    [['notes.md', 'data.json'], null],
    [[], null],
  ])('%j runs on %s', (paths, expected) => {
    expect(serverRuntime(paths)).toBe(expected);
  });
});
