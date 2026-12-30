import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcrypt';

import { PrismaClient } from '../src/generated/prisma/client.js';

// The demo passwords are public, so don't create an admin on a remote database
// by accident.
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

// Invented people. The list lengths differ so that the pairings vary.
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

  if ((await prisma.patient.count()) === 0) {
    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: 'admin@example.com' },
    });
    await prisma.patient.createMany({
      data: Array.from({ length: 48 }, (_, i) => {
        const firstName = firstNames[i % firstNames.length] ?? '';
        const lastName = lastNames[(i * 5) % lastNames.length] ?? '';
        return {
          firstName,
          lastName,
          email: `patient${String(i + 1)}@example.com`,
          phoneNumber: `+120255501${String(i).padStart(2, '0')}`,
          dob: new Date(Date.UTC(1940 + ((i * 7) % 80), i % 12, 1 + (i % 28))),
          createdById: admin.id,
          updatedById: admin.id,
        };
      }),
    });
  }
} finally {
  await prisma.$disconnect();
}
