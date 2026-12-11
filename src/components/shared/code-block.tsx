import { Highlight, type PrismTheme } from 'prism-react-renderer';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

/** Editor (Monaco) language id → bundled Prism grammar; unknown languages render as plain text. */
const PRISM_LANGUAGE: Record<string, string> = {
  typescript: 'tsx',
  javascript: 'jsx',
  json: 'json',
  css: 'css',
  scss: 'css',
  html: 'markup',
  xml: 'markup',
  markdown: 'markdown',
  sql: 'sql',
  python: 'python',
  yaml: 'yaml',
  csharp: 'clike',
  ts: 'tsx',
  tsx: 'tsx',
  js: 'jsx',
  jsx: 'jsx',
  cs: 'clike',
};

// No colours from a Prism theme: token types map to theme tokens, so light and dark both work.
const NO_THEME: PrismTheme = { plain: {}, styles: [] };

const TOKEN_CLASSES: [string[], string][] = [
  [['comment', 'prolog', 'doctype', 'cdata'], 'text-syntax-comment italic'],
  [['keyword', 'atrule', 'important', 'selector'], 'text-syntax-keyword font-medium'],
  [['string', 'char', 'attr-value', 'regex', 'template-string', 'url'], 'text-syntax-string'],
  [['number', 'boolean', 'constant', 'symbol'], 'text-syntax-number'],
  [['function', 'class-name', 'tag', 'property'], 'text-syntax-function'],
  [['punctuation', 'operator'], 'text-muted-foreground'],
];

const classFor = (types: string[]): string | undefined => {
  return TOKEN_CLASSES.find(([names]) => names.some((n) => types.includes(n)))?.[1];
};

const prismLanguage = (language: string | undefined): string => {
  return PRISM_LANGUAGE[(language ?? '').toLowerCase()] ?? 'plain';
};

type CodeBlockProps = {
  code: string;
  /** Editor language id such as `typescript`. */
  language?: string;
  /** Shown in the header, e.g. the file path. */
  title?: string;
  className?: string;
};

/**
 * Read-only code with syntax highlighting and a copy button. Stored code is untrusted (D-06): it is
 * rendered as React text tokens only, never as HTML.
 */
export const CodeBlock = ({ code, language, title, className }: CodeBlockProps) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <figure className={cn('bg-muted/40 overflow-hidden rounded-lg border', className)}>
      <figcaption className="flex items-center justify-between gap-2 border-b px-3 py-1.5">
        <span className="text-muted-foreground truncate font-mono text-xs">
          {title ?? language ?? 'code'}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void copy()}
          aria-label={title ? `Copy ${title}` : 'Copy code'}
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </Button>
      </figcaption>
      <Highlight code={code.replace(/\n$/, '')} language={prismLanguage(language)} theme={NO_THEME}>
        {({ tokens }) => (
          <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
            <code>
              {tokens.map((line, i) => (
                <div key={i} className="min-h-[1lh]">
                  {line.map((token, j) => (
                    <span key={j} className={classFor(token.types)}>
                      {token.content}
                    </span>
                  ))}
                </div>
              ))}
            </code>
          </pre>
        )}
      </Highlight>
    </figure>
  );
};
