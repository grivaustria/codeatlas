// Turns the arguments of a `console.*` call into one line of text, the way a browser console shows them:
// a string first argument is a format, so `%s %d %i %f %o %O %j` take the next arguments, `%c` styling is
// dropped, `%%` is a literal percent sign, and arguments left over are appended.

const PLACEHOLDER = /%([sdifoOjc%])/g;

const plain = (item: unknown): string => {
  if (typeof item === 'string') return item;
  if (item === undefined) return 'undefined';
  if (typeof item === 'bigint' || typeof item === 'symbol' || typeof item === 'function')
    return String(item);
  return JSON.stringify(item) ?? String(item);
};

const asNumber = (item: unknown, integer: boolean): string => {
  const value = Number(item);
  if (Number.isNaN(value)) return 'NaN';
  return String(integer ? Math.trunc(value) : value);
};

const fill = (format: string, args: unknown[]): { text: string; used: number } => {
  let used = 0;
  const text = format.replace(PLACEHOLDER, (match, kind: string) => {
    if (kind === '%') return '%';
    if (used >= args.length) return match;
    const item = args[used];
    used += 1;
    if (kind === 'c') return '';
    if (kind === 'd' || kind === 'i') return asNumber(item, true);
    if (kind === 'f') return asNumber(item, false);
    if (kind === 's') return typeof item === 'string' ? item : plain(item);
    return JSON.stringify(item) ?? plain(item);
  });
  return { text, used };
};

/** One console line's text from the arguments the preview passed to `console.*`. */
export const consoleText = (data: unknown[] | undefined): string => {
  const [first, ...rest] = data ?? [];
  if (first === undefined && rest.length === 0) return '';
  if (typeof first !== 'string') return [first, ...rest].map(plain).join(' ');
  const { text, used } = fill(first, rest);
  return [text, ...rest.slice(used).map(plain)].join(' ');
};
