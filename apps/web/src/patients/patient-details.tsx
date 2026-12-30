'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api-error';

import { LoadError } from './list-messages';
import {
  formatBirthDate,
  formatTimestamp,
  fullName,
  initials,
  type Patient,
} from './patient';
import { applyChangesToPatient } from './patient-changes';
import { usePatientWorkspace } from './patient-workspace';
import { usePatient } from './use-patients';

const NOT_FOUND_STATUSES = [400, 404];
const LINK_STYLE =
  'rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function PatientDetails({ id }: { id: string }) {
  const { canEdit, listAddress, pendingChanges, openForm, openDelete } =
    usePatientWorkspace();
  const { data: saved, error, refetch } = usePatient(id);
  const patient = saved && applyChangesToPatient(saved, pendingChanges);

  return (
    <div className="space-y-6">
      <Link
        href={listAddress}
        className={`type-label inline-flex items-center gap-1 ${LINK_STYLE}`}
      >
        <ArrowLeft className="size-4" aria-hidden />
        All patients
      </Link>

      {isNotFound(error) ? (
        <div className="space-y-2">
          <h1 className="type-title">Patient not found</h1>
          <p>This patient may have been deleted.</p>
        </div>
      ) : patient ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent font-semibold text-accent-foreground"
                aria-hidden
              >
                {initials(patient)}
              </span>
              <h1 className="type-title min-w-0 break-words">
                {fullName(patient)}
              </h1>
            </div>
            {canEdit && (
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  size="lg"
                  focusableWhenDisabled
                  disabled={patient.isSaving}
                  onClick={() => openDelete(patient)}
                >
                  Delete
                </Button>
                <Button
                  size="lg"
                  focusableWhenDisabled
                  disabled={patient.isSaving}
                  onClick={() => openForm(patient)}
                >
                  {patient.isSaving ? 'Saving…' : 'Edit'}
                </Button>
              </div>
            )}
          </div>
          {error && (
            <p role="alert" className="type-label text-destructive">
              Couldn&apos;t refresh this patient. {error.message}
            </p>
          )}
          <PatientFacts patient={patient} />
        </>
      ) : error ? (
        <LoadError
          title="Couldn't load this patient"
          error={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <div role="status" className="space-y-6">
          <span className="sr-only">Loading patient…</span>
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}
    </div>
  );
}

function PatientFacts({ patient }: { patient: Patient }) {
  return (
    <dl className="divide-y rounded-xl border bg-card px-5 shadow-xs">
      <Fact label="Date of birth">{formatBirthDate(patient.dob)}</Fact>
      <Fact label="Email">
        <a href={`mailto:${patient.email}`} className={LINK_STYLE}>
          {patient.email}
        </a>
      </Fact>
      <Fact label="Phone">
        <a href={`tel:${patient.phoneNumber}`} className={LINK_STYLE}>
          {patient.phoneNumber}
        </a>
      </Fact>
      <Fact label="Added">{formatTimestamp(patient.createdAt)}</Fact>
      <Fact label="Last updated">{formatTimestamp(patient.updatedAt)}</Fact>
    </dl>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5 py-3.5 sm:grid-cols-[10rem_1fr] sm:items-baseline">
      <dt className="type-caption">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function isNotFound(error: Error | null): boolean {
  return (
    error instanceof ApiError &&
    NOT_FOUND_STATUSES.includes(error.body.statusCode)
  );
}
