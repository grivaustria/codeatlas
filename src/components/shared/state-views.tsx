import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { describeError } from '@/utils/friendly-error';

/**
 * Every data view renders exactly one of: loading, error, empty, or the data. Loading is centred in its
 * container (lists use DataTable, which centres it inside the table or card container).
 */
export const LoadingState = ({ label = 'Loading…' }: { label?: string }) => {
  return (
    <div
      role="status"
      className="text-muted-foreground flex min-h-40 w-full flex-1 items-center justify-center gap-2 py-10 text-sm"
    >
      <Loader2 className="animate-spin" aria-hidden />
      {label}
    </div>
  );
};

export const EmptyState = ({ title, children }: { title: string; children?: ReactNode }) => {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <Inbox className="text-muted-foreground size-8" aria-hidden />
      <p className="font-medium">{title}</p>
      {children ? <div className="text-muted-foreground text-sm">{children}</div> : null}
    </div>
  );
};

export const ErrorState = ({ error, onRetry }: { error: unknown; onRetry?: () => void }) => {
  const problem = describeError(error);
  return (
    <div role="alert" className="border-destructive/40 flex flex-col gap-2 rounded-lg border p-4">
      <p className="text-destructive flex items-center gap-2 font-medium">
        <AlertTriangle className="size-4" aria-hidden />
        {problem.title}
      </p>
      <p className="text-muted-foreground text-sm">{problem.message}</p>
      {problem.details.length ? (
        <ul className="list-disc pl-5 text-sm">
          {problem.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      ) : null}
      {onRetry ? (
        <Button variant="outline" size="sm" className="self-start" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
};
