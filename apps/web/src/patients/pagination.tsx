import { Button } from '@/components/ui/button';

import type { PatientPage } from './patient';

interface PaginationProps {
  result?: PatientPage;
  page: number;
  lastPage: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  result,
  page,
  lastPage,
  onPageChange,
}: PaginationProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p role="status" className="type-caption tabular-nums">
        {result ? describe(result) : 'Loading patients…'}
      </p>
      {lastPage > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-3">
          <Button
            variant="outline"
            size="lg"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <span className="type-label tabular-nums">
            Page {page} of {lastPage}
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
      )}
    </div>
  );
}

function describe({ data, page, limit, total }: PatientPage): string {
  if (data.length === 0) return 'No patients to show';
  const first = (page - 1) * limit + 1;
  return `Showing ${first}–${first + data.length - 1} of ${total}`;
}
