# Brew & Bean Support Ticketing System

Customer support ticketing system for a coffee shop. This repository holds the whole project, built task by task.

| Task | Status |
|---|---|
| Task 1: Data model and secure ticket API (Laravel, PostgreSQL, RBAC, PHPUnit) | Done, 52 tests passing |
| Task 2: Customer ticket portal (React, Axios, Tailwind) | Done, see [frontend/README.md](frontend/README.md) |
| Task 3: Agent dashboard with SLA tracking and analytics (React, Redux, Chart.js) | Done, see [frontend/README.md](frontend/README.md) and [docs/TASK3_API.md](docs/TASK3_API.md) |
| Task 4: Security review and performance testing | Done, see [Security review](docs/SECURITY-REVIEW.md) and [Performance report](docs/PERFORMANCE-REPORT.md) |
| Task 5: Deployment, CI/CD and handover documentation | Done, see [Live demo](#live-demo), [Deployment](#deployment) and [docs/HANDOVER.md](docs/HANDOVER.md) |

## Live demo

| What | Link |
|---|---|
| Web app (React, on Vercel) | https://brew-and-bean-support-ticketing-sys.vercel.app |
| API (Laravel, on Render) | https://brew-and-bean-support-ticketing-system.onrender.com/api |
| API documentation (Swagger UI) | https://brew-and-bean-support-ticketing-system.onrender.com/api-docs/ |

The API runs on a free Render instance that goes to sleep when idle. **The first request after a quiet period can take 30 to 60 seconds**, later requests are fast.

Demo accounts on the live site (the password is `DemoPass2026`; the admin password is given in the submission note, not in this public repository):

| Role | Email |
|---|---|
| agent | sana.agent@brewbean.test, bilal.agent@brewbean.test |
| customer | ayesha@example.com, hamza@example.com, maryam@example.com, usman@example.com, zara@example.com |
| admin | admin@brewbean.test |

## Architecture at a glance

```
Browser  ->  Vercel (React + Vite, static files)  ->  Render (Laravel API in Docker)  ->  Neon (PostgreSQL)
```

* **Frontend:** React 19, Redux Toolkit, Tailwind, Chart.js, built with Vite. It talks to the API using the `VITE_API_URL` variable.
* **Backend:** Laravel 13 REST API with Sanctum token auth, running in a Docker container (PHP 8.5 + Apache).
* **Database:** PostgreSQL on Neon (free tier).
* **CI/CD:** GitHub Actions runs the tests and the frontend build on every push.

More detail, and the reasons behind these choices, are in [docs/HANDOVER.md](docs/HANDOVER.md).

## Task 1: Ticket API

A REST API for a coffee shop's support desk: customers submit tickets, agents work them, admins manage everything.
Built with **Laravel 13**, **PostgreSQL**, **Sanctum** (token auth), tested with **PHPUnit** and **Postman**.

* ERD and constraints: [docs/ERD.md](docs/ERD.md)
* What I did and why: [docs/SUBMISSION_NOTE.md](docs/SUBMISSION_NOTE.md)
* Postman collection: `postman/brew-bean-api.postman_collection.json`
* OpenAPI / Swagger spec: `public/api-docs/openapi.yaml` (served at `/api-docs/`)

## Local setup

Requirements: PHP 8.3 or newer (tested on 8.5) with the `pdo_pgsql` extension, Composer, PostgreSQL, Node.js 22 and npm.

### 1. Clone and install

```bash
git clone https://github.com/TalhatFarman9/brew-and-bean-support-ticketing-system.git
cd brew-and-bean-support-ticketing-system
composer install
cp .env.example .env
php artisan key:generate
```

### 2. Database

Create two PostgreSQL databases (one for the app, one for tests):

```bash
createdb brewbean
createdb brewbean_test
```

In `.env` set:

```
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=brewbean
DB_USERNAME=your_postgres_user
DB_PASSWORD=your_postgres_password
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

Then create the tables and demo data:

```bash
php artisan migrate --seed
```

### 3. Run the API

```bash
php artisan serve        # http://localhost:8000
```

Check it works: open http://localhost:8000/api-docs/ for the Swagger page.

### 4. Run the frontend

```bash
cd frontend
cp .env.example .env     # VITE_API_URL=http://localhost:8000/api
npm install
npm run dev              # http://localhost:5173
```

### Local demo accounts

Created by `php artisan migrate --seed`. For local development the password of every account is `password`.
You can change it by setting `SEED_PASSWORD` (all accounts) and `SEED_ADMIN_PASSWORD` (admin only) before seeding.

| Role | Email |
|---|---|
| admin | admin@brewbean.test |
| agent | sana.agent@brewbean.test, bilal.agent@brewbean.test |
| customer | ayesha@example.com, hamza@example.com, maryam@example.com, usman@example.com, zara@example.com |

Seed data includes 12 realistic tickets (wrong grind, double charge, cracked milk frother, late delivery, stale beans...)
in every status, with replies and internal notes, and some already past their SLA.

## Deployment

The app is deployed on three free services. Create them in this order.

### 1. Database: Neon

1. Create a project at [neon.com](https://neon.com) and copy the connection details (host, database, user, password).
2. Use the **direct** connection (the host without `-pooler`) for migrations.

### 2. Backend: Render (Docker web service)

Vercel and Netlify cannot run a Laravel (PHP) backend, so the API runs on Render, using the `Dockerfile` in this repository.

1. In Render choose **New + > Web Service**, connect this GitHub repository.
2. Language **Docker**, branch `main`, an instance type of **Free**, health check path `/up`.
3. Add these environment variables:

| Key | Value |
|---|---|
| `APP_NAME` | `Brew and Bean API` |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_KEY` | output of `php artisan key:generate --show` (use a new key, not your local one) |
| `LOG_CHANNEL` | `stderr` |
| `DB_CONNECTION` | `pgsql` |
| `DB_HOST` | Neon host |
| `DB_PORT` | `5432` |
| `DB_DATABASE` | Neon database name |
| `DB_USERNAME` | Neon user |
| `DB_PASSWORD` | Neon password |
| `DB_SSLMODE` | `require` |
| `CORS_ALLOWED_ORIGINS` | the frontend URL, comma separated, no trailing slash |

On every start `docker/start.sh` caches config and routes and runs `php artisan migrate --force`, so the database tables are created automatically.

### 3. Demo data on the live database

The live database starts empty. Seed it once from your own computer, pointing at Neon. In PowerShell:

```powershell
$env:DB_CONNECTION='pgsql'
$env:DB_HOST='<neon host>'
$env:DB_PORT='5432'
$env:DB_DATABASE='<neon database>'
$env:DB_USERNAME='<neon user>'
$env:DB_PASSWORD='<neon password>'
$env:DB_SSLMODE='require'
$env:SEED_PASSWORD='<demo password>'
$env:SEED_ADMIN_PASSWORD='<strong admin password>'
php artisan config:clear
php artisan db:seed --force
```

Run the full seed **only once**, running it again creates duplicate tickets. To reset passwords later use `php artisan db:seed --class=UserSeeder --force`. Close the terminal afterwards so these variables do not stay set.

### 4. Frontend: Vercel

1. In Vercel choose **Add New > Project** and import this repository.
2. Set **Root Directory** to `frontend`, framework **Vite**, build command `npm run build`, output directory `dist`.
3. Add the environment variable `VITE_API_URL` = `https://<your-render-service>.onrender.com/api` (no trailing slash).
4. `frontend/vercel.json` rewrites every path to `index.html`, so page refreshes on routes like `/tickets` work.
5. Copy the production domain into `CORS_ALLOWED_ORIGINS` on Render.

### CI/CD

`.github/workflows/ci.yml` runs on every push and pull request:

| Job | What it does |
|---|---|
| Backend tests | Starts PostgreSQL, installs PHP 8.5 and runs `php artisan test` |
| Frontend lint and build | Runs `npm ci`, `npm run lint` and `npm run build` |
| Deploy backend to Render | Only on pushes to `main`, after both jobs pass: calls a Render deploy hook |

The deploy job needs a repository secret named `RENDER_DEPLOY_HOOK_URL` (Render > service > Settings > Deploy Hook). If the secret is not set the job skips itself. Vercel deploys the frontend from GitHub on its own.

## API documentation (Swagger)

* Live: https://brew-and-bean-support-ticketing-system.onrender.com/api-docs/
* Locally: http://localhost:8000/api-docs/
* Spec file: [`public/api-docs/openapi.yaml`](public/api-docs/openapi.yaml)

To try protected endpoints: call `POST /auth/login`, copy the `token`, click **Authorize** and paste it.
When you change a route, request rule or response, update `openapi.yaml` in the same pull request.

## Authentication

`POST /api/auth/login` returns a token. Send it as `Authorization: Bearer <token>` and `Accept: application/json`.
Tokens expire after 12 hours; login and register are rate-limited (10 requests/minute).

## Endpoints

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | public | Always creates a **customer** |
| POST | `/api/auth/login` | public | Returns `token` |
| POST | `/api/auth/logout` | any | Revokes the current token |
| GET | `/api/auth/me` | any | Current user |
| GET | `/api/tickets` | all roles | Scoped by role; filters: `status`, `priority`, `category`, `assigned=me\|unassigned`, `search`, `created_from`, `created_to`, `overdue`, `per_page` |
| POST | `/api/tickets` | customer | Create a ticket |
| GET | `/api/tickets/{id}` | owner / assigned agent / admin | Includes replies (internal notes hidden from customers) |
| PATCH/PUT | `/api/tickets/{id}` | owner / assigned agent / admin | Fields allowed depend on role |
| DELETE | `/api/tickets/{id}` | admin | Soft delete |
| GET | `/api/tickets/{id}/replies` | same as show | |
| POST | `/api/tickets/{id}/replies` | same as show | `is_internal` for staff only |
| GET | `/api/analytics/summary` | agent, admin | Dashboard numbers for the last 7, 14, 30 or 90 days |
| GET | `/api/sla-rules` | agent, admin | |
| PUT | `/api/sla-rules/{id}` | admin | |
| GET/POST | `/api/admin/users` | admin | List / create staff or customers |
| PATCH | `/api/admin/users/{id}` | admin | Change role / deactivate |

### Who sees what

| Role | List / view tickets | Create | Update | Delete |
|---|---|---|---|---|
| customer | own only | yes | own: subject, description (while open), or close it | no |
| agent | assigned to them + unassigned queue | no | status, priority, assign to self | no |
| admin | all | no | everything incl. assigning any agent | yes |

### Status codes

| Code | Meaning |
|---|---|
| 200 / 201 / 204 | OK / created (with `Location` header) / deleted or logged out |
| 401 | Missing, invalid or expired token |
| 403 | Logged in but not allowed (wrong role, someone else's ticket, closed ticket, deactivated account) |
| 404 | Ticket or route does not exist |
| 422 | Validation failed |
| 429 | Too many login attempts |

### Error format

```json
{
  "message": "The description field must be at least 20 characters. (and 2 more errors)",
  "errors": {
    "subject": ["The subject must be at least 5 characters."],
    "description": ["Please describe the problem in at least 20 characters so we can help faster."],
    "category": ["The category must be one of: order_issue, payment_billing, delivery, ..."]
  }
}
```

## SLA rules

| Priority | First response | Resolution |
|---|---|---|
| low | 24 h | 5 days |
| normal | 8 h | 2 days |
| high | 2 h | 16 h |
| urgent | 30 min | 4 h |

Due dates are stored on the ticket when it is created and recalculated if priority changes. A ticket response shows
`first_response_breached` / `resolution_breached`. Only a **public staff reply** counts as the first response.

## Security notes

* `role` / `is_active` are not mass-assignable; registration cannot create staff.
* Two layers: `role:` middleware (route level) + `TicketPolicy` (row level).
* Customers cannot see internal notes; internal notes also do not stop the SLA clock.
* Passwords hashed (bcrypt), token expiry, login throttling, deactivated users are blocked and their tokens revoked.
* Validation is role-aware: fields a role may not change are rejected with 422, not ignored.
* Production settings: `APP_DEBUG=false`, secrets only in Render/Vercel environment variables, never in the repository.

## Tests

```bash
php artisan test
```

Uses the `brewbean_test` PostgreSQL database (see `phpunit.xml`). The same tests run in GitHub Actions on every push. Coverage:

* `Unit/EnsureRoleMiddlewareTest`: middleware logic in isolation (allowed, denied, guest, inactive).
* `Feature/RoleMiddlewareTest`: which role can reach which route (customer blocked from admin endpoints, etc.).
* `Feature/TicketApiTest`: create / list / show / update / delete, validation errors, role scoping.
* `Feature/TicketReplyTest`: replies, internal notes, first-response tracking.
* `Feature/SlaTest`: due dates, recalculation, breach flags, `resolved_at`.
* `Feature/AuthTest`: register, login, logout, deactivated users.
* `Feature/AnalyticsTest` and `Feature/TicketFilterTest`: dashboard numbers and ticket filters.

## Security and performance (Task 4)

Reports: [Security review](docs/SECURITY-REVIEW.md) and [Performance report](docs/PERFORMANCE-REPORT.md).

### Security
- OWASP ZAP found an open CORS policy, missing security headers and a PHP version leak. All three are fixed (see the security review). The final authenticated active scan sent 1118 requests and reported no alerts.
- Allowed CORS origins are set with `CORS_ALLOWED_ORIGINS` in `.env` (comma separated, see `.env.example`).
- A global `SecurityHeaders` middleware adds the security headers and removes `X-Powered-By`.
- Mass assignment and SQL injection were tested and are already blocked.

### Performance
- Migration adds indexes on `created_at`, `first_response_due_at` and `resolution_due_at`. Date filters use range comparisons so the index can be used.
- The ticket listing has no N+1 queries (5 queries per request).
- Seed 1000 extra tickets for testing: `php artisan db:seed --class=PerformanceSeeder` (never run this on the live database).
- Run the JMeter test (needs a login token, tokens last 12 hours):

```bash
jmeter -n -t performance/tickets-latency-test.jmx "-Jtoken=YOUR_TOKEN" -l performance/results.jtl -e -o performance/report
```

- Dev server tip: `php artisan serve` runs in CLI mode, where OPcache is off by default. Setting `opcache.enable_cli=1` in `php.ini` lowered the single-user median from 186 ms to 113 ms in my tests.

## Troubleshooting

| Problem | Fix |
|---|---|
| First request on the live site is very slow | The free Render instance was asleep. Wait up to a minute and retry. |
| Login in the browser fails with a CORS error | Add the exact frontend domain (no trailing slash) to `CORS_ALLOWED_ORIGINS` on Render and redeploy. |
| API tries to connect to `127.0.0.1` in production | The `DB_*` variables are missing or wrong on Render. |
| Refreshing a page on Vercel gives 404 | Check that `frontend/vercel.json` exists and the Vercel root directory is `frontend`. |
| `password authentication failed` while seeding | Wrong `DB_PASSWORD`. Copy it again from Render's environment tab. |
