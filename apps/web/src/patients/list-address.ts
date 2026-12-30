import { z } from 'zod';

export const LIST_PATH = '/patients';
export const PAGE_SIZES = [10, 25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = PAGE_SIZES[0];
const HIGHEST_PAGE = 100_000;

const viewSchema = z.object({
  page: z.coerce.number().int().min(1).max(HIGHEST_PAGE).catch(1),
  limit: z.coerce.number().pipe(z.literal(PAGE_SIZES)).catch(DEFAULT_PAGE_SIZE),
  sortBy: z
    .enum(['lastName', 'firstName', 'email', 'dob', 'createdAt'])
    .catch('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).catch('desc'),
});

export type ListView = z.infer<typeof viewSchema>;

export const readListView = (params: URLSearchParams): ListView =>
  viewSchema.parse(Object.fromEntries(params));

export function showListView({ page, limit, sortBy, sortOrder }: ListView) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
    sortOrder,
  });
  window.history.replaceState(null, '', `${LIST_PATH}?${params.toString()}`);
}
