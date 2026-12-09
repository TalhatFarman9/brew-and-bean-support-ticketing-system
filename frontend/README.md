# Brew & Bean Support: Web App (customer portal and agent dashboard)

A responsive React app for the Laravel API in the parent folder. It has two sides, chosen by the role of whoever signs in:

* **Customers** (Task 2): submit tickets, follow them, reply.
* **Agents and admins** (Task 3): an inbox, a ticket workspace and an analytics page.

**Stack:** React, React Router, Redux Toolkit, Axios, Chart.js (react-chartjs-2), Tailwind CSS, Vite.

## Run it

You need Node.js 20+, and the Laravel API running (see the root README).

```bash
# 1. start the API (from the repository root)
php artisan serve                 # http://localhost:8000

# 2. start the web app
cd frontend
npm install
npm run dev                       # http://localhost:5173
```

The API address defaults to `http://localhost:8000/api`. To change it, copy `.env.example` to `.env` and edit `VITE_API_URL`.

Demo accounts from the seeders (password for all: `password`):

| Role | Email | Lands on |
|---|---|---|
| customer | `ayesha@example.com` | My tickets |
| agent | `sana.agent@brewbean.test` | Agent inbox |
| admin | `admin@brewbean.test` | Agent inbox (sees every ticket) |

A customer who types an `/agent` address is sent back to their tickets, and staff who open `/tickets` are sent to the inbox. The API enforces the same roles, so this is convenience, not security.

## Agent dashboard (Task 3)

**Inbox** (`/agent/inbox`)

* Lists tickets that need work (open, in progress, waiting for the customer) with filters for **status**, **priority**, **created date range**, **overdue only** and a search box. Agents see unassigned tickets plus their own; admins see everything.
* Every row shows an SLA line such as "First reply due in 1h 20m" or "First reply overdue by 3h 5m". Overdue rows get a red border and background, rows close to their deadline get an amber one. The text always states the problem, so it does not rely on colour alone.
* The SLA countdown refreshes every 30 seconds without reloading the page.

**Ticket workspace** (`/agent/tickets/:id`)

* Customer details, their message, the SLA deadlines, and the whole conversation including internal notes.
* **Reply** to the customer or add an **internal note**; **change status and priority**; "Mark resolved" and "Assign to me" shortcuts (admins pick any agent from a list).

**Analytics** (`/agent/analytics`)

* Total tickets, active tickets, overdue tickets and **average resolution time**, for the last 7, 14, 30 or 90 days.
* Charts (Chart.js): ticket volume per day, tickets by priority, tickets by status.

## How the SLA logic works

The API stores two deadlines on each ticket (first reply and resolution), set from the SLA rule for its priority. The app (`src/utils/sla.js`) turns them into what an agent needs to see:

1. Until a staff member sends a public reply, the **first reply** deadline counts. After that, the **resolution** deadline counts.
2. Time left below 0 is **overdue**; under 25% of the ticket's time window is **warning**; otherwise **ok**.
3. Resolved and closed tickets are shown as done.

The API uses the same idea for the "overdue only" filter and the overdue count in analytics, so the list, the filter and the numbers agree. Simplification: the clock keeps running while a ticket waits for the customer.

## State management

Redux Toolkit holds the inbox (`store/inboxSlice.js`: filters, page, results, loading and error state) and the analytics page (`store/analyticsSlice.js`). Filters live in the store, so they are still there when an agent opens a ticket and comes back. Each request is aborted when a newer one starts, so a slow old answer can never overwrite a newer one. Sign-in state stays in a small React context, and single-ticket pages keep their data in component state.

## Validation

* **Browser** (`src/validation.js`, plus the reply forms): empty or invalid input is stopped before sending, with plain-language messages; the first invalid field gets focus. The date filter refuses a "to" date before the "from" date.
* **Server** (Laravel): the same rules are checked again, and its 422 messages are shown under the matching field.

## Responsive design

Mobile-first Tailwind layout. On desktop the agent dashboard has a dark sidebar; on phones it becomes a compact top bar. Filters stack into one column, ticket rows become cards, and charts resize with their container. Customer pages use single-column cards that widen on desktop.

## Project structure

```
src/
  api.js                 Axios instance, token handling, friendly error messages
  validation.js          Client-side validation rules
  constants.js           Categories, priorities, status labels
  store/                 Redux store, inbox slice, analytics slice
  auth/                  Sign-in context and provider
  hooks/useNow.js        Ticking clock for SLA countdowns
  utils/                 roles, SLA maths, date formatting
  components/            Layouts, route guard, badges, forms; components/agent/ for the workspace
  pages/                 Customer pages; pages/agent/ for Inbox, TicketWorkspace, Analytics
```

## Known limits

* The login token is kept in `localStorage` for simplicity. A production app might prefer httpOnly cookies.
* No automated frontend tests yet; the UI was tested by hand (see the task notes). The API has PHPUnit tests, including the new filters and analytics endpoint.
* Agents only see unassigned tickets and their own; there is no team-wide read-only view.
* Analytics are computed on request; for very large data sets they would need caching or pre-aggregation.
