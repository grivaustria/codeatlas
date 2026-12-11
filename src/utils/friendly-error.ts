import { ApiError } from '@/api/client';

/** An error explained for a user: what happened and what to do next. */
export type FriendlyError = {
  title: string;
  message: string;
  /** Individual problems with the form, when the server listed them. */
  details: string[];
  kind:
    | 'offline'
    | 'updated'
    | 'session'
    | 'missing'
    | 'unavailable'
    | 'invalid'
    | 'busy'
    | 'server'
    | 'unknown';
};

const CHUNK_FAILED =
  /dynamically imported module|Importing a module script failed|Loading chunk|Failed to fetch dynamically/i;

/** The API joins validation problems as `field: message | field: message`. */
export const splitValidation = (message: string): string[] => {
  return message
    .split(' | ')
    .map((part) => part.replace(/^[$\w.[\]]+:\s*/, '').trim())
    .filter(Boolean);
};

const byStatus: Record<number, Omit<FriendlyError, 'details'>> = {
  0: {
    kind: 'offline',
    title: "We can't reach the server",
    message: 'Check your connection, then try again.',
  },
  401: { kind: 'session', title: 'Your session has ended', message: 'Sign in again to continue.' },
  403: {
    kind: 'session',
    title: "You don't have access to this",
    message: 'Sign in with an account that can make this change.',
  },
  413: {
    kind: 'invalid',
    title: 'The file is too large',
    message: 'Make the file smaller and upload it again.',
  },
  415: {
    kind: 'invalid',
    title: "This type of file isn't allowed",
    message: 'Upload one of the accepted file types.',
  },
  429: { kind: 'busy', title: 'Too many attempts', message: 'Wait a minute, then try again.' },
};

const describeApiError = (error: ApiError): FriendlyError => {
  const known = byStatus[error.status];
  if (known) return { ...known, details: [] };
  // A 404 without the API's NOT_FOUND type means the address itself is unknown (an older API version).
  if (error.status === 404 && error.type !== 'NOT_FOUND')
    return {
      kind: 'unavailable',
      title: "The server doesn't support this yet",
      message:
        'The server is probably running an older version. Restart or redeploy the API, then try again.',
      details: [],
    };
  if (error.status === 404)
    return {
      kind: 'missing',
      title: "We can't find that item",
      message: 'It may have been deleted, or the link is out of date.',
      details: [],
    };
  if (error.status === 400)
    return {
      kind: 'invalid',
      title: 'Some details need fixing',
      message: 'The changes were not saved. Correct the following and try again:',
      details: splitValidation(error.message),
    };
  if (error.status === 409)
    return {
      kind: 'invalid',
      title: "This can't be done right now",
      message: error.message,
      details: [],
    };
  if (error.status >= 500)
    return {
      kind: 'server',
      title: 'The server had a problem',
      message: 'Nothing is wrong on your side. Wait a moment and try again.',
      details: [],
    };
  return {
    kind: 'unknown',
    title: 'Something went wrong',
    message: error.message || 'Try again in a moment.',
    details: [],
  };
};

export const describeError = (error: unknown): FriendlyError => {
  const text = error instanceof Error ? error.message : String(error ?? '');
  if (CHUNK_FAILED.test(text))
    return {
      kind: 'updated',
      title: 'The app was just updated',
      message: 'A newer version was published while this page was open. Reload the page to get it.',
      details: [],
    };
  if (error instanceof ApiError) return describeApiError(error);
  if (error instanceof TypeError && /fetch|network/i.test(text))
    return { ...byStatus[0], details: [] };
  return {
    kind: 'unknown',
    title: 'Something went wrong',
    message: 'This page ran into an unexpected problem. Try again, or go back to the start page.',
    details: [],
  };
};
