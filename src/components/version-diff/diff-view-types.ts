// The contract between the compare page and its diff view. The default view is Monaco's DiffEditor (lazy);
// tests pass a plain one through the `diffView` prop so only `@/api/client` is mocked (E3).

export type DiffViewProps = {
  path: string;
  /** Text of the From version; empty when the entry was added. Untrusted: shown as text only. */
  original: string;
  /** Text of the To version; empty when the entry was removed. */
  modified: string;
  /** true = one column with removed and added lines; false = side by side. */
  inline: boolean;
};
