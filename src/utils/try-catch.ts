import { ApiError } from '@/api/client';
import { showErrorToast, showSuccessToast } from '@/utils/toast';

/** Server validation messages per form field, empty when the call succeeded. */
export type FieldErrors = Record<string, string>;

/** Form field → patterns that claim a server message for that field when the server gives no field name. */
export type FieldHints = Record<string, RegExp[]>;

type TryCatchOptions<T> = {
  /** Success toast text; omit for a silent success. */
  success?: string;
  /** Error toast title (the friendly reason is added below it). */
  error: string;
  fieldHints?: FieldHints;
  onSuccess?: (result: T) => void;
};

const toFieldErrors = (error: unknown, hints: FieldHints = {}): FieldErrors => {
  if (!(error instanceof ApiError) || error.status !== 400) return {};
  const fields = Object.keys(hints);
  const result: FieldErrors = {};
  // The API joins validation problems as `field: message | field: message`.
  error.message.split(' | ').forEach((part) => {
    const match = /^([$\w.[\]]+):\s*(.+)$/.exec(part.trim());
    const named = match
      ? fields.find((f) => f.toLowerCase() === match[1].toLowerCase())
      : undefined;
    const message = match ? match[2] : part.trim();
    const field = named ?? fields.find((f) => hints[f].some((re) => re.test(part)));
    if (field && !result[field]) result[field] = message;
  });
  return result;
};

/**
 * Runs a mutation with the standard feedback: a success toast (and onSuccess), or an error toast plus the
 * server's field errors for the form. Never hand-write try/catch + toast pairs (recipes §1.5).
 */
export const tryCatch = async <T>(
  run: () => Promise<T>,
  { success, error, fieldHints, onSuccess }: TryCatchOptions<T>
): Promise<FieldErrors> => {
  try {
    const result = await run();
    if (success) showSuccessToast(success);
    onSuccess?.(result);
    return {};
  } catch (caught) {
    showErrorToast(error, caught);
    return toFieldErrors(caught, fieldHints);
  }
};
