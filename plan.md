# Lendbook – MERN Assessment Plan

*Prepared for Durgaprasad Girepunje · Frigga Cloud Software Developer Intern challenge · 72-hour window*

## 1. The Problem and the App

**Problem:** People lend books, gadgets, clothes and money to friends and then forget who has what and when it was due. Chat messages and memory do not scale, and awkward reminders damage friendships.

**Solution – Lendbook:** a private, personal ledger of everything you have lent out. Record the item, the borrower and the due date, then see at a glance what is active, due soon, overdue or returned.

**Why this idea works for the assessment:** it is small enough to finish in 72 hours, yet it exercises everything they grade: auth, relational-style data in MongoDB, validation, pagination, aggregation (dashboard), ownership checks and meaningful tests.

### Core features

- Register, log in, log out, edit profile, change password.
- Borrowers: create, list (paginated), edit, delete (blocked while they hold active loans).
- Loans: create, list (paginated, filter by status, search by item), edit, mark as returned, delete.
- Dashboard: counts of active, overdue and returned loans, plus a list of loans due in the next 7 days.
- Overdue is **derived** (`status = ACTIVE` and `dueOn < today`), so no cron job or background worker is needed.

### Out of scope (deliberately, to avoid over-engineering)

Email or SMS reminders, file uploads, multi-user sharing, OAuth, real-time updates, Redis, microservices.

## 2. Tech Stack

| Layer | Choice | Reason |
| --- | --- | --- |
| Database | MongoDB 7 in Docker (auth enabled) | Required; Docker gives a reproducible, isolated instance |
| ODM | Mongoose | Schemas, indexes, `sanitizeFilter` for injection safety |
| API | Node.js 20 + Express 4 | Required; Express 4 avoids sanitiser incompatibilities seen with v5 |
| Validation | Zod | One schema per route, strict, rejects unknown keys |
| Security | helmet, cors, express-rate-limit, bcryptjs, jsonwebtoken | Standard, audited building blocks |
| Logging | pino + pino-http | Structured logs, no `console.log` |
| Backend tests | Jest + Supertest | Unit and integration QA |
| Frontend | React 18 + Vite | Required; fast dev loop |
| Frontend libs | React Router, TanStack Query, React Hook Form + Zod, Axios, react-hot-toast, lucide-react | Routing, server-state and loading states, forms, toasts, icons |
| Styling | Tailwind CSS with CSS variables (design tokens) | Consistent palette and spacing |
| Frontend tests | Vitest + React Testing Library | A few focused component tests |

## 3. Architecture

```
┌────────────────────────────── Browser ──────────────────────────────┐
│  React SPA (Vite)                                                    │
│  Pages → Feature components → UI components                          │
│  TanStack Query (cache, loading, errors) → Axios client              │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ HTTPS / JSON  (httpOnly cookie, SameSite=Strict)
┌───────────────────────────────▼──────────────────────────────────────┐
│  Express API                                                          │
│  helmet → cors → rate limit → body limit → sanitize → routes          │
│  routes → [authenticate] → [validate] → controller                    │
│  controller → service (business rules) → repository → Mongoose model  │
│  errorHandler (single place that shapes every error response)         │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ authenticated connection (app user, least privilege)
┌───────────────────────────────▼──────────────────────────────────────┐
│  MongoDB 7 (Docker, named volume, bound to 127.0.0.1)                 │
│  DBs: lendbook (dev) · lendbook_test (tests)                          │
└──────────────────────────────────────────────────────────────────────┘
```

### Request workflow (every protected call)

```
Request
  → helmet headers
  → CORS allow-list check
  → rate limiter (global; stricter on /auth)
  → JSON parser (10 kb limit)
  → NoSQL sanitiser (rejects keys starting with $ or containing .)
  → authenticate (verify JWT from cookie, load userId)
  → validate (Zod: body / query / params, strict)
  → controller (HTTP only: read input, call service, send response)
  → service (business rules, e.g. due date >= lent date)
  → repository (every query scoped by userId)
  → MongoDB
  ← standard response { data, meta? }  or  { error: { code, message, details? } }
```

### User workflow

```
Register → Login → Dashboard
   ├─ Borrowers → Add borrower
   ├─ Loans → Add loan (pick borrower, item, due date)
   │            ├─ Mark returned
   │            ├─ Edit / Delete
   │            └─ Filter by status · search by item
   └─ Profile → Edit name · Change password
Logout (bottom of sidebar)
```

## 4. Data Model

**User** – `name`, `email` (unique, lower-cased), `passwordHash` (`select: false`), `failedLoginAttempts`, `lockUntil`, timestamps.

**Borrower** – `userId` (ref, indexed), `name`, `phone?`, `email?`, `notes?`, timestamps. Index: `{ userId: 1, name: 1 }`.

**Loan** – `userId`, `borrowerId` (ref), `itemName`, `category` (BOOK, GADGET, CLOTHING, MONEY, OTHER), `description?`, `lentOn`, `dueOn`, `returnedOn?`, `status` (ACTIVE, RETURNED), timestamps. Indexes: `{ userId: 1, status: 1, dueOn: 1 }` and `{ userId: 1, borrowerId: 1 }`.

**Rules:** `dueOn >= lentOn`; `returnedOn` is set only when status becomes RETURNED; a borrower with ACTIVE loans cannot be deleted (409); a loan can only reference a borrower owned by the same user.

## 5. API Contract

Base path `/api/v1`. All routes except register and login require authentication. List endpoints accept `page` (default 1) and `limit` (default **10**, max 50) and return `meta: { page, limit, total, totalPages }`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness and DB ping (public) |
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Set httpOnly cookie |
| POST | `/auth/logout` | Clear cookie |
| GET | `/auth/me` | Current user |
| PATCH | `/users/me` | Update name |
| PATCH | `/users/me/password` | Change password (needs current password) |
| GET / POST | `/borrowers` | List (search `q`) / create |
| PATCH / DELETE | `/borrowers/:id` | Update / delete |
| GET / POST | `/loans` | List (`status`, `q`, `borrowerId`) / create |
| GET / PATCH / DELETE | `/loans/:id` | Read / update / delete |
| POST | `/loans/:id/return` | Mark as returned |
| GET | `/dashboard` | Counts and due-soon list |

`status` filter accepts ACTIVE, OVERDUE, RETURNED. OVERDUE is translated in the repository to `status: ACTIVE, dueOn < start of today`.

## 6. Security Checklist (applies to every phase)

| Area | Control |
| --- | --- |
| Authentication | JWT (2 h) in an **httpOnly, Secure, SameSite=Strict** cookie; never in localStorage |
| No unauthenticated access | `authenticate` middleware mounted on the router level for all non-auth routes; a test asserts every protected route returns 401 without a cookie |
| Authorisation / IDOR | `userId` comes only from the token. Every repository method requires `userId` in its filter. Accessing another user’s record returns 404 |
| Password hashing | bcrypt, cost 12; min 8 characters with letter and number; never logged or returned |
| Brute force | Global limit 100 req / 15 min; auth limit 10 req / 15 min per IP; account lock for 15 min after 5 failed logins; identical error message for wrong email or password |
| Injection | Zod strict schemas accept only primitives; sanitiser blocks `$` and `.` keys; Mongoose `sanitizeFilter: true` and `strictQuery`; no string-built queries or `$where`; search text is regex-escaped |
| Input limits | Body limit 10 kb; max field lengths in both Zod and Mongoose |
| Headers and CORS | helmet defaults; CORS allow-list of the frontend origin with credentials; `x-powered-by` disabled |
| Secrets | `.env` git-ignored; `.env.example` committed; env validated with Zod at startup (fail fast) |
| Errors | Central handler; no stack traces or internal messages in production; unknown errors become a generic 500 |
| Database | Auth enabled, dedicated least-privilege app user, bound to 127.0.0.1, credentials from env |
| Supply chain | `npm audit` before submission; lockfile committed |

## 7. SOLID Mapping (backend)

- **S** – Routes route, controllers handle HTTP, services hold business rules, repositories talk to the DB, models define schema. No layer does another’s job.
- **O** – New filters or categories are added through schemas and repository query builders without editing controllers.
- **L** – All errors extend `AppError` (`NotFoundError`, `ConflictError`, `UnauthorizedError`, ...) and are handled uniformly.
- **I** – Small focused services (`AuthService`, `LoanService`, `BorrowerService`, `DashboardService`) rather than one big class.
- **D** – Services receive repositories (and config) through constructors; `app.js` composes them. Unit tests inject fakes, so no DB is needed.

## 8. Folder Structure

### Backend

```
backend/
├── src/
│   ├── config/            env.js · db.js · cors.js · logger.js
│   ├── models/            User.js · Borrower.js · Loan.js
│   ├── repositories/      user.repository.js · borrower.repository.js · loan.repository.js
│   ├── services/          auth.service.js · user.service.js · borrower.service.js
│   │                      loan.service.js · dashboard.service.js
│   ├── controllers/       auth · user · borrower · loan · dashboard
│   ├── routes/            index.js · auth.routes.js · user.routes.js · borrower.routes.js
│   │                      loan.routes.js · dashboard.routes.js
│   ├── validators/        auth.schema.js · user.schema.js · borrower.schema.js
│   │                      loan.schema.js · common.schema.js (id, pagination)
│   ├── middlewares/       authenticate.js · validate.js · rateLimiters.js
│   │                      sanitize.js · errorHandler.js · notFound.js
│   ├── utils/             AppError.js · asyncHandler.js · pagination.js
│   │                      password.js · token.js · escapeRegex.js
│   ├── container.js       Wires repositories → services → controllers
│   ├── app.js             Builds the Express app (no listen, so tests can import it)
│   └── server.js          Connects DB, starts server, graceful shutdown
├── tests/
│   ├── helpers/           testDb.js · factories.js · authAgent.js
│   ├── unit/              services · utils · validators
│   └── integration/       auth · users · borrowers · loans · dashboard · security
├── .env.example · .eslintrc · .prettierrc · jest.config.js · package.json
```

### Frontend (component-wise, feature-sliced)

```
frontend/
├── src/
│   ├── app/                 router.jsx · providers.jsx · ProtectedRoute.jsx · GuestRoute.jsx
│   ├── components/
│   │   ├── ui/              Button · Input · Select · Textarea · Modal · ConfirmDialog
│   │   │                    Badge · Card · Table · Pagination · EmptyState · PageHeader
│   │   ├── skeletons/       Skeleton · TableSkeleton · StatCardSkeleton · FormSkeleton
│   │   └── layout/          AppLayout · Sidebar · SidebarItem · SidebarProfile · LogoutButton
│   ├── features/
│   │   ├── auth/            api/ · hooks/ · components/ (LoginForm, RegisterForm) · pages/
│   │   ├── dashboard/       api/ · hooks/ · components/ (StatCard, DueSoonList) · pages/
│   │   ├── loans/           api/ · hooks/ · components/ (LoanTable, LoanForm, LoanFilters,
│   │   │                    LoanStatusBadge, ReturnLoanButton) · pages/
│   │   ├── borrowers/       api/ · hooks/ · components/ (BorrowerTable, BorrowerForm) · pages/
│   │   └── profile/         api/ · hooks/ · components/ (ProfileForm, ChangePasswordForm) · pages/
│   ├── lib/                 apiClient.js (Axios + interceptors) · queryClient.js · notify.js
│   ├── hooks/               useDebounce.js · usePagination.js
│   ├── utils/               formatDate.js · constants.js
│   ├── styles/              tokens.css · index.css
│   └── main.jsx
├── tests/                   component tests
├── index.html · tailwind.config.js · vite.config.js · .env.example
```

Rule: a feature never imports from another feature; shared pieces live in `components/`, `hooks/`, `lib/` or `utils/`.

## 9. UI and Design System

**Page background:** off-white `#FDFCFA` (never pure neon, never dark).

**Brand palette (as supplied)**

| Token | Hex | Use |
| --- | --- | --- |
| `--ink` | `#09251C` | Sidebar background, primary text, headings |
| `--accent` | `#A55704` | Primary buttons, links, active indicator |
| `--sand` | `#F3D2AF` | Hover states, borders, selected rows |
| `--cream` | `#F8EADC` | Cards, table headers, input focus background |

**Soft status shades** (pastel fill with a darker text colour for contrast)

| Meaning | Fill | Text | Used for |
| --- | --- | --- | --- |
| Blue | `#DCE9F7` | `#1F4E79` | Active loan |
| Green | `#DDEEDD` | `#1E5B34` | Returned, success toast |
| Red | `#F6DADA` | `#8A2C2C` | Overdue, error toast, delete |
| Yellow | `#FBF0C9` | `#6B5200` | Due within 3 days, warning |
| Pink | `#F8DDE6` | `#8A2F52` | Category: Clothing |
| Sky blue | `#DDF0FA` | `#1B5A7A` | Category: Gadget, info toast |

**Typography:** default system sans-serif stack (`'Segoe UI', Helvetica, Arial, sans-serif`) in regular weight everywhere. Page titles may use `'Times New Roman', serif`. Italic is allowed only for secondary text such as hints and empty-state captions. No decorative fonts, no bold-heavy layouts.

**Layout**

- No navbar. A fixed left sidebar in `--ink` with cream text.
- Sidebar order: Dashboard, Loans, Borrowers. At the very bottom: **Profile** (avatar initial + name), and **below it Logout**.
- On small screens the sidebar becomes a slide-over drawer opened by a single small floating button (not a navbar).
- Content area: white cards on the off-white background, generous spacing, 8 px radius, subtle shadow.

**Behaviour rules**

- **Toasts** (react-hot-toast, top-right, soft palette): one `notify` helper with success, error, info and warning. Every mutation reports its result; the Axios interceptor turns API errors into toasts; a 401 shows a session-expired toast and redirects to login.
- **Loading:** skeletons only (stat cards, table rows, forms). Buttons show a disabled state with text like *Saving…* instead of spinners.
- **Tables and pagination:** Loans and Borrowers tables use the shared `Pagination` component with **10 rows by default**; page and filters live in the URL query string.
- **Empty and error states:** friendly message plus a primary action.
- **Accessibility:** labels on all inputs, visible focus ring, keyboard-closable modals, contrast of at least 4.5:1.

## 10. MongoDB with Docker

`docker-compose.yml` at the repo root:

```yaml
services:
  mongo:
    image: mongo:7.0
    container_name: lendbook-mongo
    restart: unless-stopped
    command: ["--auth"]
    ports:
      - "127.0.0.1:27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: ${MONGO_ROOT_USER}
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_ROOT_PASSWORD}
      APP_DB_USER: ${MONGO_APP_USER}
      APP_DB_PASSWORD: ${MONGO_APP_PASSWORD}
    volumes:
      - lendbook-data:/data/db
      - ./docker/mongo-init.sh:/docker-entrypoint-initdb.d/mongo-init.sh:ro
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "db.adminCommand('ping')"]
      interval: 10s
      timeout: 5s
      retries: 5
volumes:
  lendbook-data:
```

`docker/mongo-init.sh` creates an app user with only `readWrite` on `lendbook` and `lendbook_test`. Init scripts run only on a fresh volume, so changing credentials later needs `docker compose down -v`. The API connects as the app user, never as root. A root `.env.example` documents the variables.

## 11. Five-Phase Plan

Each phase finishes with working, tested, committed code before the next begins. Use small commits with clear messages (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`). Suggested effort totals about 28 hours, leaving buffer inside the 72 hours.

### Phase 1 – Foundation, Docker and Backend Skeleton (\~4 h)

**Goal:** a secure, empty but runnable API on a real database.

1. Create the public GitHub repo with `backend/`, `frontend/`, `docker/`, `.gitignore`, root README stub, MIT licence.
2. Add `docker-compose.yml`, init script, `.env.example`; start Mongo and confirm the healthcheck passes.
3. Initialise backend: ESLint, Prettier, scripts (`dev`, `start`, `test`, `lint`).
4. Implement `config/env.js` (Zod-validated environment, fail fast), `db.js`, `logger.js`.
5. Build `app.js` with helmet, CORS, global rate limiter, 10 kb body limit, sanitiser, `/health`, `notFound` and `errorHandler`; `server.js` with graceful shutdown.
6. Create `AppError` hierarchy, `asyncHandler`, standard response helpers.
7. Set up Jest + Supertest with a test helper that connects to `lendbook_test` and clears collections between tests.

**Tests:** health endpoint, unknown route returns JSON 404, oversized body rejected, `$`-key payload rejected, rate limiter returns 429.

**Done when:** `docker compose up -d` then `npm run dev` gives a healthy API, lint and tests pass.

### Phase 2 – Authentication and User Management (\~5 h)

**Goal:** no unauthenticated access, ever.

1. `User` model, `user.repository`, `password.js` (bcrypt cost 12), `token.js` (sign and verify JWT).
2. `AuthService`: register (unique email, normalised), login (generic failure message, lockout after 5 attempts for 15 min, reset on success), logout, `me`.
3. Cookie settings: httpOnly, Secure in production, SameSite=Strict, 2 h expiry.
4. `authenticate` middleware; auth-specific rate limiter; Zod schemas (password rules, email format, max lengths).
5. `UserService`: update name, change password (verify current, reject reuse of the same password).
6. Routes, controllers, container wiring.

**Tests:**

- Unit: password hash and compare, token verify and expiry, lockout logic with a fake repository.
- Integration: register, duplicate email 409, weak password 400, login success sets cookie, wrong password 401, lockout 423 or 429, `me` with and without cookie, logout clears cookie, change password flow.
- Security: injection payloads such as `{ "email": { "$ne": null } }` are rejected; passwordHash is never present in any response.

**Done when:** all auth tests pass and a manual Postman run confirms cookie behaviour.

### Phase 3 – Domain APIs: Borrowers, Loans, Dashboard (\~6 h)

**Goal:** complete, ownership-safe business logic with pagination.

1. Models and indexes for Borrower and Loan; repositories with `userId` required in every method.
2. `pagination.js` utility (page, limit default 10, max 50, total, totalPages); `escapeRegex.js` for search.
3. `BorrowerService`: CRUD, block delete when active loans exist.
4. `LoanService`: create (verify borrower belongs to caller, `dueOn >= lentOn`), update, mark returned (idempotent: returning twice gives 409), delete, filtered list with ACTIVE, OVERDUE, RETURNED.
5. `DashboardService`: one aggregation for counts and one query for due in the next 7 days.
6. Zod schemas for every route including `ObjectId` params; mount `authenticate` on the whole protected router.

**Tests:**

- Unit: LoanService rules with fake repositories; pagination maths; overdue translation.
- Integration: full CRUD for both resources, default page size is 10 with 25 seeded records (3 pages), filters and search, validation errors, dashboard counts.
- Security: user B cannot read, edit, return or delete user A’s records (404); a loan cannot reference another user’s borrower; every protected route returns 401 without a cookie (loop over the route list).

**Done when:** the API contract in section 5 is fully implemented and green in CI-style `npm test`, with coverage reported (aim for 80 percent or more on services).

### Phase 4 – Frontend Foundation, Design System and Auth (\~6 h)

**Goal:** the reusable shell and every shared component, plus working login.

1. Scaffold Vite + React; install Tailwind; define `tokens.css` and Tailwind theme from section 9.
2. Build `lib/apiClient.js` (base URL, `withCredentials`, response interceptor), `queryClient.js`, `notify.js` and mount the `Toaster`.
3. Build UI components in isolation: Button, Input, Select, Textarea, Modal, ConfirmDialog, Badge, Card, Table, Pagination, EmptyState, PageHeader.
4. Build skeletons: Skeleton, TableSkeleton (10 rows), StatCardSkeleton, FormSkeleton.
5. Build layout: `AppLayout` with the sidebar (Dashboard, Loans, Borrowers; Profile and Logout pinned to the bottom) and the mobile drawer.
6. Router with `ProtectedRoute` and `GuestRoute`; auth bootstrap through `/auth/me` shows a skeleton while checking.
7. Auth feature: Login and Register pages with React Hook Form + Zod, inline field errors, toast on success or failure.
8. Profile page: edit name, change password.

**Tests (Vitest + RTL):** Pagination renders and emits page changes, Badge maps status to colour, LoginForm validation messages, ProtectedRoute redirects when logged out.

**Done when:** you can register, log in, see the sidebar, update your profile and log out, with skeletons and toasts behaving consistently.

### Phase 5 – Feature Screens, QA, Hardening and Documentation (\~7 h)

**Goal:** finish the product, prove it works, and document it.

1. **Borrowers page:** table with search and pagination (10 per page), add or edit modal, delete with confirmation, friendly conflict message when the borrower has active loans.
2. **Loans page:** table with status filter, item search (debounced), pagination, add or edit form with borrower select, Mark returned action, delete with confirmation. Status badges use the soft palette.
3. **Dashboard:** stat cards (Active, Overdue, Returned) and a Due in 7 days list, all with skeletons.
4. Empty states, error states and 404 page; keyboard and contrast pass.
5. **QA:** run the manual test checklist below, fix bugs found, re-run all automated tests, run `npm audit` and lint.
6. **Documentation and submission:** finish the README (see section 12), capture screenshots or a 60–90 second screen recording, complete the Code0 log, and share the repo link.

**Manual QA checklist**

- Register with duplicate email, weak password, invalid email.
- Five wrong logins trigger lockout; correct login works after the lock expires.
- Create 25 loans and confirm 3 pages; filters reset to page 1.
- Overdue appears red after setting a past due date; returning it turns it green.
- Delete a borrower with an active loan is blocked with a clear toast.
- Open a loan URL while logged out: redirected to login.
- Refresh on every page: session persists, skeletons show, no layout jump.
- Narrow the window to mobile width: drawer works.

**Done when:** every item passes, tests are green, the README is complete and the repository is public.

## 12. README Outline (maps to the email’s nine requirements)

1. Project name and description
2. Features and functionality
3. Technologies used
4. Architecture (reuse the diagrams from section 3)
5. Setup and installation (Docker, env files, install commands)
6. How to run (backend, frontend, tests)
7. Screenshots or demo link
8. AI development experience with Code0 (short narrative on how you worked with it)
9. Code0 task log (3–5 entries)

Also include: API table, folder structure, security summary, **known limitations** (no email reminders, single-user data, JWT without refresh rotation, no CI pipeline, rate limits are per instance) and what you would build next.

## 13. Code0 Usage Log (do this honestly as you go)

They score AI usage and your independent understanding, so record real sessions at the moment they happen. Use this template for 3–5 entries:

| Field | What to write |
| --- | --- |
| Task | What you asked Code0 to do |
| Prompt summary | The intent of your prompt, not just the text |
| How it helped | What it produced or explained |
| What I verified | Tests you wrote or ran, docs you checked, manual checks, anything you changed or rejected |
| Outcome | The final result and the commit that contains it |

**Good places to use it (choose the ones you actually do):**

1. Phase 1 – understand and review the Express middleware order and security headers.
2. Phase 2 – generate test cases for the lockout and injection scenarios, then verify each one fails before the fix and passes after.
3. Phase 3 – draft the dashboard aggregation, then compare it against the Mongo docs and check it with `explain()`.
4. Phase 4 – scaffold the Pagination and Skeleton components, then refactor them to your design tokens.
5. Phase 5 – debug a real failing test or UI bug found during QA.

Prepare to explain every file in the project in a follow-up discussion: why the layers exist, how ownership scoping works, how lockout works, and why overdue is derived rather than stored.

## 14. Suggested Timeline

| Window | Work |
| --- | --- |
| Hours 0–6 | Phase 1, then start Phase 2 |
| Hours 6–20 | Finish Phase 2, Phase 3 |
| Hours 20–40 | Phase 4 |
| Hours 40–60 | Phase 5 features and QA |
| Hours 60–72 | README, screenshots, Code0 log, final audit, submit early |

Submit with a few hours to spare and keep the repo history clean.
