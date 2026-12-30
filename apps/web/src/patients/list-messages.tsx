import { CircleAlert, SearchX } from 'lucide-react';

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
      className="space-y-3 rounded-xl border bg-card px-6 py-12 text-center shadow-xs"
    >
      <CircleAlert className="mx-auto size-8 text-destructive" aria-hidden />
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
    <div className="space-y-3 rounded-xl border bg-card px-6 py-12 text-center shadow-xs">
      <SearchX className="mx-auto size-8 text-muted-foreground" aria-hidden />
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
