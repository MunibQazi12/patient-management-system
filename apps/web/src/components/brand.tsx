import { Activity } from 'lucide-react';

export function Brand() {
  return (
    <p className="type-label flex items-center gap-2.5 leading-tight font-semibold">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Activity className="size-4.5" aria-hidden />
      </span>
      Patient Management
    </p>
  );
}
