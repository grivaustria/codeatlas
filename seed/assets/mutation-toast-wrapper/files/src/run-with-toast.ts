export type Toast = { success: (message: string) => void; error: (message: string) => void };

export type RunResult<T> = { ok: true; data: T } | { ok: false; error: unknown };

type Messages = {
  success: string;
  /** Turns an error into a sentence; never show raw server messages. */
  error: (error: unknown) => string;
};

/** `const result = await runWithToast(() => save.mutateAsync(values), toast, messages)`. Never throws. */
export async function runWithToast<T>(action: () => Promise<T>, toast: Toast, messages: Messages): Promise<RunResult<T>> {
  try {
    const data = await action();
    toast.success(messages.success);
    return { ok: true, data };
  } catch (error) {
    toast.error(messages.error(error));
    return { ok: false, error };
  }
}
