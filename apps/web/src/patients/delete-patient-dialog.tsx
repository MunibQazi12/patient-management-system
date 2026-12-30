import { useRef } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogActions,
  DialogDescription,
} from '@/components/ui/dialog';

import { fullName, type Patient } from './patient';

interface DeletePatientDialogProps {
  patient: Patient;
  onConfirm: () => void;
  onClose: () => void;
}

export function DeletePatientDialog({
  patient,
  onConfirm,
  onClose,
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
      onClose={onClose}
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
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          variant="destructive"
          size="lg"
          className="bg-destructive text-primary-foreground hover:bg-destructive/90"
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
