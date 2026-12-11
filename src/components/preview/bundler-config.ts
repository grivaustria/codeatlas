// Which bundler runs previews (D-25). Previews must run on another origin than the app (D-30): a
// bundler URL on the app's own origin would let preview code read the app, so it is refused.

/** Sandpack's hosted bundlers (runtime and static) live under this domain. */
export const HOSTED_FRAME_ORIGINS = ['https://*.codesandbox.io'];

export type BundlerConfig =
  { status: 'ok'; url: string | undefined } | { status: 'refused'; reason: string };

/**
 * `raw` empty → Sandpack's hosted default. Otherwise it must be an https URL (http only for localhost)
 * on an origin other than `appOrigin`.
 */
export const resolveBundler = (raw: string | undefined, appOrigin: string): BundlerConfig => {
  const value = raw?.trim();
  if (!value) return { status: 'ok', url: undefined };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { status: 'refused', reason: 'The preview bundler URL is not a valid URL.' };
  }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
    return { status: 'refused', reason: 'The preview bundler must use https.' };
  if (url.origin === appOrigin)
    return {
      status: 'refused',
      reason:
        'The preview bundler runs on the same origin as CodeAtlas, so previews could read the app.',
    };
  return { status: 'ok', url: url.href };
};

/** Frame origins the CSP allows: the configured bundler (and its subdomains), or the hosted ones. */
export const frameOrigins = (raw: string | undefined): string[] => {
  const value = raw?.trim();
  if (!value) return HOSTED_FRAME_ORIGINS;
  const url = new URL(value);
  return [url.origin, `${url.protocol}//*.${url.host}`];
};
