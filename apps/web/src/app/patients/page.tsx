import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { getSession } from '@/lib/session';
import { PatientList } from '@/patients/patient-list';

import { LogoutButton } from './logout-button';
import { QueryProvider } from './query-provider';

export const metadata: Metadata = { title: 'Patients' };

export default async function PatientsPage() {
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
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="type-title">Patients</h1>
        <QueryProvider>
          <PatientList />
        </QueryProvider>
      </main>
    </>
  );
}
