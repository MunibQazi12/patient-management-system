import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';

import type {
  PatientDto,
  PatientPageDto,
} from '../src/patients/dto/patient.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, resetDatabase } from './helpers.js';

const ana = {
  firstName: 'Ana',
  lastName: 'Lopez',
  email: 'ana@test.dev',
  phoneNumber: '+12025550100',
  dob: '1990-02-28',
};

describe('Patients', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;

  const as = (token: string) => {
    const agent = request.agent(app.getHttpServer());
    return agent.auth(token, { type: 'bearer' });
  };
  const create = async (input: Partial<typeof ana> = {}) => {
    const response = await as(adminToken)
      .post('/patients')
      .send({ ...ana, ...input })
      .expect(201);
    return response.body as PatientDto;
  };
  const list = async (query: Record<string, string | number> = {}) => {
    const response = await as(userToken)
      .get('/patients')
      .query(query)
      .expect(200);
    return response.body as PatientPageDto;
  };
  const lastNames = (page: PatientPageDto) => page.data.map((p) => p.lastName);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    const [admin, user] = await resetDatabase(prisma);
    const jwt = app.get(JwtService);
    adminToken = jwt.sign({ sub: admin?.id });
    userToken = jwt.sign({ sub: user?.id });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('permissions', () => {
    it('answers 401 without a login', async () => {
      await request(app.getHttpServer()).get('/patients').expect(401);
    });

    it('lets a user read but not create, change or delete', async () => {
      const patient = await create();
      const path = `/patients/${patient.id}`;

      await as(userToken).get(path).expect(200, patient);
      await as(userToken).post('/patients').send(ana).expect(403);
      await as(userToken).put(path).send(patient).expect(403);
      await as(userToken).delete(path).expect(403);

      await as(userToken).get(path).expect(200, patient);
    });
  });

  describe('create', () => {
    it('cleans up the input and returns only public fields', async () => {
      const patient = await create({
        firstName: '  Ana ',
        email: 'Ana@Test.dev',
        phoneNumber: '+1 (202) 555-0100',
      });

      expect(patient).toEqual({
        ...ana,
        id: expect.any(String) as string,
        version: 1,
        createdAt: expect.any(String) as string,
        updatedAt: expect.any(String) as string,
      });
    });

    it.each([
      ['a blank name', { firstName: '   ' }],
      ['a null character', { lastName: 'Lo\u0000pez' }],
      ['a bad email', { email: 'ana' }],
      ['a phone number without its country', { phoneNumber: '020 7946 0000' }],
      ['an impossible date', { dob: '1990-02-30' }],
      ['a missing field', { dob: undefined }],
    ])('answers 400 to %s', async (_, input) => {
      await as(adminToken)
        .post('/patients')
        .send({ ...ana, ...input })
        .expect(400);
    });

    it('allows one active patient per email, even when requests race', async () => {
      const responses = await Promise.all(
        [1, 2, 3].map(() => as(adminToken).post('/patients').send(ana)),
      );

      expect(responses.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    });
  });

  describe('update', () => {
    it('accepts the whole patient back and raises its version', async () => {
      const patient = await create();
      const response = await as(adminToken)
        .put(`/patients/${patient.id}`)
        .send({ ...patient, lastName: 'Lopez-Diaz' })
        .expect(200);

      expect(response.body).toMatchObject({
        id: patient.id,
        lastName: 'Lopez-Diaz',
        version: 2,
      });
    });

    it('refuses an edit based on old data, keeping the first one', async () => {
      const patient = await create();
      const put = (lastName: string) =>
        as(adminToken)
          .put(`/patients/${patient.id}`)
          .send({ ...patient, lastName });

      await put('First').expect(200);
      const second = await put('Second').expect(409);

      expect(second.body).toMatchObject({ code: 'PATIENT_CHANGED' });
      expect(lastNames(await list())).toEqual(['First']);
    });

    it('answers 400 to a version too large for the database', async () => {
      const patient = await create();
      await as(adminToken)
        .put(`/patients/${patient.id}`)
        .send({ ...patient, version: 99_999_999_999 })
        .expect(400);
    });

    it("answers 409 to another patient's email", async () => {
      await create();
      const other = await create({ email: 'other@test.dev' });
      const response = await as(adminToken)
        .put(`/patients/${other.id}`)
        .send({ ...other, email: ana.email })
        .expect(409);

      expect(response.body).toMatchObject({ code: 'EMAIL_TAKEN' });
    });
  });

  describe('delete', () => {
    it('hides the patient everywhere, keeps the row and frees the email', async () => {
      const patient = await create();
      const path = `/patients/${patient.id}`;

      const remove = () =>
        as(adminToken).delete(path).query({ version: patient.version });

      await remove().expect(200, { ok: true });

      await as(adminToken).get(path).expect(404);
      await as(adminToken).put(path).send(patient).expect(404);
      await remove().expect(404);
      expect(await list()).toMatchObject({ data: [], total: 0 });

      const row = await prisma.patient.findUniqueOrThrow({
        where: { id: patient.id },
        include: { deletedBy: true },
      });
      expect(row.deletedBy?.email).toBe('admin@test.dev');
      await create();
    });

    it('refuses to delete a patient that changed since it was opened', async () => {
      const patient = await create();
      const path = `/patients/${patient.id}`;
      await as(adminToken)
        .put(path)
        .send({ ...patient, lastName: 'Lopez-Diaz' })
        .expect(200);

      const refused = await as(adminToken)
        .delete(path)
        .query({ version: patient.version })
        .expect(409);
      expect(refused.body).toMatchObject({ code: 'PATIENT_CHANGED' });
      expect(lastNames(await list())).toEqual(['Lopez-Diaz']);

      await as(adminToken).delete(path).query({ version: 2 }).expect(200);
    });

    it('answers 400 to a delete without a version', async () => {
      const patient = await create();
      await as(adminToken).delete(`/patients/${patient.id}`).expect(400);
      expect(await list()).toMatchObject({ total: 1 });
    });
  });

  describe('list', () => {
    it('shows the newest patients first by default', async () => {
      for (const [i, lastName] of ['First', 'Third', 'Second'].entries()) {
        const { id } = await create({
          lastName,
          email: `p${String(i)}@test.dev`,
        });
        const day = { First: 1, Second: 2, Third: 3 }[lastName];
        await prisma.patient.update({
          where: { id },
          data: { createdAt: new Date(`2026-01-0${String(day)}`) },
        });
      }

      expect(lastNames(await list())).toEqual(['Third', 'Second', 'First']);
    });

    it('sorts names alphabetically, whatever their case or accents', async () => {
      for (const [i, lastName] of ['Zhang', 'de Souza', 'Ångström'].entries()) {
        await create({ lastName, email: `p${String(i)}@test.dev` });
      }

      const sorted = async (sortOrder: string) =>
        lastNames(await list({ sortBy: 'lastName', sortOrder }));
      expect(await sorted('asc')).toEqual(['Ångström', 'de Souza', 'Zhang']);
      expect(await sorted('desc')).toEqual(['Zhang', 'de Souza', 'Ångström']);
    });

    it('shows each patient once across pages when names are equal', async () => {
      for (let i = 0; i < 5; i++) {
        await create({ email: `p${String(i)}@test.dev` });
      }
      const pages = await Promise.all(
        [1, 2, 3, 4].map((page) =>
          list({ page, limit: 2, sortBy: 'lastName' }),
        ),
      );

      expect(pages.map((p) => p.data.length)).toEqual([2, 2, 1, 0]);
      expect(pages[0]).toMatchObject({ page: 1, limit: 2, total: 5 });
      const ids = pages.flatMap((p) => p.data.map((patient) => patient.id));
      expect(new Set(ids).size).toBe(5);
    });

    it('searches names, email and phone, treating symbols literally', async () => {
      await create();
      await create({
        firstName: 'Ben',
        lastName: 'Okafor',
        email: 'ben_o@test.dev',
        phoneNumber: '+442079460000',
      });
      const found = async (search: string) => lastNames(await list({ search }));

      expect(await found('ana LOP')).toEqual(['Lopez']);
      expect(await found('ana okafor')).toEqual([]);
      expect(await found('(202) 555-0100')).toEqual(['Lopez']);
      expect(await found('020 7946')).toEqual(['Okafor']);
      expect(await found('_')).toEqual(['Okafor']);
      expect(await found('%')).toEqual([]);
    });

    it.each([
      { limit: 101 },
      { page: 0 },
      { page: 'two' },
      { sortBy: 'passwordHash' },
      { sortOrder: 'sideways' },
    ])('answers 400 to %o', async (query) => {
      await as(userToken).get('/patients').query(query).expect(400);
    });
  });

  it('answers 400 to an id that is not a UUID', async () => {
    await as(userToken).get('/patients/1').expect(400);
  });
});
