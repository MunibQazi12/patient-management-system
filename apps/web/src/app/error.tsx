'use client';

import { Button } from '@/components/ui/button';

export default function ErrorPage() {
  return (
    <main className="mx-auto max-w-md space-y-4 p-8 text-center">
      <h1 className="type-title">Something went wrong</h1>
      <p>Check your connection, then load the page again.</p>
      <Button size="lg" onClick={() => window.location.reload()}>
        Load again
      </Button>
    </main>
  );
}
