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

export type PatientValues = Pick<
  Patient,
  'firstName' | 'lastName' | 'email' | 'phoneNumber' | 'dob'
>;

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

export const fullName = ({
  firstName,
  lastName,
}: Pick<Patient, 'firstName' | 'lastName'>) => `${firstName} ${lastName}`;

export const initials = ({
  firstName,
  lastName,
}: Pick<Patient, 'firstName' | 'lastName'>) =>
  [firstName, lastName]
    .map((name) => Array.from(name)[0]?.toUpperCase())
    .join('');

const localDateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const utcDate = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

export const formatBirthDate = (dob: string) =>
  utcDate.format(new Date(`${dob}T00:00:00Z`));

export const formatTimestamp = (timestamp: string) =>
  localDateTime.format(new Date(timestamp));
