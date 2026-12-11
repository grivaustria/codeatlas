import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import { cn } from '@/utils/cn';
import { CodeBlock } from './code-block';

// Fenced code goes through CodeBlock (text tokens only); inline code stays inline. Links always open
// in a new tab without referrer or opener, and never pass ranking (D-15).
const COMPONENTS: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="underline">
      {children}
    </a>
  ),
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children }) => {
    const text = String(children ?? '');
    const language = /language-([\w-]+)/.exec(className ?? '')?.[1];
    if (language || text.includes('\n')) {
      return <CodeBlock code={text} language={language} className="my-3" />;
    }
    return <code className="bg-muted rounded px-1 py-0.5 font-mono text-[0.85em]">{children}</code>;
  },
};

/**
 * Renders untrusted Markdown safely: raw HTML is dropped (`skipHtml`), the HTML tree is sanitized
 * (rehype-sanitize, GitHub's schema) and `javascript:` style URLs are removed. Never uses
 * dangerouslySetInnerHTML.
 */
export const MarkdownView = ({ markdown, className }: { markdown: string; className?: string }) => {
  return (
    <div
      className={cn(
        'text-sm leading-relaxed break-words',
        '[&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-xl [&_h1]:font-semibold',
        '[&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold',
        '[&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:font-semibold',
        '[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5',
        '[&_blockquote]:text-muted-foreground [&_blockquote]:border-l-2 [&_blockquote]:pl-3',
        '[&_table]:my-3 [&_table]:w-full [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_th]:text-left',
        '[&_hr]:my-4 [&_img]:max-w-full',
        className
      )}
    >
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={COMPONENTS}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
};
