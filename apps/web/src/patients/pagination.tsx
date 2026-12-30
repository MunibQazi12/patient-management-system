import { ChevronDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/ui/dropdown';

import { type ListView, PAGE_SIZES } from './list-address';
import type { PatientPage } from './patient';

const PAGE_SIZE_OPTIONS = PAGE_SIZES.map((size) => ({
  value: size,
  label: String(size),
}));

interface PaginationProps {
  result?: PatientPage;
  page: number;
  limit: ListView['limit'];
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
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <p role="status" className="type-caption tabular-nums sm:mr-auto">
        {result ? describe(result) : 'Loading patients…'}
      </p>
      <div className="flex items-center gap-2">
        <span className="type-caption" aria-hidden>
          Rows per page
        </span>
        <Dropdown
          label="Rows per page"
          value={limit}
          options={PAGE_SIZE_OPTIONS}
          onChange={onLimitChange}
          trigger={
            <Button variant="outline" size="lg" className="tabular-nums">
              {limit}
              <ChevronDown aria-hidden />
            </Button>
          }
        />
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
