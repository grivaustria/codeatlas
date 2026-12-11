// Mirrors the server's AssetPath rules (relative, forward slashes, a small character set, at most 260
// characters). Shared by the content editor and the workspace editor; the server checks again.

export const MAX_PATH_LENGTH = 260;

/** Allowed characters in one file or folder name. */
export const NAME_PATTERN = /^[A-Za-z0-9._@-]+$/;

export const normalizePath = (raw: string): string => {
  return raw.trim().replace(/\\/g, '/');
};

/** Null when valid, else the reason (same rules as the server). */
export const pathProblem = (raw: string): string | null => {
  const path = normalizePath(raw);
  if (path.length === 0) return 'Enter a file path.';
  if (path.length > MAX_PATH_LENGTH) return `At most ${MAX_PATH_LENGTH} characters.`;
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path))
    return 'Use a relative path (no leading slash or drive letter).';
  if (!/^[A-Za-z0-9._@\-/]+$/.test(path))
    return "Use only letters, digits, '.', '_', '-', '@' and '/'.";
  const segments = path.split('/');
  if (segments.some((s) => s.length === 0))
    return "Remove the empty folder name ('//' or a trailing '/').";
  if (segments.some((s) => s === '.' || s === '..')) return "'.' and '..' are not allowed.";
  return null;
};
