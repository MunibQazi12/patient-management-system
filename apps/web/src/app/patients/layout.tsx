import { redirect } from 'next/navigation';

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
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <p className="type-label mr-auto">Patient Management</p>
          <p className="type-caption rounded-md bg-muted px-2 py-0.5">
            {session.role === 'admin' ? 'Admin' : 'View only'}
          </p>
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
