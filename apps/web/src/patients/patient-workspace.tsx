'use client';

import dynamic from 'next/dynamic';
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from 'next/navigation';
import { createContext, type ReactNode, useContext, useState } from 'react';
import { toast } from 'sonner';

import { DeletePatientDialog } from './delete-patient-dialog';
import { LIST_PATH } from './list-address';
import { fullName, type Patient, type PatientValues } from './patient';
import {
  type PatientChange,
  type SaveChange,
  usePatientChanges,
} from './patient-changes';

const PatientFormDialog = dynamic(() =>
  import('./patient-form-dialog').then((module) => module.PatientFormDialog),
);

interface Workspace {
  canEdit: boolean;
  search: string;
  setSearch: (search: string) => void;
  listAddress: string;
  lastViewedId?: string;
  forgetLastViewed: () => void;
  pendingChanges: PatientChange[];
  openForm: (patient?: Patient) => void;
  openDelete: (patient: Patient) => void;
}

const WorkspaceContext = createContext<Workspace | null>(null);

export function usePatientWorkspace(): Workspace {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error('PatientWorkspace is missing');
  return workspace;
}

type OpenDialog =
  { type: 'form'; patient?: Patient } | { type: 'delete'; patient: Patient };

type FailedSave = SaveChange & { error: Error };

export function PatientWorkspace({
  canEdit,
  children,
}: {
  canEdit: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams().toString();
  const [search, setSearch] = useState('');
  const [listAddress, setListAddress] = useState(LIST_PATH);
  const currentAddress =
    pathname === LIST_PATH ? `${LIST_PATH}?${searchParams}` : listAddress;
  if (currentAddress !== listAddress) setListAddress(currentAddress);
  const { id: openedId } = useParams<{ id?: string }>();
  const [lastViewedId, setLastViewedId] = useState(openedId);
  if (openedId && openedId !== lastViewedId) setLastViewedId(openedId);

  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [failedSaves, setFailedSaves] = useState<FailedSave[]>([]);
  const { pendingChanges, submitChange } = usePatientChanges(
    (change, error) => {
      if (change.type === 'save') {
        setFailedSaves((saves) => [...saves, { ...change, error }]);
      } else {
        const name = fullName(change.patient);
        toast.error(`${name} was not deleted. ${error.message}`);
      }
    },
  );
  const failedSave = failedSaves[0];

  const closeDialog = () => setDialog(null);
  const dismissFailedSave = () => setFailedSaves(([, ...rest]) => rest);

  function save(values: PatientValues, patient?: Patient) {
    const submittedAt = new Date().toISOString();
    submitChange({ type: 'save', patient, values, submittedAt });
  }

  function remove(patient: Patient) {
    submitChange({ type: 'delete', patient });
    if (pathname !== LIST_PATH) router.replace(listAddress);
  }

  return (
    <WorkspaceContext
      value={{
        canEdit,
        search,
        setSearch,
        listAddress,
        lastViewedId,
        forgetLastViewed: () => setLastViewedId(undefined),
        pendingChanges,
        openForm: (patient) => setDialog({ type: 'form', patient }),
        openDelete: (patient) => setDialog({ type: 'delete', patient }),
      }}
    >
      {children}

      {dialog?.type === 'form' && (
        <PatientFormDialog
          patient={dialog.patient}
          onSubmit={(values, patient) => {
            closeDialog();
            save(values, patient);
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'delete' && (
        <DeletePatientDialog
          patient={dialog.patient}
          onConfirm={() => {
            closeDialog();
            remove(dialog.patient);
          }}
          onClose={closeDialog}
        />
      )}
      {!dialog && failedSave && (
        <PatientFormDialog
          key={failedSave.submittedAt}
          patient={failedSave.patient}
          failedSave={failedSave}
          onSubmit={(values, patient) => {
            dismissFailedSave();
            save(values, patient);
          }}
          onClose={dismissFailedSave}
        />
      )}
    </WorkspaceContext>
  );
}
