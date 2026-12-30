import { useId } from 'react';

import { Button } from '@/components/ui/button';

import { type ListView, PAGE_SIZES } from './list-address';
import type { PatientPage } from './patient';

interface PaginationProps {
  result?: PatientPage;
  page: number;
  limit: number;
  lastPage: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: ListView['limit']) => void;
}

export function Pagination({
  result,
  page,
  limit,
  lastPage,
  onPageChange,
  onLimitChange,
}: PaginationProps) {
  const limitId = useId();

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <p role="status" className="type-caption tabular-nums sm:mr-auto">
        {result ? describe(result) : 'Loading patients…'}
      </p>
      <div className="flex items-center gap-2">
        <label htmlFor={limitId} className="type-caption">
          Rows per page
        </label>
        <select
          id={limitId}
          value={limit}
          onChange={(event) =>
            onLimitChange(Number(event.target.value) as ListView['limit'])
          }
          className="type-label h-10 cursor-pointer rounded-lg border border-input bg-card px-2 tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {PAGE_SIZES.map((size) => (
            <option key={size}>{size}</option>
          ))}
        </select>
      </div>

      <nav
        aria-label="Pages"
        className="flex w-full items-center justify-between gap-3 sm:w-auto"
      >
        <Button
          variant="outline"
          size="lg"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span className="type-label tabular-nums">
          Page {page}
          {result && ` of ${lastPage}`}
        </span>
        <Button
          variant="outline"
          size="lg"
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </nav>
    </div>
  );
}

function describe({ data, page, limit, total }: PatientPage): string {
  if (data.length === 0) return 'No patients to show';
  const first = (page - 1) * limit + 1;
  return `Showing ${first}–${first + data.length - 1} of ${total}`;
}
