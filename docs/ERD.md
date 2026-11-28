# Brew & Bean Support Ticketing: Data Model (ERD)

```mermaid
erDiagram
    USERS ||--o{ TICKETS : "submits (customer_id)"
    USERS |o--o{ TICKETS : "is assigned (assigned_agent_id)"
    SLA_RULES |o--o{ TICKETS : "governs (sla_rule_id)"
    TICKETS ||--o{ TICKET_REPLIES : "has"
    USERS ||--o{ TICKET_REPLIES : "writes"

    USERS {
        bigint id PK
        string name
        string email UK
        string password "hashed"
        string role "customer | agent | admin"
        boolean is_active
        timestamp created_at
    }
    SLA_RULES {
        bigint id PK
        string priority UK "low | normal | high | urgent"
        int first_response_minutes
        int resolution_minutes
    }
    TICKETS {
        bigint id PK
        string reference UK "BB-XXXXXX"
        bigint customer_id FK
        bigint assigned_agent_id FK "nullable"
        bigint sla_rule_id FK "nullable"
        string subject
        text description
        string category
        string priority
        string status
        timestamp first_response_due_at
        timestamp resolution_due_at
        timestamp first_responded_at
        timestamp resolved_at
        timestamp deleted_at "soft delete"
    }
    TICKET_REPLIES {
        bigint id PK
        bigint ticket_id FK
        bigint user_id FK
        text body
        boolean is_internal "agent-only note"
    }
```

## Relationships and delete rules

| Relationship | Type | On delete | Why |
|---|---|---|---|
| users -> tickets (`customer_id`) | 1 : many, required | RESTRICT | A customer with tickets cannot be hard-deleted, so history is never orphaned |
| users -> tickets (`assigned_agent_id`) | 1 : many, optional | SET NULL | If an agent leaves, the ticket goes back to the unassigned queue |
| sla_rules -> tickets (`sla_rule_id`) | 1 : many, optional | SET NULL | A removed rule does not delete tickets |
| tickets -> ticket_replies | 1 : many, required | CASCADE | Replies have no meaning without their ticket |
| users -> ticket_replies | 1 : many, required | RESTRICT | Keeps the audit trail of who wrote what |

## Constraints

* `users.email` unique; `users.role` CHECK in (customer, agent, admin).
* `tickets.reference` unique; `status`, `priority`, `category` have CHECK constraints (PostgreSQL) **and** request validation.
* `sla_rules.priority` unique (one rule per priority); CHECK `resolution_minutes >= first_response_minutes`.
* Indexes: `tickets(status, priority)`, `tickets(customer_id, status)`, `tickets(assigned_agent_id)`, `ticket_replies(ticket_id, created_at)`, `users(role)`.
* Status flow: `open -> in_progress -> waiting_on_customer -> resolved -> closed` (customers can only close their own ticket).

## Design notes

* **Role is a column on users**, not a separate roles table. Three fixed roles do not justify a pivot table yet; the CHECK constraint keeps it safe.
* **SLA due dates are stored on the ticket** (copied from the rule when created or when priority changes), so later edits to a rule do not silently change old tickets.
* **Soft deletes on tickets** so an accidental admin delete can be recovered.
