'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { type FieldErrors, useForm, useWatch } from 'react-hook-form';

import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogActions,
  type DialogState,
} from '@/components/ui/dialog';
import { ApiError } from '@/lib/api-error';

import { fullName, type Patient, type PatientValues } from './patient';
import { birthDateLimits, patientSchema } from './patient-schema';
import { patientQuery } from './use-patients';

const EMPTY: PatientValues = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  dob: '',
};
const FIELDS = Object.keys(EMPTY) as (keyof PatientValues)[];

export interface FailedSave {
  values: PatientValues;
  error: Error;
}

interface PatientFormDialogProps extends DialogState {
  patient?: Patient;
  failedSave?: FailedSave;
  onSubmit: (values: PatientValues, patient?: Patient) => void;
}

export function PatientFormDialog({
  patient,
  failedSave,
  onSubmit,
  ...dialogState
}: PatientFormDialogProps) {
  const queryClient = useQueryClient();
  const form = useRef<HTMLFormElement>(null);
  const [editedPatient, setEditedPatient] = useState(patient);
  const [isConflict, setIsConflict] = useState(
    hasCode(failedSave?.error, 'PATIENT_CHANGED'),
  );
  const [isLoadingLatest, setIsLoadingLatest] = useState(false);
  const [notice, setNotice] = useState(() =>
    describeFailure(failedSave?.error),
  );
  const [serverErrors] = useState(() => toFieldErrors(failedSave?.error));
  const { register, handleSubmit, reset, control, formState } = useForm({
    resolver: zodResolver(patientSchema),
    defaultValues: failedSave?.values ?? patient ?? EMPTY,
    errors: serverErrors,
  });
  const { errors, isSubmitting, isSubmitSuccessful } = formState;
  const values = useWatch({ control });
  const isUnchanged = FIELDS.every(
    (field) => values[field]?.trim() === editedPatient?.[field],
  );

  async function loadLatest(id: string) {
    setIsLoadingLatest(true);
    try {
      const latest = await queryClient.fetchQuery(patientQuery(id));
      setEditedPatient(latest);
      setIsConflict(false);
      setNotice(undefined);
      reset(latest);
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setIsLoadingLatest(false);
    }
  }

  return (
    <Dialog
      title={patient ? `Edit ${fullName(patient)}` : 'Add patient'}
      {...dialogState}
      initialFocus={() =>
        form.current?.querySelector<HTMLElement>('[aria-invalid=true]') ?? true
      }
    >
      <form
        ref={form}
        method="post"
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit((values) => onSubmit(values, editedPatient))}
      >
        {notice && (
          <div
            role="alert"
            className="space-y-3 rounded-lg bg-destructive/10 p-3"
          >
            <p className="type-label text-destructive">{notice}</p>
            {isConflict && editedPatient && (
              <Button
                variant="outline"
                disabled={isLoadingLatest}
                onClick={() => void loadLatest(editedPatient.id)}
              >
                {isLoadingLatest ? 'Loading…' : 'Load latest details'}
              </Button>
            )}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="First name"
            autoComplete="off"
            error={errors.firstName?.message}
            {...register('firstName')}
          />
          <FormField
            label="Last name"
            autoComplete="off"
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </div>
        <FormField
          label="Email"
          type="email"
          autoComplete="off"
          error={errors.email?.message}
          {...register('email')}
        />
        <FormField
          label="Phone"
          type="tel"
          autoComplete="off"
          hint="Include the country code, such as +44 20 7946 0000"
          error={errors.phoneNumber?.message}
          {...register('phoneNumber')}
        />
        <FormField
          label="Date of birth"
          type="date"
          {...birthDateLimits()}
          error={errors.dob?.message}
          {...register('dob')}
        />
        <DialogActions>
          <Button variant="outline" size="lg" onClick={dialogState.onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="lg"
            disabled={isUnchanged || isSubmitting || isSubmitSuccessful}
          >
            {patient ? 'Save changes' : 'Add patient'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function hasCode(error: Error | undefined, code: string): boolean {
  return error instanceof ApiError && error.body.code === code;
}

function describeFailure(error?: Error): string | undefined {
  if (!error || hasCode(error, 'EMAIL_TAKEN')) return undefined;
  if (hasCode(error, 'PATIENT_CHANGED')) {
    return 'Not saved. Someone else changed this patient. Loading the latest details will replace what you typed.';
  }
  return `Not saved. ${error.message}`;
}

function toFieldErrors(error?: Error): FieldErrors<PatientValues> {
  if (!(error instanceof ApiError)) return {};
  if (hasCode(error, 'EMAIL_TAKEN')) {
    return { email: { type: 'server', message: error.message } };
  }
  return Object.fromEntries(
    Object.keys(error.body.fields ?? {}).map((field) => [
      field,
      { type: 'server', message: 'Check this value' },
    ]),
  );
}
