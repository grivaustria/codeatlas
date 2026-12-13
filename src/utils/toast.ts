import { toast } from 'sonner';
import { describeError } from '@/utils/friendly-error';

// Success and error feedback for user actions (saves, deletes, exports). Toasts close by themselves after 4 s
// (errors after 6 s) and pause while hovered; they never replace an inline error that the user must fix.

export const showSuccessToast = (message: string, description?: string) => {
  toast.success(message, { description });
};

/** `error` may be an API error, an Error or text; the friendly title and message come from describeError. */
export const showErrorToast = (message: string, error?: unknown) => {
  const friendly = error === undefined ? null : describeError(error);
  toast.error(message, {
    description: friendly ? [friendly.title, ...friendly.details].join(' · ') : undefined,
    duration: 6000,
  });
};

export const showInfoToast = (message: string, description?: string) => {
  toast(message, { description });
};
