export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  dob: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface PatientPage {
  data: Patient[];
  page: number;
  limit: number;
  total: number;
}

export type SortField =
  'lastName' | 'firstName' | 'email' | 'dob' | 'createdAt';

export interface PatientQuery {
  search: string;
  sortBy: SortField;
  sortOrder: 'asc' | 'desc';
  page: number;
  limit: number;
}

const DATE_STYLE = { dateStyle: 'medium' } as const;
const localDate = new Intl.DateTimeFormat('en-GB', DATE_STYLE);
const utcDate = new Intl.DateTimeFormat('en-GB', {
  ...DATE_STYLE,
  timeZone: 'UTC',
});

export const formatBirthDate = (dob: string) =>
  utcDate.format(new Date(`${dob}T00:00:00Z`));

export const formatTimestamp = (timestamp: string) =>
  localDate.format(new Date(timestamp));
