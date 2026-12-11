import { createHash } from 'node:crypto';

// Builds the production Content-Security-Policy (D-29). Used by the Vite build only (node:crypto), never
// shipped to the browser. Dev mode has no CSP because Vite's HMR injects inline scripts.

export type CspInput = {
  /** Inline <script> bodies in index.html that must keep running (the theme script). */
  inlineScripts: string[];
  /** Origins previews may load in frames (the bundler, D-25). */
  frameOrigins: string[];
  /** The API origin when it differs from the app's (VITE_API_BASE_URL). */
  apiOrigin?: string;
};

export const scriptHash = (body: string): string => {
  return `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`;
};

export const buildCsp = ({ inlineScripts, frameOrigins, apiOrigin }: CspInput): string => {
  const directives: [string, string[]][] = [
    ['default-src', ["'self'"]],
    ['script-src', ["'self'", ...inlineScripts.map(scriptHash)]],
    // Monaco, Radix and Sandpack inject <style> elements at runtime.
    ['style-src', ["'self'", "'unsafe-inline'"]],
    ['img-src', ["'self'", 'data:', 'blob:']],
    ['font-src', ["'self'", 'data:']],
    ['connect-src', ["'self'", ...(apiOrigin ? [apiOrigin] : [])]],
    ['worker-src', ["'self'"]],
    ['frame-src', frameOrigins],
    ['object-src', ["'none'"]],
    ['base-uri', ["'self'"]],
    ['form-action', ["'self'"]],
  ];
  return directives.map(([name, values]) => `${name} ${values.join(' ')}`).join('; ');
};

/** The bodies of inline (no `src`) <script> elements in an HTML document. */
export const inlineScriptBodies = (html: string): string[] => {
  return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
};
