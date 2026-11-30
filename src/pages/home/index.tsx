import { useHealth } from '@/api/health';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function HomePage() {
  const health = useHealth();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">CodeAtlas</h1>
        <p className="text-muted-foreground">Start building from docs/ai/foundation-frontend.md.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>API status</CardTitle>
          <CardDescription>Live answer from GET /api/health.</CardDescription>
        </CardHeader>
        <CardContent>
          {health.isPending ? <LoadingState label="Checking the API…" /> : null}
          {health.isError ? (
            <ErrorState error={health.error} onRetry={() => health.refetch()} />
          ) : null}
          {health.isSuccess ? (
            <p>
              <span className="text-success font-medium">{health.data.status}</span>
              <span className="text-muted-foreground"> · version {health.data.version}</span>
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
