import {
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

import { request } from '@/lib/api-client';

import {
  fullName,
  type Patient,
  type PatientPage,
  type PatientQuery,
  type PatientValues,
} from './patient';
import { LISTS_KEY, patientQuery, PATIENTS_KEY } from './use-patients';

interface SaveChange {
  type: 'save';
  patient?: Patient;
  values: PatientValues;
  submittedAt: string;
}

interface DeleteChange {
  type: 'delete';
  patient: Patient;
}

export type PatientChange = SaveChange | DeleteChange;

export interface ListedPatient extends Patient {
  isSaving?: boolean;
}

export function applyChanges(
  page: PatientPage,
  query: PatientQuery,
  changes: PatientChange[],
): PatientPage & { data: ListedPatient[] } {
  return changes
    .filter((change) => !isNewPatient(change) || startsWithNewest(query))
    .reduce(applyChange, page);
}

const isNewPatient = (change: PatientChange) =>
  change.type === 'save' && !change.patient;

const startsWithNewest = (query: PatientQuery) =>
  query.page === 1 &&
  query.search === '' &&
  query.sortBy === 'createdAt' &&
  query.sortOrder === 'desc';

const addToTop = (page: PatientPage, patient: ListedPatient): PatientPage => ({
  ...page,
  data: [patient, ...page.data].slice(0, page.limit),
  total: page.total + 1,
});

export function applyChangesToPatient(
  patient: Patient,
  changes: PatientChange[],
): ListedPatient {
  return changes.reduce<ListedPatient>(
    (current, change) =>
      change.patient?.id === patient.id
        ? {
            ...current,
            ...(change.type === 'save' && change.values),
            isSaving: true,
          }
        : current,
    patient,
  );
}

function applyChange(page: PatientPage, change: PatientChange): PatientPage {
  const { data, total } = page;

  if (change.type === 'delete') {
    const remaining = data.filter(({ id }) => id !== change.patient.id);
    return {
      ...page,
      data: remaining,
      total: total - (data.length - remaining.length),
    };
  }

  const { patient, values, submittedAt } = change;
  if (patient) {
    return {
      ...page,
      data: data.map((listed) =>
        listed.id === patient.id
          ? { ...listed, ...values, isSaving: true }
          : listed,
      ),
    };
  }

  const email = values.email.toLowerCase();
  const isListed = data.some((listed) => listed.email === email);
  if (isListed) return page;

  const added: ListedPatient = {
    ...values,
    id: submittedAt,
    version: 0,
    createdAt: submittedAt,
    updatedAt: submittedAt,
    isSaving: true,
  };
  return addToTop(page, added);
}

function applySavedPatient(
  page: PatientPage,
  change: SaveChange,
  saved: Patient,
): PatientPage {
  if (!change.patient) return addToTop(page, saved);
  return {
    ...page,
    data: page.data.map((listed) => (listed.id === saved.id ? saved : listed)),
  };
}

async function sendChange(change: PatientChange): Promise<Patient | null> {
  if (change.type === 'delete') {
    const { id, version } = change.patient;
    await request(`/patients/${id}?version=${version}`, { method: 'DELETE' });
    return null;
  }
  const { patient, values } = change;
  if (!patient) {
    return request<Patient>('/patients', {
      method: 'POST',
      body: JSON.stringify(values),
    });
  }
  return request<Patient>(`/patients/${patient.id}`, {
    method: 'PUT',
    body: JSON.stringify({ ...values, version: patient.version }),
  });
}

function describeSuccess(change: PatientChange): string {
  if (change.type === 'delete') return `${fullName(change.patient)} deleted`;
  return `${fullName(change.values)} ${change.patient ? 'updated' : 'added'}`;
}

export function usePatientChanges(
  onFailure: (change: PatientChange, error: Error) => void,
) {
  const queryClient = useQueryClient();
  const refresh = (queryKey: string[]) =>
    void queryClient.invalidateQueries({ queryKey });

  const { mutate } = useMutation({
    mutationKey: PATIENTS_KEY,
    mutationFn: sendChange,
    onSuccess: (saved, change) => {
      toast.success(describeSuccess(change));
      queryClient.setQueriesData<PatientPage>(
        {
          queryKey: LISTS_KEY,
          predicate: ({ queryKey }) =>
            !isNewPatient(change) ||
            startsWithNewest(queryKey.at(-1) as PatientQuery),
        },
        (page) => {
          if (!page) return page;
          return change.type === 'save' && saved
            ? applySavedPatient(page, change, saved)
            : applyChange(page, change);
        },
      );
      if (saved) {
        queryClient.setQueriesData<Patient>(
          { queryKey: patientQuery(saved.id).queryKey },
          saved,
        );
      }
      refresh(change.type === 'delete' ? LISTS_KEY : PATIENTS_KEY);
    },
    onError: (error, change) => {
      refresh(PATIENTS_KEY);
      onFailure(change, error);
    },
  });

  const pendingChanges = useMutationState({
    filters: { mutationKey: PATIENTS_KEY, status: 'pending' },
    select: (mutation) => mutation.state.variables as PatientChange,
  });

  return { pendingChanges, submitChange: mutate };
}
