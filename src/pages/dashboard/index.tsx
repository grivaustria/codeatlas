import { Link } from '@tanstack/react-router';
import { FileUp, Plus, SquareTerminal } from 'lucide-react';
import { useDashboardSummary } from '@/api/dashboard';
import { AssetRows } from '@/components/shared/asset-rows';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { sectionByTypeCode } from '@/constants/library-sections';
import { useIsSignedIn } from '@/stores/auth-store';

export const DashboardPage = () => {
  const summary = useDashboardSummary();
  const signedIn = useIsSignedIn();

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-muted-foreground">
            Your engineering knowledge, organized and reusable.
          </p>
        </div>
        {signedIn ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/scratch">
                <SquareTerminal aria-hidden /> Open Scratch Workspace
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/import">
                <FileUp aria-hidden /> Import
              </Link>
            </Button>
            <Button asChild>
              <Link to="/assets/new">
                <Plus aria-hidden /> Register asset
              </Link>
            </Button>
          </div>
        ) : null}
      </div>

      {summary.isPending ? <LoadingState label="Loading the library…" /> : null}
      {summary.isError ? (
        <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
      ) : null}
      {summary.isSuccess ? (
        <>
          <section aria-label="Totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <StatTile label="All assets" value={summary.data.totalAssets} />
            {summary.data.byType.map((type) => {
              const section = sectionByTypeCode(type.code);
              return (
                <StatTile
                  key={type.code}
                  label={type.name}
                  value={type.count}
                  href={section ? `/library/${section.section}` : undefined}
                />
              );
            })}
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="flex flex-col gap-6 lg:col-span-2">
              <RecentList
                title="Recently added"
                assets={summary.data.recentlyAdded}
                dateOf="created"
              />
              <RecentList
                title="Recently modified"
                assets={summary.data.recentlyModified}
                dateOf="updated"
              />
              {signedIn ? (
                <RecentList
                  title="Favorites"
                  assets={summary.data.favorites}
                  dateOf="updated"
                  emptyText="Star an asset on its page to keep it here."
                />
              ) : null}
              <RecentList
                title="Frequently accessed"
                assets={summary.data.frequentlyAccessed}
                dateOf="updated"
                emptyText="Assets you open most show up here."
              />
            </div>
            <Card>
              <CardHeader>
                <CardTitle>Technologies</CardTitle>
              </CardHeader>
              <CardContent>
                {summary.data.byTechnology.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No assets have a technology yet.</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {summary.data.byTechnology.map((tech) => (
                      <li key={tech.code}>
                        <div className="flex justify-between text-sm">
                          <span>{tech.name}</span>
                          <span className="text-muted-foreground tabular-nums">{tech.count}</span>
                        </div>
                        <div className="bg-muted mt-1 h-1.5 rounded-full">
                          <div
                            className="bg-primary h-1.5 rounded-full"
                            style={{
                              width: `${Math.round((tech.count / Math.max(summary.data.totalAssets, 1)) * 100)}%`,
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
};

const StatTile = ({ label, value, href }: { label: string; value: number; href?: string }) => {
  const body = (
    <>
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
    </>
  );
  return href ? (
    <Link to={href} className="hover:bg-accent flex flex-col gap-1 rounded-lg border p-4">
      {body}
    </Link>
  ) : (
    <div className="flex flex-col gap-1 rounded-lg border p-4">{body}</div>
  );
};

const RecentList = ({
  title,
  assets,
  dateOf,
  emptyText = 'Nothing here yet',
}: {
  title: string;
  assets: Parameters<typeof AssetRows>[0]['assets'];
  dateOf: 'created' | 'updated';
  emptyText?: string;
}) => {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">{title}</h2>
      {assets.length ? (
        <AssetRows assets={assets} dateOf={dateOf} />
      ) : (
        <EmptyState title={emptyText} />
      )}
    </section>
  );
};
