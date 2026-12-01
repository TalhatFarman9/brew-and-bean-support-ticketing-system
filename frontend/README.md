# Brew & Bean Support: Customer Portal (Task 2)

A responsive React app where customers sign in, submit support tickets and track them.
It talks to the Laravel API in the parent folder (Task 1).

**Stack:** React, React Router, Axios, Tailwind CSS, Vite.

## What customers can do

* Register and sign in (token authentication; staff accounts are refused on this portal).
* **Submit a ticket** with subject, description, category and priority.
* **See their own tickets** with status, priority and "updated X ago", filter by status, page through results.
* **Open a ticket** to see its status, replies, who is handling it and the SLA deadlines (first reply and resolution; a "Running late" label appears if a deadline is missed).
* Reply to a ticket (not available once it is closed). Internal staff notes are never shown.

## Run it

You need Node.js 20+, and the Laravel API running (see the root README).

```bash
# 1. start the API (from the repository root)
php artisan serve                 # http://localhost:8000

# 2. start the portal
cd frontend
npm install
npm run dev                       # http://localhost:5173
```

The API address defaults to `http://localhost:8000/api`. To change it, copy `.env.example` to `.env` and edit `VITE_API_URL`.

Demo customer (from the seeders): `ayesha@example.com` / `password`.

## Validation

* **In the browser** (`src/validation.js`): empty, too short or invalid input is stopped before anything is sent, with plain-language messages next to the field. The first invalid field gets focus.
* **On the server** (Laravel `StoreTicketRequest`): the same rules are checked again, because anyone can call the API without this form. If the server rejects something (HTTP 422), its message is shown under the matching field.

| Field | Rule |
|---|---|
| Subject | required, 5 to 150 characters |
| Description | required, 20 to 5000 characters |
| Category | required, must be one of the listed categories |
| Priority | low, normal or high (urgent is set by staff) |
| Reply | required, 2 to 5000 characters |

Network problems, expired sessions (401), missing or forbidden tickets (404, 403) and rate limiting (429) also get friendly messages.

## Responsive design

Mobile-first Tailwind layout: single-column cards on phones, wider spacing on desktop, wrapping navigation, large tap targets, and form fields that stack on small screens. Checked in the browser's device mode on phone and desktop widths.

## Project structure

```
src/
  api.js               Axios instance, token handling, error messages
  validation.js        Client-side validation rules
  constants.js         Categories, priorities, status labels
  auth/                Auth context and provider
  components/          Field, Layout, ProtectedRoute, StatusBadge, SlaCard, ReplyForm
  pages/               Login, Register, Tickets, NewTicket, TicketDetail
  utils/format.js      Date helpers ("5 minutes ago")
```

## Known limits

* The login token is kept in `localStorage` for simplicity. A production app might prefer httpOnly cookies.
* No automated frontend tests yet; the UI was tested by hand (see the task note).
* Customers cannot yet close a ticket from the UI (the API supports it).
