const LIST_MARKER = /^\s*(?:[-*+]\s+|\d+\.\s+)/;

/** Lines of a Markdown list without their markers; blank lines dropped. */
export function markdownToLines(markdown: string): string[] {
  return markdown
    .split('\n')
    .map((line) => line.replace(LIST_MARKER, '').trim())
    .filter((line) => line !== '');
}

/** `["Mix", "Bake"]` → "1. Mix\n2. Bake". */
export function stepsToMarkdown(steps: string[]): string {
  return steps.map((step, index) => `${index + 1}. ${step.trim()}`).join('\n');
}

export const markdownToSteps = markdownToLines;

/** Rows of columns as "- a | b | c" lines. */
export function rowsToMarkdown(rows: string[][]): string {
  return rows.map((columns) => `- ${columns.map((c) => c.trim()).join(' | ')}`).join('\n');
}

/**
 * "- 2 | cups | rolled oats" → `["2", "cups", "rolled oats"]`. A line without "|" becomes the last
 * column; extra "|" stay in the last column. Rows with nothing in them are dropped.
 */
export function markdownToRows(markdown: string, columns: number): string[][] {
  return markdownToLines(markdown)
    .map((line) => {
      if (!line.includes('|')) return [...Array<string>(columns - 1).fill(''), line];
      const parts = line.split('|').map((part) => part.trim());
      const head = parts.slice(0, columns - 1);
      while (head.length < columns - 1) head.push('');
      return [...head, parts.slice(columns - 1).join(' | ')];
    })
    .filter((row) => row.some((value) => value !== ''));
}
