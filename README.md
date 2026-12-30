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

Open <http://localhost:3000> and log in with a demo account. The live demo uses the same ones.

| Role      | Email               | Password         |
| --------- | ------------------- | ---------------- |
| Admin     | `admin@example.com` | `admin-demo-123` |
| View only | `user@example.com`  | `user-demo-123`  |

**Some requests fail on purpose.** The brief asks for random delays and failures. To turn them off, set `CHAOS_FAILURE_RATE=0` and `CHAOS_MAX_DELAY_MS=0` in `.env` and restart.

**With Docker only:** after copying `.env`, run `docker compose up --build`. Stop `pnpm dev` first, because both use port 3000, or set `WEB_PORT` in `.env`. Use Chrome or Firefox, because Safari may refuse the secure login cookie on `localhost`.

### Settings

`.env.example` has working local values for all of these.

| Variable                                                             | What it is for                                       |
| -------------------------------------------------------------------- | ---------------------------------------------------- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | The database in Docker                               |
| `DATABASE_URL`, `TEST_DATABASE_URL`                                  | The app's database, and one that the API tests clear |
| `JWT_SECRET`, `JWT_TTL_SECONDS`                                      | Signing logins, and how long they last               |
| `CHAOS_FAILURE_RATE`                                                 | Share of patient requests that fail, from 0 to 1     |
| `CHAOS_MAX_DELAY_MS`                                                 | Longest random delay for each patient request        |

The web app reads one setting, `API_URL`, which defaults to `http://localhost:4000`.

### Tests

Run `pnpm test` with the database up. It runs the API unit tests, the API tests against a real PostgreSQL database, and the web tests. The other checks are `pnpm lint`, `pnpm typecheck` and `pnpm build`.

## How it works

```
Browser ──► Next.js server ──► NestJS API ──► PostgreSQL
        cookie             bearer token
```

The login token stays in a cookie that page scripts can't read. The Next.js server adds it to each API request.

```
apps/api/prisma         tables, migrations and demo data
apps/api/src/auth       login, token check and role check
apps/api/src/patients   patient routes, rules and search
apps/api/src/chaos      simulated delays and failures
apps/web/src/app        pages, and the routes that call the API
apps/web/src/patients   list, details, form and undo
```

| Method and path        | Who    | Success                            |
| ---------------------- | ------ | ---------------------------------- |
| `POST /auth/login`     | Anyone | `{ token, user: { email, role } }` |
| `GET /patients`        | Both   | `{ data, page, limit, total }`     |
| `GET /patients/:id`    | Both   | Patient                            |
| `POST /patients`       | Admin  | Patient                            |
| `PUT /patients/:id`    | Admin  | Patient                            |
| `DELETE /patients/:id` | Admin  | `{ ok: true }`                     |

The list accepts `search`, `page`, `limit`, `sortBy` and `sortOrder`. An edit must send the `version` it was based on, and a delete sends it as `?version=`.

## Main decisions

- **The role is read from the database on every request**, so a role change works at once. It costs one small query.
- **Two people can't overwrite each other's work.** Each edit and delete checks the `version`. If someone else changed the patient first, the second person gets a 409.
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
- Login attempts are counted in memory, so the limit doesn't work across several API servers.
- Search reads every patient, and very deep pages are slow in a very large table.
- The total and the rows come from two queries, so the total can be briefly wrong.
- If the login expires during a save, the typed text is lost.

## What I would add next

1. Browser tests in the repository.
2. A history of every change to a patient, saved in the same transaction as the change.
3. A shared store such as Redis for login limits and cancelled tokens.

## Hosting

The live demo runs on Railway as a database, a private API and a public web app, built from the two Dockerfiles. Each deploy runs the migrations and the seed.

For real patient data, use HTTPS, set a new `JWT_SECRET` and don't run the seed, because it creates the demo accounts.
