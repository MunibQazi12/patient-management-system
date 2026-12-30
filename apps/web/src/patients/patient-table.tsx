import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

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
  type Patient,
  type PatientQuery,
  type SortField,
} from './patient';

const FROM_TABLET = 'hidden md:table-cell';
const FROM_DESKTOP = 'hidden lg:table-cell';

const COLUMNS: { label: string; sortBy?: SortField; className?: string }[] = [
  { label: 'Last name', sortBy: 'lastName' },
  { label: 'First name', sortBy: 'firstName', className: FROM_TABLET },
  { label: 'Date of birth', sortBy: 'dob' },
  { label: 'Email', sortBy: 'email', className: FROM_TABLET },
  { label: 'Phone', className: FROM_TABLET },
  { label: 'Added', sortBy: 'createdAt', className: FROM_DESKTOP },
];

interface PatientTableProps extends Pick<PatientQuery, 'sortBy' | 'sortOrder'> {
  patients?: Patient[];
  skeletonRows: number;
  isStale: boolean;
  onSort: (field: SortField) => void;
}

export function PatientTable({
  patients,
  skeletonRows,
  isStale,
  sortBy,
  sortOrder,
  onSort,
}: PatientTableProps) {
  const SortIcon = sortOrder === 'asc' ? ArrowUp : ArrowDown;

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table aria-label="Patients" aria-busy={!patients || isStale}>
        <TableHeader className="bg-muted/50">
          <TableRow>
            {COLUMNS.map((column) => {
              const isSorted = column.sortBy === sortBy;
              return (
                <TableHead
                  key={column.label}
                  className={column.className}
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
          </TableRow>
        </TableHeader>
        <TableBody
          className={`transition-opacity ${isStale ? 'opacity-50' : ''}`}
        >
          {patients
            ? patients.map((patient) => (
                <PatientRow key={patient.id} patient={patient} />
              ))
            : Array.from({ length: skeletonRows }, (_, row) => (
                <TableRow key={row} aria-hidden>
                  {COLUMNS.map(({ label, className }) => (
                    <TableCell key={label} className={className}>
                      <Skeleton className="h-5 w-full max-w-32" />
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

function PatientRow({ patient }: { patient: Patient }) {
  return (
    <TableRow>
      <TableCell className="whitespace-normal">
        <p className="font-medium">
          {patient.lastName}
          <span className="md:hidden">, {patient.firstName}</span>
        </p>
        <div className="type-caption break-all md:hidden">
          <p>{patient.email}</p>
          <p>{patient.phoneNumber}</p>
        </div>
      </TableCell>
      <TableCell className={`whitespace-normal ${FROM_TABLET}`}>
        {patient.firstName}
      </TableCell>
      <TableCell className="tabular-nums">
        {formatBirthDate(patient.dob)}
      </TableCell>
      <TableCell className={FROM_TABLET}>{patient.email}</TableCell>
      <TableCell className={`tabular-nums ${FROM_TABLET}`}>
        {patient.phoneNumber}
      </TableCell>
      <TableCell className={`text-muted-foreground ${FROM_DESKTOP}`}>
        {formatTimestamp(patient.createdAt)}
      </TableCell>
    </TableRow>
  );
}
