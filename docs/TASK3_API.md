# API additions for the agent dashboard (Task 3)

All of these keep the existing role rules: customers cannot use them, agents see unassigned tickets plus their own, admins see everything.

## `GET /api/tickets`: new filters

| Parameter | Values | Meaning |
|---|---|---|
| `status` | existing statuses, or `active` | `active` = open, in_progress and waiting_on_customer |
| `created_from` | `YYYY-MM-DD` | tickets created on or after this date |
| `created_to` | `YYYY-MM-DD`, not before `created_from` | tickets created on or before this date |
| `overdue` | `1` / `0` | only active tickets past an SLA deadline |

A ticket is **overdue** when it is still active and either (a) no public staff reply has been sent and the first-reply deadline has passed, or (b) the resolution deadline has passed. Invalid dates or a reversed range return 422 with a message per field.

## `GET /api/analytics/summary?days=30`

Roles: agent, admin. `days` is one of 7, 14, 30, 90 (default 30). Numbers cover tickets created in that period.

```json
{
  "data": {
    "range_days": 30,
    "total": 12,
    "active": 8,
    "overdue": 3,
    "resolved": 4,
    "avg_resolution_hours": 20.0,
    "by_priority": { "low": 3, "normal": 4, "high": 3, "urgent": 2 },
    "by_status": { "open": 5, "in_progress": 3, "waiting_on_customer": 0, "resolved": 2, "closed": 2 },
    "volume": [ { "date": "2026-11-04", "count": 0 }, "... one entry per day, including empty days" ]
  }
}
```

`avg_resolution_hours` is the average of (resolved_at minus created_at) over tickets that have been resolved or closed, and is `null` when there are none.
