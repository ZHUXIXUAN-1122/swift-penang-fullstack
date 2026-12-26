# Notes for the frontend

Every reply is `{ success, data }` or `{ success: false, error }`.
For POST, PUT and DELETE: first GET /api/csrf-token, then send data.csrfToken in the X-CSRF-Token header.

## Briefings (admin login needed)
- GET /api/admin/briefings: list, with `registered` counts
- POST /api/admin/briefings and PUT /api/admin/briefings/:id
  Body: title, description, venue, starts_at (YYYY-MM-DDTHH:MM, Malaysia time), capacity
- DELETE /api/admin/briefings/:id: refused if anyone has registered

## Task board (admin login needed)
- GET /api/admin/tasks: list, with the `briefing` title
- POST /api/admin/tasks and PUT /api/admin/tasks/:id
  Body: briefing_id, title, type (task or logistics), status (To Do, In Progress, Done),
  assignee (optional), due_date (optional, YYYY-MM-DD)
- DELETE /api/admin/tasks/:id
- Every task belongs to a briefing: fill the picker from GET /api/admin/briefings

## Home page counts (public)
- GET /api/stats: updates, activeDisruptions, guides

## Already built
- Log out: POST /api/auth/logout
- Export (admin): GET /api/admin/export.csv?type=feedback or type=registrations

## Check-in (admin)
- POST /api/admin/checkin with `code` from the QR pass
