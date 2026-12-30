import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import type { PatientPage, PatientQuery } from './patient';

export function usePatients(query: PatientQuery) {
  return useQuery({
    queryKey: ['patients', query],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({
        ...query,
        page: String(query.page),
        limit: String(query.limit),
      });
      return request<PatientPage>(`/patients?${params.toString()}`, { signal });
    },
    placeholderData: keepPreviousData,
  });
}
