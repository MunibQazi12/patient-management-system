import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../users/users.service.js';
import { UpdatePatientDto } from './dto/patient-input.dto.js';
import { PatientsService } from './patients.service.js';

const admin: AuthUser = { id: 'admin-1', email: 'a@test.dev', role: 'admin' };
const user: AuthUser = { id: 'user-1', email: 'u@test.dev', role: 'user' };

const fields = {
  firstName: 'Ana',
  lastName: 'Lopez',
  email: 'ana@test.dev',
  phoneNumber: '+12025550100',
  dob: '1990-02-28',
  version: 3,
};
const input = Object.assign(new UpdatePatientDto(), fields);
const stored = {
  ...fields,
  id: 'patient-1',
  dob: new Date('1990-02-28T00:00:00Z'),
  createdAt: new Date(0),
  updatedAt: new Date(0),
};

/**
 * Covers the decisions the service makes about what the database reports.
 * Whether the queries themselves are right is tested on a real database, in
 * test/patients.e2e-spec.ts.
 */
describe('PatientsService', () => {
  const table = {
    create: vi.fn(),
    findUnique: vi.fn(),
    updateManyAndReturn: vi.fn(),
    updateMany: vi.fn(),
  };
  const service = new PatientsService({
    patient: table,
  } as unknown as PrismaService);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('stops a non-admin before any write reaches the database', async () => {
    const forbidden = { status: 403 };

    await expect(service.create(user, input)).rejects.toMatchObject(forbidden);
    await expect(
      service.update(user, 'patient-1', input),
    ).rejects.toMatchObject(forbidden);
    await expect(service.remove(user, 'patient-1')).rejects.toMatchObject(
      forbidden,
    );

    expect(table.create).not.toHaveBeenCalled();
    expect(table.updateManyAndReturn).not.toHaveBeenCalled();
    expect(table.updateMany).not.toHaveBeenCalled();
  });

  it('tells an edit conflict apart from a patient that is gone', async () => {
    table.updateManyAndReturn.mockResolvedValue([]);

    table.findUnique.mockResolvedValueOnce(stored);
    await expect(
      service.update(admin, 'patient-1', input),
    ).rejects.toMatchObject({
      status: 409,
      response: { code: 'PATIENT_CHANGED' },
    });

    table.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.update(admin, 'patient-1', input),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('explains a duplicate email but leaves other failures alone', async () => {
    const databaseError = (code: string) =>
      new Prisma.PrismaClientKnownRequestError('failed', {
        code,
        clientVersion: 'test',
      });

    table.create.mockRejectedValueOnce(databaseError('P2002'));
    await expect(service.create(admin, input)).rejects.toMatchObject({
      status: 409,
      response: { code: 'EMAIL_TAKEN' },
    });

    const unreachable = databaseError('P1001');
    table.create.mockRejectedValueOnce(unreachable);
    await expect(service.create(admin, input)).rejects.toBe(unreachable);
  });

  it('returns the date of birth as a plain date', async () => {
    table.findUnique.mockResolvedValueOnce(stored);

    await expect(service.get('patient-1')).resolves.toMatchObject({
      dob: '1990-02-28',
    });
  });
});
