import { useQuery } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import type { Patient, PatientPage, PatientQuery } from './patient';

export const PATIENTS_KEY = ['patients'];
export const LISTS_KEY = [...PATIENTS_KEY, 'list'];

export function usePatients(query: PatientQuery) {
  return useQuery({
    queryKey: [...LISTS_KEY, query],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({
        ...query,
        page: String(query.page),
        limit: String(query.limit),
      });
      return request<PatientPage>(`/patients?${params.toString()}`, { signal });
    },
    placeholderData: (previous) => (previous?.total ? previous : undefined),
  });
}

export const patientQuery = (id: string) => ({
  queryKey: [...PATIENTS_KEY, 'details', id],
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    request<Patient>(`/patients/${id}`, { signal }),
});

export const usePatient = (id: string) => useQuery(patientQuery(id));
