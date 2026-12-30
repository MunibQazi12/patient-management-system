'use client';

import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { Pagination } from './pagination';
import type { PatientQuery, SortField } from './patient';
import { PatientTable } from './patient-table';
import { usePatients } from './use-patients';

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;

export function PatientList() {
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState<PatientQuery>({
    search: '',
    sortBy: 'lastName',
    sortOrder: 'asc',
    page: 1,
    limit: PAGE_SIZE,
  });
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchInput = useRef<HTMLInputElement>(null);
  const { data, error, isPlaceholderData, refetch } = usePatients(query);

  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  if (data && !isPlaceholderData && query.page > lastPage) {
    setQuery({ ...query, page: lastPage });
  }

  function search(text: string, delay = SEARCH_DELAY_MS) {
    setSearchText(text);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setQuery((current) => ({
        ...current,
        search: toSingleSpaces(text),
        page: 1,
      }));
    }, delay);
  }

  function sort(field: SortField) {
    setQuery((current) => ({
      ...current,
      sortBy: field,
      sortOrder:
        current.sortBy === field && current.sortOrder === 'asc'
          ? 'desc'
          : 'asc',
      page: 1,
    }));
  }

  return (
    <div className="space-y-4">
      <Input
        ref={searchInput}
        type="search"
        aria-label="Search patients"
        placeholder="Search by name, email or phone"
        maxLength={100}
        autoComplete="off"
        className="h-10 bg-card sm:max-w-sm"
        value={searchText}
        onChange={(event) => search(event.target.value)}
      />

      {error && data && (
        <p role="alert" className="type-label text-destructive">
          Couldn&apos;t refresh the list. {error.message}
        </p>
      )}

      {error && !data ? (
        <LoadError
          error={error}
          onRetry={() => {
            searchInput.current?.focus();
            void refetch();
          }}
        />
      ) : data?.total === 0 ? (
        <EmptyList
          search={query.search}
          onClear={() => {
            searchInput.current?.focus();
            search('', 0);
          }}
        />
      ) : (
        <PatientTable
          patients={data?.data}
          skeletonRows={PAGE_SIZE}
          isStale={isPlaceholderData}
          sortBy={query.sortBy}
          sortOrder={query.sortOrder}
          onSort={sort}
        />
      )}

      {data || !error ? (
        <Pagination
          result={data}
          lastPage={lastPage}
          page={query.page}
          onPageChange={(page) => setQuery({ ...query, page })}
        />
      ) : null}
    </div>
  );
}

const toSingleSpaces = (text: string) => text.trim().replace(/\s+/g, ' ');

function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="space-y-3 rounded-xl border bg-card p-8 text-center"
    >
      <h2 className="type-heading">Couldn&apos;t load patients</h2>
      <p>{error.message}</p>
      <Button size="lg" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function EmptyList({
  search,
  onClear,
}: {
  search: string;
  onClear: () => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border bg-card p-8 text-center">
      <h2 className="type-heading">
        {search ? 'No matching patients' : 'No patients yet'}
      </h2>
      {search && (
        <>
          <p className="break-words">
            Nothing matches “{search}”. Check the spelling, or try part of a
            name, email or phone number.
          </p>
          <Button variant="outline" size="lg" onClick={onClear}>
            Clear search
          </Button>
        </>
      )}
    </div>
  );
}
