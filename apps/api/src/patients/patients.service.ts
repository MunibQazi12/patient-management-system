import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../users/users.service.js';
import type { ListPatientsDto } from './dto/list-patients.dto.js';
import {
  type PatientDto,
  type PatientPageDto,
  toPatientDto,
} from './dto/patient.dto.js';
import type {
  CreatePatientDto,
  UpdatePatientDto,
} from './dto/patient-input.dto.js';
import { buildSearch } from './patient-search.js';

/** Part of every query below, so deleted patients can't be read or changed. */
const ACTIVE = { deletedAt: null } as const;

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListPatientsDto): Promise<PatientPageDto> {
    const { search, sortBy, sortOrder, page, limit } = query;
    const where = { ...ACTIVE, AND: buildSearch(search) };

    const [patients, total] = await Promise.all([
      this.prisma.patient.findMany({
        where,
        // The id settles ties. Without it, patients who share a last name
        // could repeat or go missing between pages.
        orderBy: [{ [sortBy]: sortOrder }, { id: sortOrder }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.patient.count({ where }),
    ]);

    return { data: patients.map(toPatientDto), page, limit, total };
  }

  async get(id: string): Promise<PatientDto> {
    const patient = await this.prisma.patient.findUnique({
      where: { id, ...ACTIVE },
    });
    if (!patient) throw notFound();
    return toPatientDto(patient);
  }

  async create(actor: AuthUser, input: CreatePatientDto): Promise<PatientDto> {
    assertCanWrite(actor);
    const patient = await this.prisma.patient
      .create({
        data: {
          ...toColumns(input),
          createdById: actor.id,
          updatedById: actor.id,
        },
      })
      .catch(rethrowEmailTaken);
    return toPatientDto(patient);
  }

  async update(
    actor: AuthUser,
    id: string,
    input: UpdatePatientDto,
  ): Promise<PatientDto> {
    assertCanWrite(actor);

    // The version check and the write are one statement, so of two edits made
    // at the same moment only one can match.
    const [patient] = await this.prisma.patient
      .updateManyAndReturn({
        where: { id, version: input.version, ...ACTIVE },
        data: {
          ...toColumns(input),
          updatedById: actor.id,
          version: { increment: 1 },
        },
      })
      .catch(rethrowEmailTaken);
    if (patient) return toPatientDto(patient);

    // Nothing matched: either the patient is gone (404) or it has moved on.
    await this.get(id);
    throw new ConflictException({
      code: 'PATIENT_CHANGED',
      message: 'This patient was changed by someone else. Reload and try again',
    });
  }

  async remove(actor: AuthUser, id: string): Promise<void> {
    assertCanWrite(actor);
    const { count } = await this.prisma.patient.updateMany({
      where: { id, ...ACTIVE },
      data: { deletedAt: new Date(), deletedById: actor.id },
    });
    if (count === 0) throw notFound();
  }
}

/**
 * The route guard already checks this. Checking again next to the data means a
 * new route or background job that forgets the guard still can't write.
 */
function assertCanWrite(actor: AuthUser): void {
  if (actor.role !== 'admin') {
    throw new ForbiddenException('Your role does not allow this action');
  }
}

/** Named one by one, so extra input can never reach the database. */
function toColumns(input: CreatePatientDto) {
  return {
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    phoneNumber: input.phoneNumber,
    dob: new Date(`${input.dob}T00:00:00Z`),
  };
}

const notFound = () => new NotFoundException('Patient not found');

/**
 * Relies on the database's unique index. Looking for the email first would
 * leave a gap in which two requests could both find it free.
 */
function rethrowEmailTaken(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    throw new ConflictException({
      code: 'EMAIL_TAKEN',
      message: 'Another patient already uses this email',
    });
  }
  throw error;
}
