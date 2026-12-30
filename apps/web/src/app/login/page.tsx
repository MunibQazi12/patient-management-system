import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { getSession } from '@/lib/session';

import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  if (await getSession()) redirect('/patients');
  const { expired } = await searchParams;

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6 rounded-xl border bg-card p-6 shadow-sm sm:p-8">
        <header className="space-y-1">
          <p className="type-label text-primary">Patient Management</p>
          <h1 className="type-title">Log in</h1>
        </header>
        {expired && (
          <p role="status" className="type-label rounded-lg bg-muted p-3">
            Your session has ended. Please log in again.
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}
