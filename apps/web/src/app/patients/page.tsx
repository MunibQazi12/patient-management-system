import type { Metadata } from 'next';

import { PatientList } from '@/patients/patient-list';

export const metadata: Metadata = { title: 'Patients' };

export default function PatientsPage() {
  return (
    <>
      <h1 className="type-title">Patients</h1>
      <PatientList />
    </>
  );
}
