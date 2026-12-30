'use client';

import { Plus, Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { startTransition, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { EmptyList, LoadError } from './list-messages';
import {
  DEFAULT_PAGE_SIZE,
  type ListView,
  readListView,
  showListView,
} from './list-address';
import { Pagination } from './pagination';
import type { SortField } from './patient';
import { applyChanges } from './patient-changes';
import { PatientTable } from './patient-table';
import { usePatientWorkspace } from './patient-workspace';
import { usePatients } from './use-patients';

const SEARCH_DELAY_MS = 300;

export function PatientList() {
  const {
    canEdit,
    search,
    setSearch,
    lastViewedId,
    forgetLastViewed,
    pendingChanges,
    openForm,
    openDelete,
  } = usePatientWorkspace();
  const view = readListView(useSearchParams());
  const query = { ...view, search };
  const [searchText, setSearchText] = useState(search);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchInput = useRef<HTMLInputElement>(null);
  const { data: saved, error, isPlaceholderData, refetch } = usePatients(query);
  const data = saved && applyChanges(saved, query, pendingChanges);

  const lastPage = saved
    ? Math.max(1, Math.ceil(saved.total / saved.limit))
    : 1;
  const isPastLastPage = saved && !isPlaceholderData && view.page > lastPage;
  useEffect(() => {
    if (isPastLastPage) changeView({ page: lastPage });
  }, [isPastLastPage, lastPage]);

  function changeSearch(text: string, delay = SEARCH_DELAY_MS) {
    setSearchText(text);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => applySearch(text), delay);
  }

  function applySearch(text: string) {
    clearTimeout(searchTimer.current);
    forgetLastViewed();
    startTransition(() => {
      setSearch(toSingleSpaces(text));
      changeView({ page: 1 });
    });
  }

  function applyWaitingSearch() {
    if (toSingleSpaces(searchText) !== search) applySearch(searchText);
  }

  function changeViewByHand(changes: Partial<ListView>) {
    forgetLastViewed();
    changeView(changes);
  }

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  function sort(field: SortField) {
    const isAscending = view.sortBy === field && view.sortOrder === 'asc';
    changeViewByHand({
      sortBy: field,
      sortOrder: isAscending ? 'desc' : 'asc',
      page: 1,
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground"
            aria-hidden
          />
          <Input
            ref={searchInput}
            type="search"
            aria-label="Search patients"
            placeholder="Search by name, email or phone"
            maxLength={100}
            autoComplete="off"
            className="h-10 bg-card pl-9"
            value={searchText}
            onChange={(event) => changeSearch(event.target.value)}
          />
        </div>
        {canEdit && (
          <Button size="lg" onClick={() => openForm()}>
            <Plus aria-hidden />
            Add patient
          </Button>
        )}
      </div>

      {error && data && (
        <p role="alert" className="type-label text-destructive">
          Couldn&apos;t refresh the list. {error.message}
        </p>
      )}

      {error && !data ? (
        <LoadError
          title="Couldn't load patients"
          error={error}
          onRetry={() => {
            searchInput.current?.focus();
            void refetch();
          }}
        />
      ) : data?.total === 0 ? (
        <EmptyList
          search={search}
          onClear={() => {
            searchInput.current?.focus();
            changeSearch('', 0);
          }}
        />
      ) : (
        <PatientTable
          patients={data?.data}
          skeletonRows={DEFAULT_PAGE_SIZE}
          isStale={isPlaceholderData}
          sortBy={view.sortBy}
          sortOrder={view.sortOrder}
          onSort={sort}
          canEdit={canEdit}
          highlightedId={lastViewedId}
          onHighlightEnd={forgetLastViewed}
          onOpen={applyWaitingSearch}
          onEdit={openForm}
          onDelete={openDelete}
        />
      )}

      {data || !error ? (
        <Pagination
          result={data}
          lastPage={lastPage}
          page={view.page}
          limit={view.limit}
          onPageChange={(page) => changeViewByHand({ page })}
          onLimitChange={(limit) => changeViewByHand({ limit, page: 1 })}
        />
      ) : null}
    </div>
  );
}

function changeView(changes: Partial<ListView>) {
  const current = readListView(new URLSearchParams(window.location.search));
  showListView({ ...current, ...changes });
}

const toSingleSpaces = (text: string) => text.trim().replace(/\s+/g, ' ');
