import { Button } from '@/components/ui/button';

// Temporary page to review the type scale. The patient list replaces it.
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="type-title">Patients</h1>
        <p className="type-caption">Page title with secondary text</p>
      </header>
      <section className="space-y-3 rounded-xl border bg-card p-6">
        <h2 className="type-heading">Section heading</h2>
        <p>Body text for patient details and messages.</p>
        <p className="type-label">Field label</p>
        <div className="flex flex-wrap gap-3">
          <Button>Primary action</Button>
          <Button variant="outline">Secondary</Button>
          <Button variant="destructive">Delete</Button>
        </div>
        <p className="type-label flex gap-4">
          <span className="text-success">Saved</span>
          <span className="text-warning">Retrying</span>
          <span className="text-destructive">Failed</span>
        </p>
      </section>
    </main>
  );
}
