# Notes for the frontend

Every reply is `{ success, data }` or `{ success: false, error }`.
For POST, PUT and DELETE: first GET /api/csrf-token, then send data.csrfToken in the X-CSRF-Token header.

## Briefings (admin login needed)
- GET /api/admin/briefings: list, with `registered` counts
- POST /api/admin/briefings and PUT /api/admin/briefings/:id
  Body: title, description, venue, starts_at (YYYY-MM-DDTHH:MM, Malaysia time), capacity
- DELETE /api/admin/briefings/:id: refused if anyone has registered

## Home page counts (public)
- GET /api/stats: updates, activeDisruptions, guides

## Already built
- Log out: POST /api/auth/logout
- Export (admin): GET /api/admin/export.csv?type=feedback or type=registrations
