# Handover Guide

This guide is for the developer who takes over the Brew & Bean Support Ticketing System. It explains how the system is built, why it was built that way, how it is protected, and what needs regular attention. For setup commands see the [README](../README.md); for endpoint details see the Swagger page at `/api-docs/`.

## 1. System overview

A support desk for a coffee shop. Customers open tickets, agents work them, admins manage users, SLA rules and everything else.

| Part | Technology | Where it lives |
|---|---|---|
| Web app | React 19, Redux Toolkit, Tailwind, Chart.js, Vite | Vercel (`frontend/` folder) |
| API | Laravel 13, PHP 8.5, Sanctum token auth | Render, Docker web service (repository root) |
| Database | PostgreSQL | Neon |
| CI/CD | GitHub Actions | `.github/workflows/ci.yml` |
| API docs | Hand-written OpenAPI 3 + Swagger UI | `public/api-docs/` |

```
Browser --> Vercel (static React files)
   |
   +--> Render (Laravel API, Docker) --> Neon (PostgreSQL)
```

The browser talks to the API directly. Vercel only serves the static files, it never touches the database.

### Live addresses

| What | Address |
|---|---|
| Web app | https://brew-and-bean-support-ticketing-sys.vercel.app |
| API | https://brew-and-bean-support-ticketing-system.onrender.com/api |
| Swagger UI | https://brew-and-bean-support-ticketing-system.onrender.com/api-docs/ |
| Source code | https://github.com/TalhatFarman9/brew-and-bean-support-ticketing-system |

### Accounts you need access to

GitHub (repository), Render (API), Vercel (web app), Neon (database). Ask the previous owner to add you to each, or move the projects to your own accounts.

## 2. Repository map

| Path | What is there |
|---|---|
| `app/Http/Controllers` | API controllers (`AuthController`, `TicketController`, `TicketReplyController`, `AnalyticsController`, `SlaRuleController`, `Admin/UserController`) |
| `app/Http/Requests` | Role-aware validation for creating and updating tickets |
| `app/Http/Resources` | JSON shape of tickets, replies and users |
| `app/Policies` | `TicketPolicy`, row-level access rules |
| `routes/api.php` | All routes and which roles can reach them |
| `database/migrations`, `database/seeders` | Tables and demo data |
| `config/cors.php` | Allowed browser origins (from `CORS_ALLOWED_ORIGINS`) |
| `frontend/` | React app, has its own README |
| `Dockerfile`, `docker/start.sh` | How the API container is built and started |
| `public/api-docs/` | `openapi.yaml` and the Swagger UI page |
| `.github/workflows/ci.yml` | Tests, build and deploy hook |
| `docs/` | ERD, security review, performance report, task notes |

## 3. Architecture decisions

| Decision | Why | Trade-off |
|---|---|---|
| **API on Render, not Vercel/Netlify** | Vercel and Netlify are built for static sites and JavaScript functions. They do not run a Laravel (PHP) app natively. Render runs any Docker container for free. | Two hosting providers to look after instead of one. |
| **Docker for the API** | Render has no built-in PHP runtime, so the app is packaged with its own PHP 8.5 and Apache. The same image runs anywhere. | The Docker image has to be kept up to date (see maintenance). |
| **Neon for PostgreSQL** | Free PostgreSQL that does not expire after a short trial, and it matches the PostgreSQL used in development and tests. | Free-tier limits apply (storage, compute hours, how long history is kept). Check Neon's current limits. |
| **Sanctum bearer tokens, 12 hour expiry** | The frontend and API live on different domains, so cookie sessions would need extra cross-site setup. Tokens are simpler and are revoked on logout or when a user is deactivated. | The frontend must store the token safely and handle expiry. |
| **Two access layers** | `role:` middleware decides which roles can reach a route. `TicketPolicy` decides which rows a user may touch. A mistake in one layer is caught by the other. | Rules live in two places. Change both when access rules change. |
| **Role-aware validation** | Fields a role may not change are rejected with 422 instead of silently ignored, so mistakes and attacks are visible. | `UpdateTicketRequest` is long. Read it before changing update rules. |
| **SLA due dates stored on the ticket** | Fast filtering and the "overdue" view. Dates are recalculated when priority changes. | Changing an SLA rule does not rewrite existing due dates. This is on purpose. |
| **Soft delete for tickets** | A deleted ticket can be recovered from the database. | Deleted rows stay in the table. |
| **Hand-written OpenAPI file** | An annotation package adds a dependency that must keep up with Laravel and PHP upgrades. A plain YAML file has no dependencies. | The file can drift from the code. Update it with every API change. |
| **Migrations run on every container start** | The deployed database is always up to date after a deploy, with no manual step. See `docker/start.sh`. | Keep migrations safe to run while the old version is still serving. Never put destructive changes in a normal deploy. |
| **CORS allow-list from an environment variable** | The first security scan found `*` (everything allowed). Origins are now set per environment. | A new frontend domain needs a settings change on Render. |

## 4. Configuration

### API environment variables (Render, Environment tab)

| Key | Purpose |
|---|---|
| `APP_NAME`, `APP_ENV=production`, `APP_DEBUG=false` | Production mode. `APP_DEBUG` must stay `false`, otherwise errors leak internals. |
| `APP_KEY` | Laravel encryption key. Generate with `php artisan key:generate --show`. Do not reuse the local key. |
| `LOG_CHANNEL=stderr` | Logs go to Render's Logs tab (the container has no permanent disk). |
| `DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSLMODE=require` | Neon connection. Use the direct host (without `-pooler`) so migrations work. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated list of frontend origins. No spaces, no trailing slash. |

### Frontend environment variable (Vercel)

| Key | Purpose |
|---|---|
| `VITE_API_URL` | API address ending in `/api`, no trailing slash. It is baked in at build time, so changing it needs a new Vercel deployment. |

### Secrets

The only places secrets belong are Render, Vercel, GitHub (repository secrets) and your own password manager. They must never be committed. `.env` is ignored by git and by `.dockerignore`.

## 5. Deploy, roll back, reset

### Normal release

1. Work on a branch, open a pull request into `main`.
2. GitHub Actions runs the backend tests and the frontend build. Merge only when it is green.
3. After the merge, Vercel builds the frontend and Render rebuilds the API. If the repository secret `RENDER_DEPLOY_HOOK_URL` is set, the CI deploy job also triggers Render.
4. Open the live site, log in and open a ticket to confirm it works.

### Roll back

* **API:** in Render, open the service, go to its deploys, and redeploy an earlier successful one.
* **Frontend:** in Vercel, open the project's deployments and redeploy or promote an earlier one.
* A bad migration is not undone by rolling back the code. Fix it with a new migration, or restore the database (section 7).

### Seed demo data or reset passwords on the live database

Run from your own computer with the Neon variables set (full commands are in the README, section "Demo data on the live database").

```powershell
php artisan db:seed --force                      # full demo data, run ONCE on an empty database
php artisan db:seed --class=UserSeeder --force   # only (re)sets the demo account passwords
```

`SEED_PASSWORD` sets the password of all demo accounts and `SEED_ADMIN_PASSWORD` the admin's. Never run the full seed twice (tickets are duplicated), and never run `PerformanceSeeder` on the live database.

## 6. Security

### Measures in place

| Area | Measure |
|---|---|
| Authentication | Passwords hashed with bcrypt. Tokens expire after 12 hours. Logout revokes the token. Deactivating a user blocks login and deletes all their tokens. |
| Brute force | `login` and `register` allow 10 requests per minute. |
| Access control | Route-level `role:` middleware plus row-level `TicketPolicy`. Customers cannot see internal notes. Agents only see their own and unassigned tickets. |
| Mass assignment | `role` and `is_active` are not fillable. Public registration always creates a customer. Staff accounts are created by an admin. |
| Input validation | Every request is validated. Fields a role may not change return 422. Search uses bound parameters (SQL injection tested). |
| Browser protection | CORS allow-list. `SecurityHeaders` middleware sends `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and a strict `Content-Security-Policy`, and removes `X-Powered-By`. |
| Transport | Render and Vercel serve the live site over HTTPS. The database connection uses `sslmode=require`. |
| Production settings | `APP_DEBUG=false`. Secrets only in environment variables. |

The `SecurityHeaders` middleware only applies to responses produced by Laravel. Static files such as the Swagger page are served by Apache and are not affected, which is why Swagger UI still works.

### Review results

[docs/SECURITY-REVIEW.md](SECURITY-REVIEW.md) has the full OWASP ZAP report. In short: three issues (open CORS, missing headers, PHP version leak) and one bug (`is_active` in the register response) were found and fixed, and the final authenticated scan reported no alerts.

### Known gaps and follow-ups

* The scan ran against the local HTTP server, not the live HTTPS site. Run a new scan against the live API, and add a `Strict-Transport-Security` header (it was not set).
* ZAP only sent GET requests, and only as admin. `POST`/`PUT`/`PATCH`/`DELETE` bodies and customer and agent roles were reviewed by hand and by the PHPUnit tests, not scanned.
* Removing `X-Powered-By` hides the PHP version, it does not patch PHP. Keep the Docker image current (section 7).
* The demo accounts share a known password (`DemoPass2026` for agents and customers). This is acceptable for a demo only. Before any real use, delete the seeded accounts or change their passwords, and use a strong admin password.
* The API root page (`/`) still shows the default Laravel welcome page. Replace or remove it if you do not want it public.
* Tokens are bearer tokens kept by the frontend, so any cross-site scripting bug in the frontend would expose them. Keep frontend dependencies updated and avoid rendering raw HTML from users.

## 7. Maintenance

### Regular tasks

| How often | Task |
|---|---|
| Every deploy | Check the GitHub Actions run is green. Read the Render logs after the deploy for errors. |
| Weekly | Look at Render logs for repeated 500 errors. Check that login works (this also wakes the free instance). |
| Monthly | Run `composer outdated` and `npm outdated` in `frontend/`. Apply security updates and let CI run. Rebuild the API image (see below). |
| Monthly | Run `composer audit` and `npm audit` and fix what they report. |
| Quarterly | Review users in the admin screen and deactivate people who left. Check the free-tier limits of Render, Vercel and Neon, as they can change. Take a manual database backup. |
| When tickets pile up | Review the SLA rules (`GET /api/sla-rules`) so they still match how the team works. |

### Keeping PHP patched

The Dockerfile starts from `php:8.5-apache`. That tag moves forward with patch releases, so a rebuild picks up the newest PHP 8.5 patch. In Render choose **Manual Deploy > Clear build cache & deploy** at least monthly. When PHP 8.5 reaches end of life, move to a newer version, and update `ci.yml` (`php-version`) and the Dockerfile together.

### Database

* **Backups:** Neon keeps only a limited history on the free plan. Take your own backups regularly:
  `pg_dump "<neon connection string>" -Fc -f brewbean-backup.dump`
  Restore with `pg_restore`. Keep dumps somewhere private, they contain customer data.
* **Migrations:** create them with `php artisan make:migration`, test them locally and in CI, and avoid dropping columns in the same release that stops using them.
* **Expired tokens:** old tokens stay in the `personal_access_tokens` table. Clean them now and then with `php artisan sanctum:prune-expired --hours=24` (run against the live database the same way as seeding). The free Render plan has no scheduler for this.

### Free-tier behaviour to expect

* The Render instance sleeps when idle, so the first request after a quiet period takes 30 to 60 seconds. If that is not acceptable, move the API to a paid instance (no code change needed).
* Logs are kept only for a limited time. Copy important errors somewhere else.
* The container has no permanent disk. Never store uploaded files or anything important on its filesystem.

### Changing the API

1. Change the code and the tests.
2. Update `public/api-docs/openapi.yaml` in the same pull request.
3. Update the README endpoint table if routes changed.
4. If the frontend uses the endpoint, change and test it together with the backend.

### Adding or changing a frontend address

1. Deploy the new frontend.
2. Add its exact origin to `CORS_ALLOWED_ORIGINS` on Render (comma-separated, no trailing slash). Render redeploys on save.
3. Test login from the new address.

## 8. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Login works in Swagger but fails in the web app | CORS. The web app origin is missing from `CORS_ALLOWED_ORIGINS`. |
| API logs show connection to `127.0.0.1` or database `laravel` | `DB_*` variables are missing or misspelled on Render. |
| `password authentication failed` | Wrong `DB_PASSWORD`, or it was reset in Neon and not updated on Render. |
| Render build fails at `docker-php-ext-install` | PHP image changed. Read the log, as extensions that became built in (like OPcache in PHP 8.5) must be removed from the install line. |
| Everything is slow for the first request only | Free instance waking up. Normal. |
| 404 on refreshing a page of the web app | Vercel root directory must be `frontend` and `frontend/vercel.json` must exist. |
| Frontend still calls an old API address | `VITE_API_URL` is baked in at build time. Change it in Vercel and redeploy. |
| Tests fail in GitHub Actions but pass locally | Compare the PHP version and database settings in `ci.yml` with your local setup. Tests need a PostgreSQL database named `brewbean_test`. |

## 9. First day checklist for the new developer

- [ ] Get access to GitHub, Render, Vercel and Neon.
- [ ] Clone the repository and follow the README setup until `php artisan test` passes.
- [ ] Open the live site and log in as an agent and as a customer.
- [ ] Open the Swagger page and call `GET /tickets` with a token.
- [ ] Read `routes/api.php`, `TicketPolicy` and `UpdateTicketRequest` to understand access rules.
- [ ] Read [docs/SECURITY-REVIEW.md](SECURITY-REVIEW.md) and the follow-ups in section 6.
- [ ] Take a first manual database backup.
