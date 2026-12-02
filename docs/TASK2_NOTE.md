# Task 2 note: what I did, what was hard, what I left out

**What I did.** I built a React customer portal (Vite, React Router, Axios, Tailwind) on top of the Task 1 API. Customers can register or sign in, submit a ticket (subject, description, category, priority), see their own tickets with status and "updated X ago", and open a ticket to see its replies and SLA deadlines. They can also reply to open tickets. Forms are checked in the browser first, and any error the server returns is shown under the right field.

**What was hard.** Keeping the browser checks and the server rules identical, so a customer never sees a rule in one place that does not exist in the other; I copied the limits from `StoreTicketRequest` and kept the server as the final authority. Loading states were the other tricky part: I wanted the ticket page to refresh after a reply without flashing "Loading" again. I also had to remember the API needs a category, which the brief did not mention, so the form includes it.

**What I tested.** By hand: empty form, too-short subject and description, invalid email and weak password on register, wrong password, a successful ticket, a reply, a closed ticket, and the phone and desktop layouts in the browser's device mode.

**What I left out.** Automated frontend tests, closing a ticket from the UI, file attachments, and live updates (the page refreshes when you act, not on its own). The login token is stored in `localStorage`, which is fine for this exercise but not what I would ship to production.
