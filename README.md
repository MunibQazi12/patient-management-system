# Patients Management System

A small app for managing patient records. Admins can add, edit and delete patients. Other users can only view them.

**Live demo:** https://web-production-604cd676.up.railway.app

- **Web:** Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query
- **API:** NestJS 12, TypeScript, Prisma 7
- **Database:** PostgreSQL 17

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

Open <http://localhost:3000>. The API runs on <http://localhost:4000>, and `GET /health` shows that it is up.

| Demo account | Email               |
| ------------ | ------------------- |
| Admin        | `admin@example.com` |
| View only    | `user@example.com`  |

The local passwords are set in `apps/api/prisma/seed.ts`.

**You will see occasional errors. This is on purpose.** The brief asks for random delays and failures, so one in ten patient requests fails and each waits up to 0.8 seconds. To turn this off, set `CHAOS_FAILURE_RATE=0` and `CHAOS_MAX_DELAY_MS=0` in `.env` and restart.

### Run everything in Docker

This needs only Docker, not Node.js or pnpm. Stop `pnpm dev` first, because both use port 3000.

```bash
cp .env.example .env
docker compose up --build
```

Skip the first command if you already have a `.env`. Open <http://localhost:3000>. Compose starts the database, applies the migrations, adds the demo data, and then starts the API and the web app. If port 3000 is taken, set `WEB_PORT` in `.env`.

Only the web app and the database can be reached from your computer. The API has no open port, because only the web server needs it. Safari may refuse the login cookie here, because it is marked secure and the address isn't HTTPS. Use Chrome or Firefox.

### Settings

All settings for the API and database are in `.env`, with notes in `.env.example`. The API checks them when it starts and stops with a clear message if one is wrong. The web app has one setting, `API_URL`. It defaults to `http://localhost:4000`; to change it, copy `apps/web/.env.example` to `apps/web/.env`.

If port 5436 is taken, change `POSTGRES_PORT` and the port in both database URLs.

### Commands

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `pnpm test`         | All API and web tests. Needs `pnpm db:up` |
| `pnpm lint`         | ESLint                                    |
| `pnpm typecheck`    | TypeScript in strict mode                 |
| `pnpm format:check` | Prettier                                  |
| `pnpm build`        | Production builds                         |
| `pnpm db:down`      | Stops the database and keeps its data     |

The API tests use a separate database, `patients_test`, and delete its rows.

## How it fits together

```
Browser ──► Next.js server ──► NestJS API ──► PostgreSQL
        cookie             bearer token
```

The browser never sees the login token. The Next.js server keeps it in a cookie that page scripts can't read, and adds it to each request it passes to the API.

```
apps/api/src
  auth/       login, token check, role check
  patients/   controller, service, input rules, search
  users/      account lookups
  chaos/      simulated delays and failures
  common/     errors, request log, phone numbers
  config/     settings check at startup
apps/web/src
  app/        pages, and the routes that call the API
  patients/   list, details, form, and changes with undo
  components/ shared building blocks
  lib/        session, API calls, errors
```

## API

| Method and path        | Who    | Success                            |
| ---------------------- | ------ | ---------------------------------- |
| `POST /auth/login`     | Anyone | `{ token, user: { email, role } }` |
| `GET /patients`        | Both   | `{ data, page, limit, total }`     |
| `GET /patients/:id`    | Both   | Patient                            |
| `POST /patients`       | Admin  | Patient                            |
| `PUT /patients/:id`    | Admin  | Patient                            |
| `DELETE /patients/:id` | Admin  | `{ ok: true }`                     |

`GET /patients` accepts `search`, `page`, `limit` (up to 100), `sortBy` (`firstName`, `lastName`, `email`, `dob`, `createdAt`) and `sortOrder` (`asc`, `desc`). By default, the newest patients come first.

`PUT` replaces the whole record and must include the `version` you last read.

Every error has the same shape:

```json
{
  "statusCode": 409,
  "code": "EMAIL_TAKEN",
  "message": "Another patient already uses this email",
  "requestId": "…"
}
```

Validation errors also have `fields`. The `requestId` matches the request's line in the API log.

| Status | Meaning                                                       |
| ------ | ------------------------------------------------------------- |
| 400    | Input is not valid                                            |
| 401    | Not logged in, or the login has expired                       |
| 403    | Logged in, but this role can't do it                          |
| 404    | No such patient                                               |
| 409    | The email is taken, or someone else changed the patient first |
| 429    | Too many login attempts                                       |
| 503    | The database can't be reached, or a simulated failure         |

## Decisions and why

### Login and roles

- **The role comes from the database on every request**, not from the token. Changing a role or removing an account works at once. The cost is one lookup by primary key per request.
- **Every route needs a login unless it is marked public.** Forgetting a marker locks a route instead of opening it.
- **Roles are checked twice:** by a guard on the route and again in the service before it writes. A new route or job that calls the service can't skip the rule.
- **Login gives the same answer for a wrong password and an unknown email**, and does the same amount of password work, so it doesn't reveal who has an account.
- **Ten login attempts a minute for each email.** Counting by IP address would not work, because every login reaches the API from the Next.js server.

### Data

- **Deleting hides a patient instead of erasing the row.** Medical records usually have to be kept. The row stores who deleted it and when. The email can then be used again, because the unique index only covers patients that aren't deleted.
- **Two people editing one patient can't overwrite each other.** Each save checks the `version` in the same `UPDATE` that writes, so no transaction or lock is needed. The second person gets a 409 and can load the latest details.
- **The database enforces the important rules too:** unique emails, lower-case emails, the phone format, and links to the user who made each change.
- **Pages use `OFFSET`.** It gives page numbers and a total, and is simple to change. Every sort ends with `id`, so rows with the same name never move between pages. Very deep pages in a very large table would be slow; paging from the last row seen would fix that.
- **Each sort except email has its own index**, covering only patients that aren't deleted. Email uses its unique index.
- **Date of birth is a plain date.** It has no time zone, so it can't move by a day.
- **Phone numbers are saved in one international format** and must include the country code. The API never guesses the country.
- **Names sort by language rules**, so "Ångström" and "de Souza" appear where people expect them.

### Failures

- **Simulated failures happen before any work starts.** A failed save has never been half done, so trying again is safe.
- **The web app retries failed reads twice, but never repeats a save by itself.** If a real connection drops, a save may have worked, and only the user should decide to send it again.
- **Changes show at once.** Saves still in progress are drawn on top of the server's data and never mixed into it. If one fails, that layer is removed and the real row is back. The form reopens with what the user typed.
- **Logs hold no patient data.** Each line has the path, status, time taken and user ID, but no search text or request body.

### Screens

- **Page, page size and sort order are in the address, so a refresh keeps them. The search text is not**, because it is often a patient's name or phone number and addresses are saved in browser history.
- **Colours, type sizes and corners are named tokens** in `globals.css`. Components use names such as `primary` and `destructive`, not raw colours.
- **The theme can be Light, Dark or Default**, which follows the device. The choice is saved in local storage as `themePatientManagement` and applied before the page first appears, so it never flashes the wrong colours.
- **On small screens the table scrolls sideways** and keeps every column.
- **The form's code loads only when it is opened**, because its phone number rules are large.

## Tests

- **API unit tests:** login, roles, settings, search, phone numbers, dates, errors and simulated failures.
- **API integration tests:** real HTTP requests against a real PostgreSQL database, including 401, 403, conflicts, search, sorting and paging.
- **Web tests:** the list, form and details page together, with only the network replaced. They cover undo after a failed save or delete, edit conflicts, double clicks, themes and view-only users.

Simulated failures are off in the tests, so results don't depend on chance.

## What I left out

I chose a smaller scope and finished it, instead of starting everything.

- **Browser tests in the repository.** The web tests run in a simulated browser.
- **Managing users, signing up and resetting passwords.** The two accounts come from the seed.
- **A full change history.** The database keeps who created, last changed and deleted each patient, but not the earlier values. The screens don't show who.

## Known limits

- **Logging out clears the cookie but doesn't cancel the token.** A copied token works until it expires, after one hour by default.
- **Login attempts are counted in memory.** Running several API servers would need a shared store such as Redis. Someone could also use up another person's attempts and block their login for a minute.
- **Search has no index.** It looks for text anywhere in a field, so it reads every patient. A PostgreSQL trigram index would fix this for a large table.
- **The total and the rows come from two queries.** If someone adds a patient between them, the total can be off by one until the next load.
- **Deleting doesn't check the version.** An admin can delete a patient that someone else has just edited.
- **An expired login during a save loses the typed text.**
- **A refresh clears the search**, for the privacy reason above.
- **The form refuses a few unusual emails that the API accepts.**
- **Request size has no limit in the web server.** Set one in the hosting layer.

## Host it on Railway

One Railway project holds all three parts. The API stays private, as it does in Docker.

1. Create an empty project and add a PostgreSQL database. Keep its name, `Postgres`.
2. Add this repository as a service named `api`. Leave its root directory empty and set these variables:

   | Variable                  | Value                                  |
   | ------------------------- | -------------------------------------- |
   | `RAILWAY_DOCKERFILE_PATH` | `apps/api/Dockerfile`                  |
   | `DATABASE_URL`            | `${{Postgres.DATABASE_URL}}`           |
   | `JWT_SECRET`              | A new value: `openssl rand -base64 48` |
   | `PORT`                    | `4000`                                 |
   | `CHAOS_FAILURE_RATE`      | `0.1`                                  |
   | `CHAOS_MAX_DELAY_MS`      | `800`                                  |
   | `ALLOW_DEMO_SEED`         | `true`, only for a public demo         |

   Set the pre-deploy command to `sh -c "prisma migrate deploy && prisma db seed"` and the health check path to `/health`.

3. Add the same repository again as a service named `web`, with these variables:

   | Variable                  | Value                                         |
   | ------------------------- | --------------------------------------------- |
   | `RAILWAY_DOCKERFILE_PATH` | `apps/web/Dockerfile`                         |
   | `API_URL`                 | `http://${{api.RAILWAY_PRIVATE_DOMAIN}}:4000` |
   | `PORT`                    | `3000`                                        |

   Set the health check path to `/login` and generate a public domain for port 3000.

## Before putting it online

- Set a new `JWT_SECRET`. With `NODE_ENV=production`, the API refuses to start with the example one.
- Use HTTPS. The login cookie is only sent over a secure connection in production.
- Don't load the demo accounts. The seed refuses any database that isn't local unless `ALLOW_DEMO_SEED=true` is set.
