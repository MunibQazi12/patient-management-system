import type { Patient } from '../../generated/prisma/client.js';

/** A patient as the API returns it. Who edited or deleted it stays private. */
export interface PatientDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  /** YYYY-MM-DD. A plain date, so no time zone can shift the birthday. */
  dob: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface PatientPageDto {
  data: PatientDto[];
  page: number;
  limit: number;
  total: number;
}

export function toPatientDto(patient: Patient): PatientDto {
  return {
    id: patient.id,
    firstName: patient.firstName,
    lastName: patient.lastName,
    email: patient.email,
    phoneNumber: patient.phoneNumber,
    dob: patient.dob.toISOString().slice(0, 10),
    version: patient.version,
    createdAt: patient.createdAt.toISOString(),
    updatedAt: patient.updatedAt.toISOString(),
  };
}
