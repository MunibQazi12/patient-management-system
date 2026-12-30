# Patients Management System

Admins can add, edit and delete patients. Other users can only view them.

**Live demo:** https://web-production-604cd676.up.railway.app

**Built with:** Next.js 16, NestJS 12, PostgreSQL 17, Prisma 7 and TypeScript.

## Run it locally

You need [Node.js](https://nodejs.org) 24.11 or newer, [pnpm](https://pnpm.io/installation) 10 and Docker.

```bash
git clone https://github.com/MunibQazi12/patient-management-system.git
cd patient-management-system
cp .env.example .env
pnpm install
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open <http://localhost:3000> and log in as `admin@example.com` or `user@example.com` (view only). The local passwords are in `apps/api/prisma/seed.ts`.

**Some requests fail on purpose.** The brief asks for random delays and failures. To turn them off, set `CHAOS_FAILURE_RATE=0` and `CHAOS_MAX_DELAY_MS=0` in `.env` and restart.

**With Docker only:** after copying `.env`, run `docker compose up --build`. Stop `pnpm dev` first, because both use port 3000. Use Chrome or Firefox, because Safari may refuse the secure login cookie on `localhost`.

**Checks:** `pnpm test` (needs `pnpm db:up`), `pnpm lint`, `pnpm typecheck` and `pnpm build`.

## How it works

```
Browser ──► Next.js server ──► NestJS API ──► PostgreSQL
        cookie             bearer token
```

The login token stays in a cookie that page scripts can't read. The Next.js server adds it to each API request.

| Method and path        | Who    | Success                            |
| ---------------------- | ------ | ---------------------------------- |
| `POST /auth/login`     | Anyone | `{ token, user: { email, role } }` |
| `GET /patients`        | Both   | `{ data, page, limit, total }`     |
| `GET /patients/:id`    | Both   | Patient                            |
| `POST /patients`       | Admin  | Patient                            |
| `PUT /patients/:id`    | Admin  | Patient                            |
| `DELETE /patients/:id` | Admin  | `{ ok: true }`                     |

The list accepts `search`, `page`, `limit`, `sortBy` and `sortOrder`. An edit must send the `version` it was based on.

## Main decisions

- **The role is read from the database on every request**, so a role change works at once. It costs one small query.
- **Two people can't overwrite each other's edits.** Each save checks the `version`, and the second person gets a 409.
- **Deleting hides a patient** and keeps the row, because medical records usually have to be kept.
- **Pages use `OFFSET`**, which gives page numbers and a total. Every sort ends with `id`, so equal names keep their order.
- **Changes show at once** and are undone if the save fails. The app retries failed reads, but never repeats a save by itself.
- **The search text is not in the address**, because it may be a patient's name.

## Assumptions

- There is one clinic, so everyone who logs in can see every patient.
- Two active patients can't share an email.
- Every phone number includes its country code.

## What I left out, and known limits

- There are no browser tests in the repository, no user management and no full change history.
- Logging out clears the cookie, but a copied token works until it expires, after one hour by default.
- Login attempts are counted in memory, so several API servers would need a shared store.
- Search reads every patient. A large table would need a trigram index.
- The total and the rows come from two queries, so the total can be briefly wrong.
- Deleting doesn't check the `version`.
- If the login expires during a save, the typed text is lost.

## Hosting

The live demo runs on Railway as a database, a private API and a public web app, built from the two Dockerfiles. Each deploy runs the migrations and the seed.

For real patient data, use HTTPS, set a new `JWT_SECRET` and don't run the seed, because it creates the demo accounts.
