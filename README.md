# Worklane — Employee & Task Management

A complete React frontend and Express REST API based on the supplied machine coding brief. Both roles use the same frontend. The backend derives `type: admin | employee` from the database after verifying a JWT; client-supplied types and user IDs never grant permissions.

## Structure

```text
frontend/src/
  App.jsx                  Router and authentication provider only
  routes/                  URL definitions and admin/employee route guards
  pages/                   Login, dashboard, employees and task screens
  layouts/                 Shared authenticated workspace layout
  components/
    common/                Buttons, avatars, badges, dialogs and pagination
    layout/                Sidebar, header, footer and workspace dialogs
    dashboard/             Dashboard overview and trend chart
    employees/             Employee form
    tasks/                 Task list, form and details with Update status button
    tables/                Shared directory controls and table rendering
  context/                 Authentication and workspace providers
  hooks/                   Workspace fetching, filters and UI state
  services/                API client
  constants/               Task statuses and avatar colors
  utils/                   Formatting helpers
  styles/                  Global and application styles
backend/src/
  app.js                   Express setup and middleware registration
  server.js                Database connection and server startup
  routes/                  Auth, employees, tasks, dashboard and route registry
  controllers/             Endpoint request handlers
  middleware/              Authentication, admin checks and error handling
  repositories/            Shared SQL projections
  utils/                   Validation and pagination helpers
  db.js                    MySQL/SQLite query and transaction adapter
backend/scripts/           Database initialization, seeds and local startup
backend/test/              API integration tests
```

Frontend URLs are `/login`, `/admin/dashboard`, `/admin/employees`, `/admin/tasks`, and `/employee/tasks`. Admin/employee guards protect direct navigation and refreshes. `routes/routeConfig.js` contains the URL and role mapping, and `routes/AppRoutes.jsx` renders it. API URLs remain unchanged; controllers and route declarations are now separate files.

## MySQL configured on this computer

For normal use, run **`start-project.cmd`** from the project folder. It reuses running servers, starts missing MySQL/API/frontend processes in separate Command Prompt windows, and verifies the frontend can reach `/api/health`. Keep those windows open while using the app. `start-backend.cmd` starts just the MySQL-backed API; `start-frontend.cmd` starts just the frontend. This avoids running only the frontend and getting a 503 at login.

MySQL 8.4 is initialized locally at `127.0.0.1:3306`; its database is `worklane`, and the username is `root`. The requested password is stored in the ignored `backend/.env`. The existing SQLite project records were copied to MySQL without changing the originals. No seed is necessary for this configured database.

Server data lives in `%LOCALAPPDATA%\Worklane\mysql-data`, outside OneDrive. Use `start-mysql.cmd` from the project folder if the server is stopped. Use `connect-mysql.cmd` to open the MySQL command line; it prompts for your password. Workbench uses the same host, port, username and password.

To use this MySQL database in the app, stop the demo backend with Ctrl+C, then run `npm run dev` in `backend`. Keep the frontend running in its own terminal. `npm run demo` intentionally continues to use SQLite.

The backend pins this local server's authentication public key through `DB_SERVER_PUBLIC_KEY` in `.env`. If moving the database to another machine, update this path to that server's trusted public key or configure verified TLS for its connection.

## Run the local demo in Windows Command Prompt

Open two Command Prompt windows. Keep both running while using the app.

First window (backend):

You can also run `start-demo-backend.cmd` from the project folder to start this backend. Keep that Command Prompt window open while using the frontend.

```bat
cd /d "C:\Users\HP\OneDrive\Desktop\work\task\admin\backend"
npm run demo
```

Second window (frontend):

```bat
cd /d "C:\Users\HP\OneDrive\Desktop\work\task\admin\frontend"
set "VITE_DEMO_MODE=true"
npm run dev
```

Open http://127.0.0.1:5173. Choose an admin or employee demo account and click Sign in. To stop the app, press Ctrl+C in each window. If npm asks `Terminate batch job (Y/N)?`, enter `Y`.

If Vite reports `Found another Vite dev process`, the frontend is already running in another terminal. Use its displayed URL, or stop that terminal with Ctrl+C before starting it again. Run npm commands inside `frontend` or `backend`; the parent `admin` folder has no package.json. No lock bypass is needed.

These commands use the explicit local SQLite demo. For the assessment's MySQL configuration, follow the MySQL setup section below and use `npm run dev` in the backend instead.

If `/api/auth/login` fails with 502/503 and the frontend terminal says `ECONNREFUSED 127.0.0.1:4000`, the frontend cannot connect to the backend. Start the backend using the first command above (or the launcher), and check `http://127.0.0.1:5173/api/health` returns `{"status":"ok"}`. For MySQL mode, fix any `.env` or database startup errors shown in the backend terminal. A running frontend alone cannot authenticate users.

## Requirements

- Node.js 24 LTS and npm.
- MySQL 8.0.16+ running locally (CHECK constraints are enforced on this version and later).
- Two terminal windows for development.

## MySQL setup (the assessment configuration)

1. In `backend`, run `npm ci`.
2. Copy `backend/.env.example` to `backend/.env`. In PowerShell, from the backend directory: `Copy-Item .env.example .env`.
3. Set the MySQL host, port, username, password and database name. Set a random JWT secret of at least 32 characters. To generate one: `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
4. Set `ADMIN_PASSWORD` and `EMPLOYEE_PASSWORD` to strong passwords of at least 10 characters. These are used only by the explicit seed command. Do not commit `.env`.
5. Run `npm run db:init` to create the database and tables, then `npm run seed`. The configured MySQL user needs database/table creation privileges for initialization. The schema is also provided in `backend/schema.sql` for manual import using MySQL Workbench.
6. Run `npm run dev` in `backend`. The API starts at `http://localhost:4000`.
7. In a second terminal, enter `frontend`, run `npm ci`, then `npm run dev`.
8. Open **http://127.0.0.1:5173**. Sign in with `ADMIN_EMAIL` (default `admin@worklane.co`) and your `ADMIN_PASSWORD`. Employees such as `olivia@worklane.co` use the seeded `EMPLOYEE_PASSWORD`.

The seed creates one administrator, 12 employees (10 active), 36 tasks, and an example comment. It skips a nonempty users table and never overwrites existing records. New employee passwords are set by the admin in the create form; employee profile edits can optionally reset the password.

## Immediate local preview (optional, separate from MySQL)

To try the interface without setting up a database, `cd backend`, run `npm ci`, then `npm run demo`. This explicitly selects SQLite, generates an ephemeral JWT secret, seeds a local `worklane.sqlite` file, and listens only on loopback. MySQL is still the default for normal startup.

In `frontend`, run `npm ci`, then copy `.env.example` to `.env.local` and set `VITE_DEMO_MODE=true` to show the demo account buttons. Run `npm run dev`.

| Role | Email | Local demo password |
| --- | --- | --- |
| Admin | admin@worklane.co | WorklaneDemo!2026 |
| Employee | olivia@worklane.co | WorklaneDemo!2026 |

Those credentials are **only for the explicit local demo**. Keep demo mode off for assessment MySQL setup and deployment. Restarting the demo invalidates old tokens. If you seeded the demo previously with other passwords, it preserves those passwords.

## Features and criteria

- **Authentication:** email/password login, bcrypt cost 12, expiring HS256 JWTs, protected current-user endpoint, active-account checks on every request, login rate limiting, sign out.
- **Admin:** live dashboard counts, task status distribution, due-date trends, recent tasks and task focus; paginated employee directory; employee create/edit/deactivate; task create/edit/assign/delete.
- **Employee:** only own assignments returned by the API; search/filter/pagination; own-task details and status updates. Select a new status, then click **Update status** to save it. Closing the task without clicking the button discards the selection. This explicit save flow also applies to admin task details. No admin endpoints are available to employees.
- **Employees:** name, unique email, phone, department and account status; name/email search and status filtering.
- Inactive employees have a direct **Activate** action. Status-only changes use a dedicated PATCH request, and the table applies the confirmed response immediately. Employee lists do not wait for dashboard requests; obsolete list requests are canceled when filters change.
- **Tasks:** title, description, active assignee, due date, Low/Medium/High priority, Pending/In Progress/Completed status; search, status/priority filters, newest/due-date/priority sorting.
- **Data integrity:** parameterized SQL, foreign keys, unique email, indexes, transactions for related writes, server validation, consistent error messages and no returned password hashes.
- **Interface:** responsive login/dashboard/directory/tasks screens, reusable form/table/dialog components, native form validation, loading/error/empty/success states, accessible modal focus behavior, and current-page CSV export for admins.

## Verification

```text
cd backend
npm test

cd ../frontend
npm run lint
npm run build
```

API integration tests use an isolated in-memory SQLite database and real HTTP requests. They cover authentication, inactive accounts, protected roles, cross-employee read/update/comment denial, task/employee CRUD, duplicate email, invalid assignments, filtering, pagination, date validation, deletion cascade, and dashboard consistency. MySQL uses the same parameterized repository functions and a separate supplied schema; run the MySQL setup above to validate against your actual server.

## API and deployment

See [backend/API.md](backend/API.md) for routes, authorization, bodies and response examples. API URL defaults to `/api`; Vite proxies it to port 4000 during development. For another backend host, set `VITE_API_URL` in the frontend environment and set `FRONTEND_ORIGIN` in the backend. Build the frontend with `npm run build`, serve `frontend/dist`, and proxy `/api` to the backend using HTTPS in deployment. Restart Vite after changing frontend environment variables. Use `npm start` for the API.

## Decisions and limitations

- Task conversations and comment controls are removed from both role interfaces. Existing comments and the comment API remain available for compatibility; the interface no longer displays or sends them.

- Employee deletion is soft deactivation; old tasks/comments remain. Inactive users cannot log in or receive new assignments. Existing tasks may retain an inactive assignee until an admin reassigns them.
- Task deletion permanently deletes associated comments, after an explicit UI confirmation.
- JWTs live in tab-scoped `sessionStorage`, never in URLs. Sign out removes the token; there is no server token denylist, so previously copied tokens remain valid until expiration. A deactivated account is immediately blocked, including existing tokens. Password resets do not revoke existing tokens.
- Public registration is not available. The initial admin is provisioned by the seed command; employee accounts are created by admins. Password recovery, email delivery, refresh tokens, and department administration are not implemented. Notifications provide navigation rather than a separate real-time notification service.
- The dashboard trend groups current task records by due date; it is not a historical status-change audit. The optional audit-log challenge is not implemented. CSV exports the current visible page.
- Local demo and integration tests use SQLite for convenient verification. Assessment/normal application startup uses MySQL. Do not use local demo credentials for a real deployment.

No credentials or API secrets are committed. `.env.example` files contain placeholders; known demo credentials are confined to the explicit local demo command.
#   t a s k - f u l l s t a c k  
 
#   t a s k - f u l l s t a c k  
 