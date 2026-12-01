import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { frameOrigins } from './src/components/preview/bundler-config';
import { buildCsp, inlineScriptBodies } from './src/utils/csp';

/** Production-only CSP <meta> (D-29); dev has none because Vite's HMR injects inline scripts. */
function contentSecurityPolicy(env: Record<string, string>): Plugin {
  const apiBase = env.VITE_API_BASE_URL?.trim();
  return {
    name: 'codeatlas-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html) => {
        const policy = buildCsp({
          inlineScripts: inlineScriptBodies(html),
          frameOrigins: frameOrigins(env.VITE_SANDPACK_BUNDLER_URL),
          apiOrigin: apiBase ? new URL(apiBase).origin : undefined,
        });
        return html.replace(
          '<meta charset="UTF-8" />',
          `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`
        );
      },
    },
  };
}

// https://vite.dev/config/ — `test` is Vitest's config (same file, same aliases).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), tailwindcss(), contentSecurityPolicy(env)],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      // With VITE_API_BASE_URL empty, /api calls go to the local backend through this proxy.
      proxy: { '/api': 'http://localhost:5000' },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
      include: ['src/test/**/*.test.{ts,tsx}'],
      css: false,
    },
  };
});
