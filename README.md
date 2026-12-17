# Lendbook

A private, personal ledger of everything you have lent out. Record the item, the borrower and the due date, then see at a glance what is active, due soon, overdue or returned.

> Built for the Frigga Cloud Software Developer Intern assessment (MERN stack, 72-hour window).

## The problem

People lend books, gadgets, clothes and money to friends and then forget who has what and when it was due. Chat messages and memory do not scale, and awkward reminders damage friendships. Lendbook keeps one clear record per user.

## Features

- **Accounts:** register, log in, log out, edit profile, change password.
- **Borrowers:** create, search, paginate, edit and delete. Deleting is blocked while the borrower still holds an active loan.
- **Loans:** create, edit, mark as returned, delete. List with status filter (Active / Overdue / Returned), item search and pagination (10 per page).
- **Dashboard:** counts of active, overdue and returned loans, plus everything due in the next 7 days.
- **Derived overdue:** a loan is overdue when `status = ACTIVE` and `dueOn` is before the start of today. Nothing is stored and no cron job is needed.
- **UX:** skeleton loaders, toast notifications, empty and error states, responsive sidebar/drawer, keyboard-accessible dialogs.

**Deliberately out of scope:** email/SMS reminders, file uploads, multi-user sharing, OAuth, real-time updates, Redis, microservices.

## Tech stack

| Layer | Choice |
| --- | --- |
| Database | MongoDB 7 (Docker, auth enabled, least-privilege app user) |
| API | Node.js 20+, Express 4, Mongoose 8 |
| Validation | Zod (strict schemas, one per route) |
| Security | helmet, CORS allow-list, express-rate-limit, bcryptjs, jsonwebtoken (httpOnly cookie) |
| Logging | pino + pino-http |
| Backend tests | Jest + Supertest |
| Frontend | React 19, React Router (framework mode), TanStack Query, React Hook Form + Zod, Axios, react-hot-toast, lucide-react |
| Styling | Tailwind CSS v4 with CSS design tokens |
| Frontend tests | Vitest + React Testing Library |

## Architecture

```
┌────────────────────────────── Browser ──────────────────────────────┐
│  React app                                                           │
│  Routes → Feature components → UI components                         │
│  TanStack Query (cache, loading, errors) → Axios client              │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ HTTPS / JSON (httpOnly cookie, SameSite=Strict)
┌───────────────────────────────▼──────────────────────────────────────┐
│  Express API                                                          │
│  helmet → cors → rate limit → body limit → sanitize → request logging │
│  routes → [authenticate] → [validate] → controller                    │
│  controller → service (business rules) → repository → Mongoose model  │
│  errorHandler (the single place that shapes every error response)     │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ authenticated connection (app user)
┌───────────────────────────────▼──────────────────────────────────────┐
│  MongoDB 7 (Docker, named volume, bound to 127.0.0.1)                 │
│  Databases: lendbook (dev) · lendbook_test (tests)                    │
└──────────────────────────────────────────────────────────────────────┘
```

**Layers and responsibilities (SOLID):** routes route, controllers handle HTTP only, services hold business rules, repositories talk to the database, models define schemas. Services receive their repositories through constructors (`container.js` wires them), so unit tests inject fakes and need no database. All errors extend `AppError` and are shaped in one place.

**Response format:** `{ "data": …, "meta"?: { page, limit, total, totalPages } }` or `{ "error": { code, message, details? } }`.

## Project structure

```
.
├── backend/
│   ├── src/
│   │   ├── config/         env.js (Zod-validated, fail fast) · db.js
│   │   ├── models/         User · Borrower · Loan
│   │   ├── repositories/   every query is scoped by userId
│   │   ├── services/       auth · user · borrower · loan · dashboard
│   │   ├── controllers/    HTTP only
│   │   ├── routes/         one router per resource
│   │   ├── validators/     Zod schemas for body / query / params
│   │   ├── middlewares/    authenticate · validate · sanitize · rateLimiters · errorHandler · notFound
│   │   ├── utils/          AppError · asyncHandler · pagination · escapeRegex · password · token · …
│   │   ├── container.js    dependency wiring
│   │   ├── app.js          builds the Express app (no listen, so tests can import it)
│   │   └── server.js       connects DB, listens, graceful shutdown
│   └── tests/              helpers · unit · integration
├── frontend/
│   └── app/
│       ├── routes/         pages + route layouts
│       ├── features/       auth · borrowers · loans (API, hooks, forms)
│       ├── components/     ui.tsx (shared components) · layout/
│       ├── lib/            apiClient · queryClient · notify · pagination
│       ├── hooks/ utils/   useDebounce · date helpers
│       └── styles/         design tokens
├── docker/mongo-init.sh    MongoDB initialization hook (currently empty)
├── docker-compose.yml      MongoDB 7
├── .env.example            documented environment variables
└── plan.md                 original project plan
```

## Getting started

### Prerequisites

- Node.js 20 or newer
- Docker (for MongoDB)

### 1. Configure the environment

```bash
cp .env.example .env
```

Create a local `.env` file and configure the required variables with your own credentials:

- `MONGO_ROOT_PASSWORD`, `MONGO_APP_PASSWORD` – strong, unique passwords.
- `MONGODB_URI` – must use the same app user and password. URL-encode special characters in the password (`@` → `%40`, `:` → `%3A`, `/` → `%2F`).
- `JWT_SECRET` – at least 32 random characters:
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

The `.env` file is git-ignored. Never commit real credentials. Review `.env.example` and ensure it contains placeholders only before sharing or publishing it.

### 2. Start MongoDB

```bash
docker compose up -d
docker compose ps        # wait until the container is "healthy"
```

**Provisioning is currently incomplete:** `docker/mongo-init.sh` is empty, so Compose does not create the application user or grant it roles. Configure the application user through an authenticated MongoDB administrator workflow before running the API or integration tests. MongoDB initialization hooks only run when initializing a fresh data directory. Do not remove an existing volume to retry initialization.

### 3. Run the backend

```bash
cd backend
npm install
npm run dev              # http://localhost:4000  (health check: /health)
```

### 4. Run the frontend

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

The frontend defaults to `http://localhost:4000/api/v1`. To use another API URL, set `VITE_API_URL` in the frontend environment before starting the dev server. Open the URL printed by Vite to use Lendbook.

## Running tests and checks

```bash
# Backend (integration tests need the MongoDB container running)
cd backend
npm test                 # unit + integration (Jest + Supertest)
npm run test:coverage
npm run lint
npm run format:check

# Frontend
cd frontend
npm test                 # Vitest + React Testing Library
npm run typecheck
npm run build
```

Integration tests select `lendbook_test` and clear its collections between tests. They require a MongoDB application user that can access this database. The test suite has not yet passed end-to-end in this environment because MongoDB authentication failed.

## API overview

Base path `/api/v1`. Everything except register, login and logout requires the auth cookie. List endpoints accept `page` (default 1) and `limit` (default 10, max 50).

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` (no prefix) | Liveness and database ping |
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Log in (sets httpOnly cookie) |
| POST | `/auth/logout` | Clear cookie (idempotent) |
| GET | `/auth/me` | Current user |
| PATCH | `/users/me` | Update name |
| PATCH | `/users/me/password` | Change password |
| GET / POST | `/borrowers` | List (`q` search) / create |
| GET / PATCH / DELETE | `/borrowers/:id` | Read / update / delete |
| GET / POST | `/loans` | List (`status`, `q`, `borrowerId`) / create |
| GET / PATCH / DELETE | `/loans/:id` | Read / update / delete |
| POST | `/loans/:id/return` | Mark as returned |
| GET | `/dashboard` | Counts and due-in-7-days list |

**Conventions**

- Loan dates are accepted as date strings and normalized by the API to JavaScript dates.
- Accessing another user's record is intended to return `404`, rather than disclose whether another user's ID exists.

## Security summary

| Area | Control |
| --- | --- |
| Authentication | JWT (2 h, HS256) in an httpOnly, SameSite=Strict cookie (Secure in production). Never in localStorage. |
| Authorisation | `userId` comes only from the verified token; every repository query is scoped by it. |
| Passwords | bcrypt cost 12, minimum 8 characters with a letter and a number, never logged or returned. |
| Brute force | Global rate limit, stricter limit on `/auth`, and a 15-minute account lock after 5 failed logins. Unknown email and wrong password use the same error message. |
| Injection | Strict Zod schemas, `$`/`.` key rejection, Mongoose `sanitizeFilter` + `strictQuery`, regex-escaped search. |
| Input limits | 10 KB JSON body limit, maximum lengths in Zod and Mongoose. |
| Headers / CORS | helmet, configured-origin CORS with credentials, and `x-powered-by` disabled. |
| Secrets | `.env` is git-ignored and backend environment is validated at startup. Check `.env.example` contains placeholders only before sharing it. |
| Errors and logs | Central error handler and structured request logging. |
| Database | MongoDB auth is enabled and bound to localhost. The application user and its `readWrite` roles still require provisioning; the checked-in initialization script is empty. |
| Client | Authentication uses an HTTP-only cookie; frontend query cache holds the current user's data. |

## Known limitations

- No email/SMS reminders and no sharing between users; data is single-user.
- JWT without refresh-token rotation; logging out clears the cookie but does not revoke the token server-side before it expires.
- Rate limits are per API instance (in-memory store).
- Deleting a borrower who only has returned loans keeps those loans; they are shown as "Deleted borrower".
- No CI pipeline yet.
- Dependency audits should be run before deployment; findings need review before upgrading packages.

## What I would build next

Email reminders for upcoming due dates, a CI workflow (lint, tests, audit), refresh-token rotation, per-user data export, and an end-to-end test suite (Playwright).

## Screenshots / demo

_Add screenshots or a 60–90 second screen recording here (login, dashboard, loans table, borrower dialog, mobile drawer)._

## AI development experience (Code0)

CodeZero helped plan and implement the backend foundations, authentication, user-scoped domain APIs, and frontend. I reviewed the implementation through lint, unit/integration tests, typecheck, and production builds. Those checks exposed an unresolved MongoDB application-user authentication problem; the integration tests have not been represented as passing.

## Code0 task log

The outcomes below are based on recorded work and command results; they are not published commit references.

| Phase | Task | Prompt summary | How it helped | What I verified | Outcome |
| --- | --- | --- | --- | --- | --- |
| 1 | Backend foundation | Add the runnable Express foundation and middleware | Created the API shell and initial integration tests | Backend lint passed; tests initially could not start because environment settings were missing | Implemented; initial integration run blocked |
| 2 | Authentication and user management | Add account auth, lockout, and profile endpoints | Added bcrypt/JWT cookie authentication and user services/routes | Backend lint passed; unit auth tests passed; MongoDB-backed tests could not authenticate | Implemented; integration behavior remains unverified |
| 3 | Borrower, loan, and dashboard APIs | Add ownership-safe domain endpoints with pagination and tests | Added repositories, services, routes, and dashboard calculations | Unit tests passed; integration tests failed at MongoDB auth; reported service coverage remained below target | Implemented; integration verification incomplete |
| 4 | Frontend foundation and auth | Build shared UI, responsive shell, authentication, and profile | Replaced the starter screen with app structure and auth flows | Frontend tests, typecheck, and production build passed | Implemented and verified by those checks |
| 5 | Feature screens and QA | Complete borrower, loan, dashboard workflows, and documentation | Connected the frontend workflows and added UI tests | Frontend tests, typecheck, build, and backend lint passed; backend integration tests failed MongoDB authentication | Implemented; database verification and manual browser QA remain outstanding |

## Licence

No licence file has been added yet.
