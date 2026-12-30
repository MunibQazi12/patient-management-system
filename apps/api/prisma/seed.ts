import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcrypt';

import { PrismaClient } from '../src/generated/prisma/client.js';

const { hostname } = new URL(process.env.DATABASE_URL ?? '');
if (
  !['localhost', '127.0.0.1'].includes(hostname) &&
  process.env.ALLOW_DEMO_SEED !== 'true'
) {
  throw new Error(
    `Refusing to create demo accounts on ${hostname}. Set ALLOW_DEMO_SEED=true if you mean to`,
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const accounts = [
  { email: 'admin@example.com', password: 'admin-demo-123', role: 'admin' },
  { email: 'user@example.com', password: 'user-demo-123', role: 'user' },
] as const;

const DEMO_PATIENT_COUNT = 248;

const firstNames = [
  'Amara',
  'Ben',
  'Chloé',
  'Dmitri',
  'Elena',
  'Farid',
  'Grace',
  'Hiro',
  'Ines',
  'Jonas',
  'Kavya',
  'Liam',
  'Mei',
];
const lastNames = [
  'Okafor',
  'Schmidt',
  'de Souza',
  "O'Brien",
  'Tanaka',
  'Haddad',
  'Novak',
  'Patel',
  'Zhang',
  'Ångström',
  'Garcia',
];

try {
  for (const { email, password, role } of accounts) {
    const passwordHash = await hash(password, 12);
    await prisma.user.upsert({
      where: { email },
      create: { email, role, passwordHash },
      update: { role, passwordHash },
    });
  }

  const admin = await prisma.user.findUniqueOrThrow({
    where: { email: 'admin@example.com' },
  });
  const demoPatients = Array.from({ length: DEMO_PATIENT_COUNT }, (_, i) => ({
    firstName: firstNames[i % firstNames.length] ?? '',
    lastName: lastNames[(i * 5) % lastNames.length] ?? '',
    email: `patient${String(i + 1)}@example.com`,
    phoneNumber: `+120255501${String(i % 100).padStart(2, '0')}`,
    dob: new Date(Date.UTC(1940 + ((i * 7) % 80), i % 12, 1 + (i % 28))),
    createdById: admin.id,
    updatedById: admin.id,
  }));
  const alreadyAdded = await prisma.patient.findMany({
    where: { email: { in: demoPatients.map(({ email }) => email) } },
    select: { email: true },
  });
  const addedEmails = new Set(alreadyAdded.map(({ email }) => email));
  await prisma.patient.createMany({
    data: demoPatients.filter(({ email }) => !addedEmails.has(email)),
  });
} finally {
  await prisma.$disconnect();
}
