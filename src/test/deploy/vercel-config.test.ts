import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Header = { key: string; value: string };
type VercelConfig = {
  git: { deploymentEnabled: Record<string, boolean> };
  rewrites: { source: string; destination: string }[];
  headers: { source: string; headers: Header[] }[];
};

const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as VercelConfig;
const ALL = '/(.*)';
const headersFor = (source: string) =>
  Object.fromEntries(
    (config.headers.find((h) => h.source === source)?.headers ?? []).map((h) => [h.key, h.value])
  );
// Vercel's sources are path-to-regexp patterns; the ones here are plain regular expressions inside.
const matches = (source: string, path: string) => new RegExp(`^${source}$`).test(path);

describe('vercel.json (SPA hosting, Phase 8)', () => {
  it('sends the security headers a meta CSP cannot set on every response', () => {
    const all = headersFor(ALL);
    expect(all['Content-Security-Policy']).toBe("frame-ancestors 'none'");
    expect(all['X-Frame-Options']).toBe('DENY');
    expect(all['X-Content-Type-Options']).toBe('nosniff');
    expect(all['Strict-Transport-Security']).toMatch(/^max-age=\d{8,}/);
    expect(all['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(all['Permissions-Policy']).toContain('camera=()');
    expect(all['Cache-Control']).toBeUndefined();
  });

  it('caches hashed build files for long, never the app routes under /assets', () => {
    const cached = config.headers.filter((h) => h.headers.some((x) => x.key === 'Cache-Control'));
    expect(cached).toHaveLength(1);
    const source = cached[0].source;
    expect(headersFor(source)['Cache-Control']).toContain('immutable');
    expect(matches(source, '/assets/index-a1B2c3D4.js')).toBe(true);
    expect(matches(source, '/assets/editor-a1B2c3D4.css')).toBe(true);
    expect(matches(source, '/assets/status-badge')).toBe(false);
    expect(matches(source, '/assets/status-badge/versions/1.0.0')).toBe(false);
    expect(matches(source, '/assets/new')).toBe(false);
  });

  it('serves the app for every route that is not a file (Vercel serves files first)', () => {
    expect(config.rewrites).toEqual([{ source: ALL, destination: '/index.html' }]);
  });

  it('deploys from release branches only, never from development or work branches', () => {
    // Vercel matches branch rules with minimatch, and a branch deploys when any matching rule is true.
    const glob = (pattern: string) =>
      new RegExp(
        `^${pattern
          .split('**')
          .map((part) => part.split('*').join('[^/]*'))
          .join('.*')}$`
      );
    const deploys = (branch: string) =>
      Object.entries(config.git.deploymentEnabled).some(
        ([rule, on]) => on && glob(rule).test(branch)
      );
    expect(deploys('release/v1.0.0')).toBe(true);
    expect(deploys('release/v1.2.3')).toBe(true);
    expect(deploys('development')).toBe(false);
    expect(deploys('main')).toBe(false);
    expect(deploys('feature/readme-details')).toBe(false);
    expect(Object.values(config.git.deploymentEnabled)).toContain(false);
  });
});
