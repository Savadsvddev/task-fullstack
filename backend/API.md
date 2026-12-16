# Worklane API

Base URL: `http://localhost:4000/api`. JSON requests and responses. Except health and login, send `Authorization: Bearer <token>`. The server reads role and employee identity from the database, not request bodies or browser state.

| Method | Route | Access | Behavior |
| --- | --- | --- | --- |
| GET | /health | Public | Health check |
| POST | /auth/login | Public | Validate credentials; return token + safe user |
| GET | /auth/me | Signed in | Current user and verified `type` |
| POST | /auth/logout | Signed in | 204; frontend clears token |
| GET | /employees | Admin | Paginated name/email search and status filter |
| POST | /employees | Admin | Create employee and user in a transaction |
| PUT | /employees/:id | Admin | Update employee; optional password reset |
| PATCH | /employees/:id/status | Admin | Change Active/Inactive status only; preserve password and profile |
| DELETE | /employees/:id | Admin | Deactivate employee; preserve history |
| GET | /tasks | Signed in | Admin: all tasks; employee: own tasks only |
| POST | /tasks | Admin | Create task assigned to active employee |
| GET | /tasks/:id | Admin / owner | Task and ordered comments |
| PUT | /tasks/:id | Admin | Edit task; validate new assignee |
| PATCH | /tasks/:id/status | Admin / owner | Update permitted task status |
| DELETE | /tasks/:id | Admin | Delete task and its comments |
| POST | /tasks/:id/comments | Admin / owner | Add comment as authenticated user |
| GET | /dashboard | Admin | Employee counts, task status counts, due-date trend, latest comments |

## Login

```json
{"email":"admin@worklane.co","password":"your-configured-password"}
```

Example response (200):

```json
{"token":"<signed-jwt>","user":{"id":1,"name":"Alex Morgan","email":"admin@worklane.co","type":"admin","status":"Active","employee_id":null}}
```

## Employees

`GET /employees?page=1&limit=8&search=olivia&status=Active`

Creation body (`POST`, 201):

```json
{"name":"New Employee","email":"new@example.com","phone":"+1 555 0100","department":"Engineering","status":"Active","password":"a-strong-initial-password"}
```

Update uses the same body; omit `password` or send an empty string to preserve it. Names are 1–120 characters, email max 190 and unique, phone max 40 (optional), department 1–80, password 10–128. `type` is always employee when created through this endpoint; extra `type`/`user_id` values are ignored.

For fast activation, `PATCH /employees/:id/status` accepts `{"status":"Active"}` or `{"status":"Inactive"}` and returns the saved employee record. It does not run password hashing or rewrite profile fields. The frontend's **Activate** button and status-only employee edits use this endpoint.

## Tasks

`GET /tasks?page=1&limit=8&search=design&status=In%20Progress&priority=High&sort=due`

Optional `sort` is `newest` (default), `due`, or `priority`. Status/priority values are case-sensitive. Pagination `page` and `limit` must be positive integers; limit is capped at 100. Pagination and filtering happen in SQL. Employees receive a count and results scoped to their identity regardless of any extra supplied query parameters.

Create (`POST`, 201) or edit (`PUT`, 200) body:

```json
{"title":"Build onboarding flow","description":"Prepare the new employee journey.","employee_id":1,"priority":"High","status":"Pending","due_date":"2027-01-20"}
```

Titles: 1–180 characters, description: up to 10,000 (optional), due date: real YYYY-MM-DD date. New assignments require active employees. Status: `Pending`, `In Progress`, `Completed`. Priority: `Low`, `Medium`, `High`.

Status body: `{"status":"Completed"}`. Comment body: `{"comment":"Ready for review."}` (1–2,000 characters). Employees cannot edit task title, assignment, description, priority or dates. Accessing another employee’s task returns 404 for read, status and comment operations.

Paginated response example (200):

```json
{"items":[{"id":1,"title":"Build onboarding flow","description":"Prepare the new employee journey.","employee_id":1,"employee_name":"Olivia Rhye","employee_email":"olivia@worklane.co","department":"Design","priority":"High","status":"Pending","due_date":"2027-01-20","created_at":"2026-12-16 06:00:00"}],"total":1,"page":1,"limit":8}
```

Task detail adds `comments: [{"id":1,"comment":"Ready for review.","author":"Olivia Rhye","created_at":"2026-12-16 06:10:00"}]`. Creation/update endpoints return the saved record. Successful deletions and logout return 204 with no body.

## Errors

All API errors are JSON: `{"message":"A useful explanation."}`. Typical codes: 400 invalid input, 401 missing/invalid session or credentials, 403 admin required, 404 task/employee missing or task not owned, 409 duplicate email or database write-lock conflict, 413 oversized request, 429 login rate limit, 500 unexpected internal error. Password hashes and stack traces are never returned. Login allows 40 attempts per IP per 15 minutes. Tokens expire in eight hours.

Write transactions wait at most `DB_LOCK_WAIT_TIMEOUT` seconds for MySQL row locks (default 3). A lock timeout or deadlock rolls back the operation and returns 409 with an explanation. No successful task response is sent before its transaction commits. If an external MySQL session has pending employee changes, finish that session's transaction and retry the task request. Foreign keys and active-assignee validation remain enabled.
