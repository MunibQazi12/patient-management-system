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
import { type PatientChange, usePatientChanges } from './patient-changes';
import type { FailedSave } from './patient-form-dialog';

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

type PatientDialog =
  | { type: 'form'; patient?: Patient; failedSave?: FailedSave }
  | { type: 'delete'; patient: Patient };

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

  const [dialogs, setDialogs] = useState<PatientDialog[]>([]);
  const [isClosing, setIsClosing] = useState(false);
  const [closedCount, setClosedCount] = useState(0);
  const dialog = dialogs[0];
  const openDialog = (next: PatientDialog) =>
    setDialogs((open) => (open.length > 0 ? open : [next]));

  const { pendingChanges, submitChange } = usePatientChanges(
    (change, error) => {
      if (change.type === 'save') {
        const { patient, values } = change;
        const reopened = { values, error };
        setDialogs((open) => [
          ...open,
          { type: 'form', patient, failedSave: reopened },
        ]);
      } else {
        const name = fullName(change.patient);
        toast.error(`${name} was not deleted. ${error.message}`);
      }
    },
  );

  function closeDialog(action?: () => void) {
    if (isClosing) return;
    setIsClosing(true);
    action?.();
  }

  function showNextDialog() {
    setDialogs(([, ...waiting]) => waiting);
    setIsClosing(false);
    setClosedCount((count) => count + 1);
  }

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
        openForm: (patient) => openDialog({ type: 'form', patient }),
        openDelete: (patient) => openDialog({ type: 'delete', patient }),
      }}
    >
      {children}

      {dialog?.type === 'form' && (
        <PatientFormDialog
          key={closedCount}
          open={!isClosing}
          patient={dialog.patient}
          failedSave={dialog.failedSave}
          onSubmit={(values, patient) =>
            closeDialog(() => save(values, patient))
          }
          onClose={() => closeDialog()}
          onClosed={showNextDialog}
        />
      )}
      {dialog?.type === 'delete' && (
        <DeletePatientDialog
          key={closedCount}
          open={!isClosing}
          patient={dialog.patient}
          onConfirm={() => closeDialog(() => remove(dialog.patient))}
          onClose={() => closeDialog()}
          onClosed={showNextDialog}
        />
      )}
    </WorkspaceContext>
  );
}
