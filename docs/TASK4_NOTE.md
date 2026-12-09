# Task 4 Note: Security review and performance

## What I did and why

**Security.** I ran OWASP ZAP so that I fixed real problems instead of guessing. The first scan found three things: CORS open to every origin, missing security headers, and the PHP version shown in the `X-Powered-By` header. I fixed all three (CORS origins come from `.env`, a global `SecurityHeaders` middleware, header removed). I also tested mass assignment and SQL injection by hand, and both were already blocked. A small bug in the register response (`is_active` shown wrongly) was fixed too. The final authenticated ZAP active scan sent 1118 requests and reported no alerts.

**Performance.** The query log showed the ticket listing has no N+1 queries and spends only a few milliseconds in the database, so I did not invent a fix for it. I added indexes on the date columns used by filters, replaced `whereDate()` with range filters so those indexes can be used, and turned on OPcache for the dev server (it was off in CLI mode). With 1013 tickets, a single-user JMeter test went from a median of 186 ms and average of 231 ms to a median of 113 ms and average of 177 ms.

## Honest limits

- The new indexes did not change the query plan or timing at this data size. The speed-up in the numbers comes from OPcache.
- 10% of requests are still around 300 ms or slower on the dev server. I did not test a production web server.
- ZAP scanned GET requests only. POST bodies (register, create ticket) were tested by hand.

## Where to look

- `docs/SECURITY-REVIEW.md`: findings, fixes, scan result, limits
- `docs/PERFORMANCE-REPORT.md`: before and after numbers
- `README.md`: Task 4 section and how to reproduce
- `performance/`: JMeter test plans
