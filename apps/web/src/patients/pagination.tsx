import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/ui/dropdown';

import { type ListView, PAGE_SIZES } from './list-address';
import type { PatientPage } from './patient';

const PAGE_SIZE_OPTIONS = PAGE_SIZES.map((size) => ({
  value: size,
  label: String(size),
}));

const GAP = '…';
const ARROW_STYLE =
  'aria-disabled:pointer-events-none aria-disabled:opacity-50';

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
      <nav
        aria-label="Pages"
        className="flex w-full flex-wrap items-center gap-1 max-sm:justify-center sm:w-auto sm:gap-1.5"
      >
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Previous page"
          focusableWhenDisabled
          className={ARROW_STYLE}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft aria-hidden />
        </Button>
        {pagesToShow(page, Math.max(page, lastPage)).map((item, index) =>
          item === GAP ? (
            <span
              key={`gap-${index}`}
              className="flex size-9 items-center justify-center rounded-lg border text-muted-foreground"
              aria-hidden
            >
              {GAP}
            </span>
          ) : (
            <Button
              key={item}
              variant={item === page ? 'default' : 'outline'}
              size="icon-lg"
              className="w-auto min-w-9 px-1.5 tabular-nums"
              aria-label={`Page ${item}`}
              aria-current={item === page ? 'page' : undefined}
              onClick={() => onPageChange(item)}
            >
              {item}
            </Button>
          ),
        )}
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Next page"
          focusableWhenDisabled
          className={ARROW_STYLE}
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight aria-hidden />
        </Button>
      </nav>

      <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
        <p role="status" className="type-label tabular-nums">
          {result ? describe(result) : 'Loading patients…'}
        </p>
        <Dropdown
          label="Rows per page"
          value={limit}
          options={PAGE_SIZE_OPTIONS}
          onChange={onLimitChange}
          trigger={
            <Button
              variant="secondary"
              size="lg"
              title="Rows per page"
              className="gap-3 tabular-nums"
            >
              {limit}
              <ChevronDown aria-hidden />
            </Button>
          }
        />
      </div>
    </div>
  );
}

function pagesToShow(page: number, lastPage: number): (number | typeof GAP)[] {
  if (lastPage <= 5) {
    return Array.from({ length: lastPage }, (_, index) => index + 1);
  }
  if (page <= 3) return [1, 2, 3, GAP, lastPage];
  if (page >= lastPage - 2) {
    return [1, GAP, lastPage - 2, lastPage - 1, lastPage];
  }
  return [1, GAP, page, GAP, lastPage];
}

function describe({ data, page, limit, total }: PatientPage): string {
  if (data.length === 0) return 'No patients to show';
  const first = (page - 1) * limit + 1;
  return `Showing: ${first}–${first + data.length - 1} of ${total}`;
}
