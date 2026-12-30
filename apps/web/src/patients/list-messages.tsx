import { Button } from '@/components/ui/button';

export function LoadError({
  title,
  error,
  onRetry,
}: {
  title: string;
  error: Error;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="space-y-3 rounded-xl border bg-card p-8 text-center"
    >
      <h2 className="type-heading">{title}</h2>
      <p>{error.message}</p>
      <Button size="lg" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function EmptyList({
  search,
  onClear,
}: {
  search: string;
  onClear: () => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border bg-card p-8 text-center">
      <h2 className="type-heading">
        {search ? 'No matching patients' : 'No patients yet'}
      </h2>
      {search && (
        <>
          <p className="break-words">
            Nothing matches “{search}”. Check the spelling, or try part of a
            name, email or phone number.
          </p>
          <Button variant="outline" size="lg" onClick={onClear}>
            Clear search
          </Button>
        </>
      )}
    </div>
  );
}
