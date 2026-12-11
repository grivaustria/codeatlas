import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { describeError } from '@/utils/friendly-error';

const ErrorLayout = ({
  title,
  message,
  reload,
}: {
  title: string;
  message: string;
  reload?: boolean;
}) => {
  return (
    <main className="mx-auto flex max-w-md flex-col items-start gap-3 px-6 py-20">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">{message}</p>
      <div className="flex gap-2">
        <Button asChild>
          <Link to="/">Go to the start page</Link>
        </Button>
        {reload ? (
          <Button variant="outline" onClick={() => window.location.reload()}>
            Reload
          </Button>
        ) : null}
      </div>
    </main>
  );
};

export const NotFoundPage = () => {
  return (
    <ErrorLayout
      title="Page not found"
      message="The address may be mistyped, or the page has moved."
    />
  );
};

/** Route-level error boundary: friendly text, never a stack trace. */
export const RouteErrorPage = ({ error }: { error: unknown }) => {
  const problem = describeError(error);
  return <ErrorLayout title={problem.title} message={problem.message} reload />;
};
