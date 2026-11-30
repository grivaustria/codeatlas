import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CodeBlock } from '@/components/shared/code-block';
import { MarkdownView } from '@/components/shared/markdown-view';

describe('MarkdownView (D-15)', () => {
  it('renders Markdown with GitHub extensions', () => {
    render(<MarkdownView markdown={'# Title\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] done'} />);
    expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('drops raw HTML, scripts and event handlers', () => {
    const { container } = render(
      <MarkdownView
        markdown={
          'Hi <script>window.hacked = true</script>\n\n<img src="x" onerror="alert(1)">\n\n<iframe src="https://example.test"></iframe>'
        }
      />
    );
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.innerHTML).not.toContain('onerror');
  });

  it('removes javascript: links and hardens normal ones', () => {
    render(
      <MarkdownView markdown={'[bad](javascript:alert(1)) and [good](https://example.test/docs)'} />
    );
    const bad = screen.getByText('bad').closest('a');
    expect(bad?.getAttribute('href') ?? '').not.toMatch(/javascript:/i);
    const good = screen.getByRole('link', { name: 'good' });
    expect(good).toHaveAttribute('href', 'https://example.test/docs');
    expect(good).toHaveAttribute('rel', 'noopener noreferrer nofollow');
    expect(good).toHaveAttribute('target', '_blank');
  });

  it('shows fenced code as text in a code block', () => {
    render(<MarkdownView markdown={'```ts\nconst html = "<b>bold</b>";\n```'} />);
    expect(screen.getByText(/<b>bold<\/b>/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
  });
});

describe('CodeBlock', () => {
  it('renders code as text and copies it', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const code = 'export const tag = "<img onerror=x>";';
    const { container } = render(<CodeBlock code={code} language="typescript" title="src/a.ts" />);

    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img onerror=x>');
    await user.click(screen.getByRole('button', { name: 'Copy src/a.ts' }));
    expect(writeText).toHaveBeenCalledWith(code);
    expect(await screen.findByText('Copied')).toBeInTheDocument();
  });

  it('falls back to plain text for unknown languages', () => {
    const { container } = render(<CodeBlock code={'line 1\n\nline 3'} language="brainfreeze" />);
    expect(container.textContent).toContain('line 1');
    expect(container.querySelectorAll('code > div')).toHaveLength(3);
  });
});
