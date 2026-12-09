# Security Review (Task 4)

**Date:** 8 December 2026
**Target:** Brew & Bean Support Ticketing API, local dev server (`php artisan serve`, http://127.0.0.1:8000)
**Tools:** OWASP ZAP 2.17.1 (passive and active scan), curl, manual code review

## 1. Summary

| | Count |
|---|---|
| Vulnerabilities found and fixed | 3 (CORS, missing security headers, PHP version leak) |
| Other bug fixed | 1 (wrong `is_active` in register response) |
| Attacks tested that were already blocked | Mass assignment, SQL injection, unauthenticated access |
| Final ZAP active scan | 1118 requests, **High 0 / Medium 0 / Low 0 / Info 0** |

## 2. First scan (6 December)

This scan ran mostly without a valid login token (most responses were 401), so it only saw what is visible without logging in: response headers. The active scan was stopped when ZAP ran out of database space. Alerts:

| Level | Alert |
|---|---|
| High | PHP Version with Known Vulnerabilities (ZAP matched the `X-Powered-By: PHP/8.5.11` header against its version list) |
| Medium | Cross-Domain Misconfiguration (`Access-Control-Allow-Origin: *`) |
| Low | Server leaks information via `X-Powered-By` |
| Low | `X-Content-Type-Options` header missing |
| Info | Authentication Request Identified, Session Management Response Identified |

## 3. Fixes

| # | Finding | Fix | How it was checked |
|---|---------|-----|--------------------|
| 1 | CORS allowed every origin (`*`) | Published `config/cors.php`. Allowed origins now come from `CORS_ALLOWED_ORIGINS` in `.env` (default `http://localhost:3000`). Commit `8c97486`. | A request with `Origin: http://evil.example` now gets only `Access-Control-Allow-Origin: http://localhost:3000`. |
| 2 | Missing security headers | Added `SecurityHeaders` middleware, registered globally: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`. Commit `8c97486`. | Headers are present on 200 and on 401 responses. |
| 3 | PHP version leaked in `X-Powered-By` | The middleware removes the header. | The header no longer appears in any response. |
| 4 (bug) | `POST /api/auth/register` and admin user create returned `is_active: false` because the model was not refreshed | Added `$user->refresh()`. Commit `e3f76e2`. | The response now shows the stored value. |

Note on finding 3: removing the header hides the version, it does not patch PHP. The real fix is to keep PHP on the latest patch release (check php.net before deployment).

## 4. Attacks that were already blocked (checked, no code change needed)

- **Mass assignment.** `User::$fillable` contains only `name`, `email`, `password`. `role` and `is_active` are set separately. Test: `POST /api/auth/register` with `role=admin` and `is_active=false` created a normal customer (`role: customer`, `is_active: true` in the database). Ticket creation only accepts `subject`, `description`, `category`, `priority`, and update requests allow different fields per role.
- **SQL injection.** The ticket search uses a bound parameter (`LIKE ?`). Test: `search=' OR 1=1 --` returned no tickets (it was treated as plain text).
- **Authentication and access.** Without a token, `/api/tickets` and `/api/sla-rules` return 401. Routes are limited by role middleware. Login and register are rate limited (10 requests per minute). Tokens expire after 12 hours.

## 5. Final scan (8 December)

- ZAP 2.17.1, active scan with Recurse on `http://127.0.0.1:8000`, default scan policy.
- Authenticated as the admin user (a ZAP Replacer rule added the `Authorization: Bearer` header to every request).
- Endpoints included (GET): `/api/tickets` (with `search`, `status`, `priority` parameters), `/api/tickets/1`, `/api/tickets/1/replies`, `/api/analytics/summary`, `/api/sla-rules`, `/api/admin/users`.
- **1118 requests sent. Alerts: High 0, Medium 0, Low 0, Info 0.**
- The scan sent real attacks. On the `search` parameter it tried SQL injection (`AND 1=1`, `UNION ALL select NULL`, `sleep(15)`, `pg_sleep(15)`, `WAITFOR DELAY`) and command injection (`;cat /etc/passwd;`). Time-based payloads that asked for a 15 second sleep were answered in about 0.1 to 0.4 seconds, so the database did not run them. Two very long payloads were rejected with 422 by the `search` length limit (100 characters).

## 6. Limits of this review

- ZAP was only given GET requests. Request bodies of `POST`, `PUT`, `PATCH` and `DELETE` endpoints (login, register, create ticket, reply, update) were **not** scanned by ZAP. Register (mass assignment) and ticket search (SQL injection) were tested by hand only.
- The scan used the admin account only. Customer and agent access was reviewed in code, not scanned.
- It ran against the local HTTP dev server. HTTPS and the `Strict-Transport-Security` header need to be set up on the production server.
- ZAP can miss things. A clean scan does not prove the API has no vulnerabilities.
