// Mirrors the server's LanguageMap: file extension → Monaco language id, `plaintext` when unknown.

export const PLAIN_TEXT = 'plaintext';

const BY_EXTENSION: Record<string, string> = {
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.mts': 'typescript',
  '.cts': 'typescript',
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.json': 'json',
  '.css': 'css',
  '.scss': 'scss',
  '.html': 'html',
  '.md': 'markdown',
  '.cs': 'csharp',
  '.sql': 'sql',
  '.py': 'python',
  '.sh': 'shell',
  '.ps1': 'powershell',
  '.yml': 'yaml',
  '.yaml': 'yaml',
  '.xml': 'xml',
  '.csproj': 'xml',
};

export const languageFromPath = (path: string): string => {
  const dot = path.lastIndexOf('.');
  const slash = path.lastIndexOf('/');
  if (dot <= slash + 1) return PLAIN_TEXT;
  return BY_EXTENSION[path.slice(dot).toLowerCase()] ?? PLAIN_TEXT;
};
