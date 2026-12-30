import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';

import { Brand } from '@/components/brand';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { getSession } from '@/lib/session';

import hospital from './hospital.svg';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  if (await getSession()) redirect('/patients');
  const { expired } = await searchParams;

  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden p-4">
      <Image
        src={hospital}
        alt=""
        fill
        preload
        className="-z-10 scale-105 object-cover blur-[2px] dark:brightness-40"
      />
      <div className="w-full max-w-sm space-y-6 rounded-xl border bg-card p-6 shadow-2xl sm:p-8">
        <header className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Brand />
            <ThemeSwitcher />
          </div>
          <h1 className="type-title">Log in</h1>
        </header>
        {expired && (
          <p
            role="status"
            className="type-label rounded-lg bg-warning/10 p-3 text-warning"
          >
            Your session has ended. Please log in again.
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}
