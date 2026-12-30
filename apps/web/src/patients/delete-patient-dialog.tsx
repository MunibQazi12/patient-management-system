import { useRef } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogActions,
  DialogDescription,
  type DialogState,
} from '@/components/ui/dialog';

import { fullName, type Patient } from './patient';

interface DeletePatientDialogProps extends DialogState {
  patient: Patient;
  onConfirm: () => void;
}

export function DeletePatientDialog({
  patient,
  onConfirm,
  ...dialogState
}: DeletePatientDialogProps) {
  const isConfirmed = useRef(false);
  const cancelButton = useRef<HTMLButtonElement>(null);

  return (
    <Dialog
      role="alertdialog"
      title={`Delete ${fullName(patient)}?`}
      initialFocus={cancelButton}
      finalFocus={() =>
        isConfirmed.current ? document.querySelector('main') : true
      }
      {...dialogState}
    >
      <DialogDescription>
        This patient will no longer appear in the list. You can&apos;t undo this
        here.
      </DialogDescription>
      <DialogActions>
        <Button
          ref={cancelButton}
          variant="outline"
          size="lg"
          onClick={dialogState.onClose}
        >
          Cancel
        </Button>
        <Button
          variant="destructive-solid"
          size="lg"
          onClick={() => {
            isConfirmed.current = true;
            onConfirm();
          }}
        >
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
