/** Shared list/search settings (React pack recipes §2.2). Never a per-page constant. */
export const MIN_SEARCH_LENGTH = 3;
/**
 * Debounce for search boxes: 300 ms sits in the usual 250–500 ms range for search-as-you-type. It skips
 * requests mid-word yet still feels immediate, and a spinner shows while it waits.
 */
export const SEARCH_DEBOUNCE_MS = 300;
export const DEFAULT_PAGE_SIZE = 10;
/** The rows-per-page choices of DataTable and Pager (recipes §2.6). */
export const PAGE_SIZE_OPTIONS = [5, 10, 30, 50, 100] as const;
