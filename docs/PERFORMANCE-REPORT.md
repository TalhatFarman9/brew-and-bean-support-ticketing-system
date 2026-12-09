# Performance Report (Task 4)

**Setup:** PostgreSQL, 1013 tickets (1000 added with `PerformanceSeeder`), Laravel dev server (`php artisan serve`) on a Windows laptop, admin account. All numbers come from one run on this machine, so treat small differences as noise.

## 1. Where the time goes

I enabled Laravel's query log for `GET /api/tickets`.

- The listing runs 5 queries per request (user, count, tickets, customers, agents). Customer and agent are already eager loaded, so there is **no N+1 problem** on this endpoint.
- Database time is small: count about 7 ms, tickets query about 2 ms.
- A light endpoint (`/api/auth/me`) took about 90 ms and the listing about 112 ms, so most of the time was fixed framework overhead, not the database.

## 2. Changes

| Change | Why |
|--------|-----|
| Migration: indexes on `created_at`, `first_response_due_at`, `resolution_due_at` | Date filters and the `overdue` filter had no index. Existing indexes on `assigned_agent_id`, `customer_id + status` and `status + priority` were kept. |
| `created_from` / `created_to` filters changed from `whereDate()` to range comparisons | `whereDate()` casts the column (`created_at::date`), so an index on it can never be used. |
| Enabled `opcache.enable_cli=1` in `php.ini` (environment setting, not application code) | The dev server runs in CLI mode where OPcache is off by default, so PHP recompiled the framework on every request. Production web servers already run with OPcache enabled. |

## 3. Measurements

### 3.1 Filtered count query (`EXPLAIN ANALYZE`, PostgreSQL)

| | Execution time |
|---|---|
| Before indexes | 12.2 ms |
| After indexes | 0.36 ms |

The query plan was identical in both runs (it still used `tickets_status_priority_index`). The speed-up came from the data being cached in memory the second time (`shared read=37` became `shared hit=37`), not from the new indexes. With only about 1000 rows PostgreSQL did not need them. They matter as the table grows and for date sorting and filtering, but I could not prove a gain on this data size.

### 3.2 Ticket listing, 1 user, 100 sequential requests (JMeter, default page of 15)

| | Before OPcache | After OPcache |
|---|---|---|
| Errors | 0 | 0 |
| Average | 231 ms | **177 ms** |
| Median | 186 ms | **113 ms** |
| 90th percentile | 317 ms | 297 ms |
| 95th percentile | 495 ms | 310 ms |
| 99th percentile | 1668 ms | 1027 ms |
| Max | 1674 ms | 1033 ms |

Both runs already had the indexes and the range filter, so this comparison isolates the OPcache setting only.

### 3.3 Other checks

- `GET /api/tickets?per_page=100` with curl, warm runs: about 181 ms before and about 184 ms after the index and filter changes. No difference, because this request has no filters, so the new indexes do not apply.
- `php artisan optimize` (config and route cache) gave no measurable gain on the dev server and is not counted as a fix.
- JMeter with 5 concurrent users (before OPcache): 200 requests, 0 errors, average 782 ms, 5.7 requests/second. The dev server handles one request at a time, so concurrent requests wait in a queue. I did not re-run this test after enabling OPcache.

## 4. Conclusion

With 1013 tickets the listing has a median of 113 ms and an average of 177 ms for a single user, under the 200 ms target. About 10% of requests are still slower (90th percentile about 300 ms) on the dev server. The listing has no N+1 queries and its database time is a few milliseconds. I did not test a production web server (PHP-FPM with nginx), which is where concurrent load should be measured.
