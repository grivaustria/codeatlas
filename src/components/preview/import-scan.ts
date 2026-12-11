// Finds the npm packages a set of source files imports (D-28). Pure text scanning: code is never run.

const CODE_FILE = /\.(?:[cm]?[jt]sx?)$/i;

const PATTERNS = [
  /\bimport\s+(?:type\s+)?(?:[\w*{}\s,]+?\s+from\s+)?['"]([^'"\n]+)['"]/g,
  /\bexport\s+(?:type\s+)?[\w*{}\s,]*?\s*from\s+['"]([^'"\n]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
  /\brequire\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
];

/** Removes block and line comments so commented-out imports are not counted. */
const stripComments = (code: string): string => {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
};

/** `@scope/pkg/sub` → `@scope/pkg`, `pkg/sub` → `pkg`; null for relative, absolute or URL specifiers. */
export const packageNameOf = (specifier: string): string | null => {
  if (specifier.startsWith('.') || specifier.startsWith('/') || specifier.includes(':'))
    return null;
  const parts = specifier.split('/');
  if (specifier.startsWith('@'))
    return parts.length >= 2 && parts[1] ? `${parts[0]}/${parts[1]}` : null;
  return parts[0] || null;
};

/** The distinct package names imported by the code files, sorted. */
export const importedPackages = (files: Record<string, string>): string[] => {
  const names = Object.entries(files)
    .filter(([path]) => CODE_FILE.test(path))
    .flatMap(([, content]) => {
      const code = stripComments(content);
      return PATTERNS.flatMap((pattern) =>
        [...code.matchAll(pattern)].map((m) => packageNameOf(m[1]))
      );
    })
    .filter((name): name is string => name !== null);
  return [...new Set(names)].sort();
};
