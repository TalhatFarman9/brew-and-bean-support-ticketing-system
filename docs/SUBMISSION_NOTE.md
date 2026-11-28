# Task 1 note: what I did and why

**What I built.** A Laravel REST API (PostgreSQL, Sanctum tokens) for the Brew & Bean support desk. It covers the schema for users, tickets, ticket replies and SLA rules; migrations and seeders with realistic coffee-shop tickets (wrong grind, double charge, cracked frother, late delivery); ticket CRUD and replies with validation; and role-based access for customer, agent and admin. Tests are written with PHPUnit and a Postman collection is included.

**Key decisions and why.**
* *Two layers of access control.* A small `role:` middleware decides which roles may reach an endpoint (401 vs 403), and a `TicketPolicy` decides which rows each user may see or change. A customer can never read another customer's ticket even though both are "customers".
* *Role-aware validation.* Each role can only send the fields it may change (customers edit text, agents change status/priority, admins assign). Other fields get a clear 422 instead of being silently ignored.
* *Safe by default.* `role` and `is_active` are not mass-assignable, public registration always creates a customer, tokens expire after 12 hours, login is rate-limited, and API errors always come back as consistent JSON.
* *SLA in the foundation.* Due dates are stored on each ticket and recalculated when priority changes, so the dashboard and SLA features in later tasks can build on real data.
* *Internal notes.* Agents can leave notes customers never see; only a public staff reply counts as the first response.

**What I would improve next.** Email notifications on new replies, attachments, SLA business-hours calendars, and an audit log of status changes.
