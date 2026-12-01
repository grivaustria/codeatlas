type Identified = { value: string } | { uid: string } | { id: string | number };

function idOf(item: Identified): string {
  if ('value' in item) return item.value;
  if ('uid' in item) return item.uid;
  return String(item.id);
}

/** True when both are the same option by id (or both empty). */
export function isSameOption(a: Identified | null | undefined, b: Identified | null | undefined): boolean {
  if (!a || !b) return !a && !b;
  return idOf(a) === idOf(b);
}

/** Multi-select: true when `items` contains `option` by id. */
export function includesOption(items: readonly Identified[], option: Identified): boolean {
  return items.some((item) => isSameOption(item, option));
}
