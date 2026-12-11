import { useCurrentUser } from '@/api/auth';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/** A signed-in-only page (guarded in the router). */
export const AccountPage = () => {
  const me = useCurrentUser();

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Account</CardTitle>
      </CardHeader>
      <CardContent>
        {me.isPending ? <LoadingState /> : null}
        {me.isError ? <ErrorState error={me.error} onRetry={() => me.refetch()} /> : null}
        {me.isSuccess ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">User name</dt>
            <dd>{me.data.userName}</dd>
            <dt className="text-muted-foreground">Email</dt>
            <dd>{me.data.email || '—'}</dd>
            <dt className="text-muted-foreground">Last sign-in</dt>
            <dd>{me.data.lastLoginAt ? new Date(me.data.lastLoginAt).toLocaleString() : '—'}</dd>
          </dl>
        ) : null}
      </CardContent>
    </Card>
  );
};
