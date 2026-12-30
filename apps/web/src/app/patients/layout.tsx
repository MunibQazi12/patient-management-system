import { redirect } from 'next/navigation';

import { Brand } from '@/components/brand';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Toaster } from '@/components/ui/sonner';
import { getSession } from '@/lib/session';
import { PatientWorkspace } from '@/patients/patient-workspace';

import { LogoutButton } from './logout-button';
import { QueryProvider } from './query-provider';

export default async function PatientsLayout({
  children,
}: LayoutProps<'/patients'>) {
  const session = await getSession();
  if (!session) redirect('/login');

  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
          <div className="mr-auto">
            <Brand />
          </div>
          <p className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
            {session.role === 'admin' ? 'Admin' : 'View only'}
          </p>
          <ThemeSwitcher />
          <LogoutButton />
        </div>
      </header>
      <main
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 outline-none sm:px-6 sm:py-8"
      >
        <QueryProvider>
          <PatientWorkspace canEdit={session.role === 'admin'}>
            {children}
          </PatientWorkspace>
        </QueryProvider>
      </main>
      <Toaster />
    </>
  );
}
