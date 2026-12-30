import { cn } from 'cn';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';

import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  formatBirthDate,
  formatTimestamp,
  fullName,
  type Patient,
  type PatientQuery,
  type SortField,
} from './patient';
import type { ListedPatient } from './patient-changes';

const NAME_CELL = 'max-w-64 whitespace-normal break-words';

const COLUMNS: { label: string; sortBy?: SortField }[] = [
  { label: 'First name', sortBy: 'firstName' },
  { label: 'Last name', sortBy: 'lastName' },
  { label: 'Date of birth', sortBy: 'dob' },
  { label: 'Email', sortBy: 'email' },
  { label: 'Phone' },
  { label: 'Added', sortBy: 'createdAt' },
];

interface RowActions {
  onOpen: () => void;
  canEdit: boolean;
  onEdit: (patient: Patient) => void;
  onDelete: (patient: Patient) => void;
}

interface PatientTableProps
  extends RowActions, Pick<PatientQuery, 'sortBy' | 'sortOrder'> {
  patients?: ListedPatient[];
  skeletonRows: number;
  isStale: boolean;
  highlightedId?: string;
  onHighlightEnd: () => void;
  onSort: (field: SortField) => void;
}

export function PatientTable({
  patients,
  skeletonRows,
  isStale,
  sortBy,
  sortOrder,
  highlightedId,
  onHighlightEnd,
  onSort,
  ...rowActions
}: PatientTableProps) {
  const SortIcon = sortOrder === 'asc' ? ArrowUp : ArrowDown;

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <Table aria-label="Patients" aria-busy={!patients || isStale}>
        <TableHeader className="bg-muted/60">
          <TableRow>
            {COLUMNS.map((column) => {
              const isSorted = column.sortBy === sortBy;
              return (
                <TableHead
                  key={column.label}
                  aria-sort={
                    isSorted
                      ? sortOrder === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  <SortButton
                    column={column}
                    onSort={onSort}
                    icon={
                      isSorted ? (
                        <SortIcon className="size-3.5" aria-hidden />
                      ) : (
                        <ArrowUpDown
                          className="size-3.5 text-muted-foreground"
                          aria-hidden
                        />
                      )
                    }
                  />
                </TableHead>
              );
            })}
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody
          className={`transition-opacity ${isStale ? 'opacity-50' : ''}`}
        >
          {patients
            ? patients.map((patient) => (
                <PatientRow
                  key={patient.id}
                  patient={patient}
                  isHighlighted={patient.id === highlightedId}
                  onHighlightEnd={onHighlightEnd}
                  {...rowActions}
                />
              ))
            : Array.from({ length: skeletonRows }, (_, row) => (
                <TableRow key={row} aria-hidden>
                  {COLUMNS.map(({ label }) => (
                    <TableCell key={label}>
                      <Skeleton className="h-5 w-24" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}

function SortButton({
  column,
  icon,
  onSort,
}: {
  column: (typeof COLUMNS)[number];
  icon: React.ReactNode;
  onSort: (field: SortField) => void;
}) {
  const { label, sortBy } = column;
  if (!sortBy) return label;

  return (
    <button
      type="button"
      onClick={() => onSort(sortBy)}
      className="flex min-h-8 items-center gap-1 rounded-md transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {label}
      {icon}
    </button>
  );
}

function scrollToRow(row: HTMLTableRowElement | null) {
  row?.scrollIntoView({ block: 'nearest' });
}

function PatientRow({
  patient,
  isHighlighted,
  onHighlightEnd,
  canEdit,
  onOpen,
  onEdit,
  onDelete,
}: RowActions & {
  patient: ListedPatient;
  isHighlighted: boolean;
  onHighlightEnd: () => void;
}) {
  const { isSaving } = patient;

  return (
    <TableRow
      ref={isHighlighted ? scrollToRow : undefined}
      aria-busy={isSaving}
      className={cn(
        isSaving && 'opacity-60',
        isHighlighted && 'animate-just-viewed scroll-mb-52',
      )}
      onAnimationEnd={onHighlightEnd}
    >
      <TableCell className={NAME_CELL}>
        {isSaving ? (
          <span className="font-medium">{patient.firstName}</span>
        ) : (
          <Link
            href={`/patients/${patient.id}`}
            aria-label={fullName(patient)}
            onClick={onOpen}
            className="rounded-sm font-medium underline decoration-border underline-offset-4 transition-colors outline-none hover:text-primary hover:decoration-primary focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {patient.firstName}
          </Link>
        )}
      </TableCell>
      <TableCell className={NAME_CELL}>{patient.lastName}</TableCell>
      <TableCell className="tabular-nums">
        {formatBirthDate(patient.dob)}
      </TableCell>
      <TableCell>{patient.email}</TableCell>
      <TableCell className="tabular-nums">{patient.phoneNumber}</TableCell>
      <TableCell className="text-muted-foreground">
        {isSaving ? 'Saving…' : formatTimestamp(patient.createdAt)}
      </TableCell>
      <TableCell className="text-right">
        {isSaving ? (
          <Button
            variant="ghost"
            size="icon"
            focusableWhenDisabled
            disabled
            aria-label={`View ${fullName(patient)}`}
          >
            <Eye aria-hidden />
          </Button>
        ) : (
          <Link
            href={`/patients/${patient.id}`}
            aria-label={`View ${fullName(patient)}`}
            onClick={onOpen}
            className={buttonVariants({ variant: 'ghost', size: 'icon' })}
          >
            <Eye aria-hidden />
          </Link>
        )}
        {canEdit && (
          <>
            <Button
              variant="ghost"
              size="icon"
              focusableWhenDisabled
              disabled={isSaving}
              aria-label={`Edit ${fullName(patient)}`}
              onClick={() => onEdit(patient)}
            >
              <Pencil aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              focusableWhenDisabled
              disabled={isSaving}
              aria-label={`Delete ${fullName(patient)}`}
              className="hover:text-destructive"
              onClick={() => onDelete(patient)}
            >
              <Trash2 aria-hidden />
            </Button>
          </>
        )}
      </TableCell>
    </TableRow>
  );
}
