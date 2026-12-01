import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildCsp, inlineScriptBodies, scriptHash } from '@/utils/csp';

describe('production CSP (D-29)', () => {
  it('allows the inline theme script by hash and nothing else inline', () => {
    const html = readFileSync('index.html', 'utf8');
    const bodies = inlineScriptBodies(html);
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toContain('codeatlas.theme');

    const policy = buildCsp({ inlineScripts: bodies, frameOrigins: ['https://*.codesandbox.io'] });
    expect(policy).toContain(`script-src 'self' ${scriptHash(bodies[0])}`);
    expect(policy).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(policy).toContain('frame-src https://*.codesandbox.io');
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("connect-src 'self';");
  });

  it('adds the API origin when the API is elsewhere', () => {
    const policy = buildCsp({
      inlineScripts: [],
      frameOrigins: ['https://preview.example.test'],
      apiOrigin: 'https://api.example.test',
    });
    expect(policy).toContain("connect-src 'self' https://api.example.test");
    expect(policy).toContain('frame-src https://preview.example.test');
  });
});
