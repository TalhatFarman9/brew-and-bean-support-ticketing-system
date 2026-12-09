# Brew & Bean Support Ticketing System

Customer support ticketing system for a coffee shop. This repository holds the whole project, built task by task.

| Task | Status |
|---|---|
| Task 1: Data model and secure ticket API (Laravel, PostgreSQL, RBAC, PHPUnit) | Done, 52 tests passing |

| Task 2: Customer ticket portal (React, Axios, Tailwind) | Done, see [frontend/README.md](frontend/README.md)|

| Task 3: Agent dashboard with SLA tracking and analytics (React, Redux, Chart.js) | Done, see [frontend/README.md](frontend/README.md) and [docs/TASK3_API.md](docs/TASK3_API.md) |

## Task 1: Ticket API

A REST API for a coffee shop's support desk: customers submit tickets, agents work them, admins manage everything.
Built with **Laravel 11/12**, **PostgreSQL**, **Sanctum** (token auth), tested with **PHPUnit** and **Postman**.

* ERD and constraints: [docs/ERD.md](docs/ERD.md)
* What I did and why: [docs/SUBMISSION_NOTE.md](docs/SUBMISSION_NOTE.md)
* Postman collection: `postman/brew-bean-api.postman_collection.json`

## Setup

```bash
composer install
cp .env.example .env
php artisan key:generate
# in .env: DB_CONNECTION=pgsql, DB_HOST=127.0.0.1, DB_PORT=5432, DB_DATABASE=brewbean, DB_USERNAME=..., DB_PASSWORD=...
createdb brewbean && createdb brewbean_test
php artisan migrate --seed
php artisan serve        # http://localhost:8000
```

Seeded accounts (development only, password for all is `password`):

| Role | Email |
|---|---|
| admin | admin@brewbean.test |
| agent | sana.agent@brewbean.test, bilal.agent@brewbean.test |
| customer | ayesha@example.com, hamza@example.com, maryam@example.com, usman@example.com, zara@example.com |

Seed data includes 12 realistic tickets (wrong grind, double charge, cracked milk frother, late delivery, stale beans...)
in every status, with replies and internal notes, and some already past their SLA.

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
| GET | `/api/tickets` | all roles | Scoped by role; filters: `status`, `priority`, `category`, `assigned=me\|unassigned`, `search`, `per_page` |
| POST | `/api/tickets` | customer | Create a ticket |
| GET | `/api/tickets/{id}` | owner / assigned agent / admin | Includes replies (internal notes hidden from customers) |
| PATCH/PUT | `/api/tickets/{id}` | owner / assigned agent / admin | Fields allowed depend on role |
| DELETE | `/api/tickets/{id}` | admin | Soft delete |
| GET | `/api/tickets/{id}/replies` | same as show | |
| POST | `/api/tickets/{id}/replies` | same as show | `is_internal` for staff only |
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

## Tests

```bash
php artisan test
```

Uses the `brewbean_test` PostgreSQL database (see `phpunit.xml`). Coverage:

* `Unit/EnsureRoleMiddlewareTest`: middleware logic in isolation (allowed, denied, guest, inactive).
* `Feature/RoleMiddlewareTest`: which role can reach which route (customer blocked from admin endpoints, etc.).
* `Feature/TicketApiTest`: create / list / show / update / delete, validation errors, role scoping.
* `Feature/TicketReplyTest`: replies, internal notes, first-response tracking.
* `Feature/SlaTest`: due dates, recalculation, breach flags, `resolved_at`.
* `Feature/AuthTest`: register, login, logout, deactivated users.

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
- Seed 1000 extra tickets for testing: `php artisan db:seed --class=PerformanceSeeder`
- Run the JMeter test (needs a login token, tokens last 12 hours):

```bash
jmeter -n -t performance/tickets-latency-test.jmx "-Jtoken=YOUR_TOKEN" -l performance/results.jtl -e -o performance/report
```

- Dev server tip: `php artisan serve` runs in CLI mode, where OPcache is off by default. Setting `opcache.enable_cli=1` in `php.ini` lowered the single-user median from 186 ms to 113 ms in my tests.
