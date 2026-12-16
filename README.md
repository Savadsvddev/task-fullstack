# Worklane - Employee and Task Management

React frontend and Express REST API with MySQL, JWT authentication, bcrypt password hashing, and admin/employee access. Both roles use one frontend. The backend reads the verified user's role and identity from the database on every protected request.

Repository: [Savadsvddev/task-fullstack](https://github.com/Savadsvddev/task-fullstack).

**Assessment status:** the core management and authorization features are implemented. Task comments are supported by the database and API, but their UI was removed at the user's request. This is a remaining difference from the PDF's required task details/comments screen. See [the requirement review](ASSESSMENT_REVIEW.md) for the full comparison.

## Requirements

- Node.js 24 LTS and npm.
- MySQL Server 8.0.16+ (8.4 is used for this project). Installing Workbench alone does not install or start the database server.
- Git and two terminal windows for the backend and frontend.

Use MySQL for the assessment. The separate SQLite demo is only a convenient local preview.

## Fresh installation with MySQL

These commands are for **Windows Command Prompt (CMD)**. Start MySQL Server before initializing the project.

### 1. Clone the repository and install packages

```bat
git clone https://github.com/Savadsvddev/task-fullstack.git
cd task-fullstack
npm --prefix backend ci
npm --prefix frontend ci
```

### 2. Configure the backend

```bat
cd backend
copy .env.example .env
```

Edit `backend/.env` before continuing:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port, default `4000` |
| `FRONTEND_ORIGIN` | Frontend origin, normally `http://127.0.0.1:5173` |
| `DB_DRIVER` | `mysql` for the assessment |
| `DB_HOST`, `DB_PORT` | MySQL host and port, normally `127.0.0.1:3306` |
| `DB_USER`, `DB_PASSWORD` | Your MySQL account and its installation password |
| `DB_NAME` | Database name, default `worklane` |
| `DB_LOCK_WAIT_TIMEOUT` | Maximum row-lock wait for write transactions, default `3` seconds (1-30) |
| `DB_SERVER_PUBLIC_KEY` | Optional absolute path to your MySQL server's trusted RSA public key |
| `JWT_SECRET` | A random secret of at least 32 characters |
| `ADMIN_NAME`, `ADMIN_EMAIL` | Initial administrator's display name and login email |
| `ADMIN_PASSWORD` | Initial administrator's password, at least 10 characters |
| `EMPLOYEE_PASSWORD` | Initial password for seeded sample employees, at least 10 characters |

Generate a JWT secret and paste its output into `JWT_SECRET`:

```bat
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

The example files contain placeholders. Replace them with your own values. Do not commit `.env`, database contents, or private keys. The MySQL password and application login passwords are separate credentials. For MySQL installations using `caching_sha2_password`, set `DB_SERVER_PUBLIC_KEY` to the trusted server public-key file if the driver requests it. See [database setup](backend/DATABASE.md) for details.

### 3. Initialize the database and seed data

Run these from `backend`:

```bat
npm run db:init
npm run seed
```

`db:init` creates the database and tables using [backend/schema.sql](backend/schema.sql). `seed` creates:

- One active admin using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env`.
- Twelve sample employees: ten active and two inactive.
- Thirty-six tasks with assignees, priorities, statuses, and due dates.
- One sample task comment, accessible through the comment API.

Employee examples include `olivia@worklane.co` and `phoenix@worklane.co`; their initial password is `EMPLOYEE_PASSWORD` from `.env`. Passwords are stored as bcrypt hashes.

The seed **skips a database that already contains users**. It does not reset passwords, overwrite records, or append another copy of the sample data. Changing `ADMIN_EMAIL` or `ADMIN_PASSWORD` later does not change an existing account. No public admin signup page is provided.

### 4. Start the backend

In the same backend terminal:

```bat
npm run dev
```

The API listens at `http://127.0.0.1:4000`. Keep this terminal open. Use `npm start` to run without watch mode.

### 5. Start the frontend

Open a second CMD window in the cloned project:

```bat
cd frontend
npm run dev
```

Open **http://127.0.0.1:5173/login**. Sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` used during the first seed. New employee accounts are created from **Employees -> Add employee**.

The frontend uses `/api` by default, and Vite proxies it to port 4000. For a different API host, copy `frontend/.env.example` to `.env.local`, set `VITE_API_URL` to that host's `/api` URL, and set the matching `FRONTEND_ORIGIN` in the backend. Restart the relevant server after environment changes.

## MySQL schema and manual import

[backend/schema.sql](backend/schema.sql) is the submission-ready MySQL schema, with all four tables, primary/foreign keys, unique email, role/status/priority checks, InnoDB storage, and indexes. It contains **no user data, passwords, or password hashes**.

The recommended import is `npm run db:init`; it honors the configured `DB_NAME`. For manual import from CMD inside `backend`, use:

```bat
mysql -h 127.0.0.1 -P 3306 -u root -p < schema.sql
```

Alternatively, open `schema.sql` in MySQL Workbench and execute the full script. The manual script creates/selects `worklane`. Then run `npm run seed` from `backend` to add sample data.

To inspect the database:

```sql
USE worklane;
SHOW TABLES;
DESCRIBE users;
SELECT id, name, email, type, status FROM users;
SELECT * FROM employees;
SELECT * FROM tasks;
```

`CREATE TABLE IF NOT EXISTS` preserves existing tables. It does not migrate old table definitions or add new indexes to tables that already exist. See [backend/DATABASE.md](backend/DATABASE.md) for the relationships, indexes, and import behavior.

## Features and role access

| Feature | Admin | Employee |
| --- | --- | --- |
| Login/logout and current-user session | Yes | Yes |
| Dashboard employee/task counts | Yes | No |
| Employee create/edit/activate/deactivate | Yes | No |
| Employee name/email search and status filtering | Yes | No |
| Task create/edit/assign/delete | Yes | No |
| Task list, search, filtering and pagination | All tasks | Own assigned tasks only |
| Task details and status changes | All tasks | Own assigned tasks only |
| Task comment API | All tasks | Own assigned tasks only |
| Task comments UI | Removed by request | Removed by request |

Task statuses are `Pending`, `In Progress`, and `Completed`. Priorities are `Low`, `Medium`, and `High`. Selecting a new task status only changes the form: click **Update status** to save it. Closing without clicking discards that selection.

Inactive employees cannot sign in or receive new task assignments. Their existing tasks and comments are preserved. A direct **Activate** action updates only account status. Employee lists load independently of dashboard requests, and obsolete filter requests are canceled.

## Token management

- Login checks the saved bcrypt password hash and issues an HS256 JWT valid for eight hours.
- `pages/LoginPage.jsx` saves the token as `worklane_token` in tab-scoped `sessionStorage`.
- `services/api.js` attaches it as `Authorization: Bearer <token>` on protected requests.
- `context/AuthContext.jsx` restores the session with `/api/auth/me` and removes the token on logout or a protected-request 401.
- Backend middleware verifies the signature/expiry and reloads the active account and role from MySQL. Task controllers additionally check ownership.
- There are no refresh tokens or token denylist. Logout clears this tab's token. A previously copied token remains usable until expiry unless the account is deactivated. Password changes do not revoke existing tokens.

## Folder structure and routes

```text
frontend/
  src/
    App.jsx                 Router and authentication provider
    routes/                 URL definitions and role guards
    pages/                  Login, dashboard, employee and task screens
    layouts/                Shared workspace layout
    components/             Common, layout, dashboard, employee and task UI
    context/                Auth and workspace providers
    hooks/                  Fetching, filters and mutation state
    services/               API client
    constants/              Task statuses and avatar colors
    utils/                  Formatting helpers
    styles/                 Global and application CSS
backend/
  src/
    app.js                  Express setup
    server.js               Database connection and server startup
    routes/                 Endpoint declarations
    controllers/            Request handlers and business rules
    middleware/             JWT, admin authorization and error handling
    repositories/           Shared SQL projections
    utils/                  Server validation and pagination
    db.js                   Query/transaction adapter
  scripts/                  Database init, seeds, local startup and MySQL tests
  test/                     API integration suite
  schema.sql                Canonical MySQL schema
  schema.sqlite.sql         Optional SQLite preview/test schema
  API.md                    Routes, requests, responses and status codes
  DATABASE.md               Schema relationships and import instructions
```

Frontend routes: `/login`, `/admin/dashboard`, `/admin/employees`, `/admin/tasks`, `/employee/tasks`. Direct navigation is checked by role guards. Backend permissions remain authoritative regardless of browser state.

## Verification

Run from the project root:

```bat
npm --prefix backend test
npm --prefix backend run test:mysql
npm --prefix frontend run lint
npm --prefix frontend run build
```

`npm test` uses isolated in-memory SQLite. `npm run test:mysql` runs the same API suite against an isolated MySQL database created from the submitted `schema.sql`, then removes that test database. It requires a running MySQL server, valid `.env` connection details, and permission to create/drop databases. It does **not** run against or modify the configured application database.

The suite covers missing/forged sessions, inactive logins, backend roles, cross-employee task access, comments ownership, CRUD, duplicate email, assignment rules, status-only activation, server validation, SQL filtering/pagination, deletion cascade, dashboard counts, and safe repeated seeding. It does not automate all browser interactions or all viewport sizes.

Build output is in `frontend/dist`. For deployment, serve that directory, proxy `/api` to the backend, and use HTTPS. The backend binds to loopback by default. API details are in [backend/API.md](backend/API.md).

## Optional local demo without MySQL

In the backend terminal:

```bat
cd backend
npm ci
npm run demo
```

In a separate frontend terminal:

```bat
cd frontend
npm ci
set "VITE_DEMO_MODE=true"
npm run dev
```

The explicit demo uses `backend/worklane.sqlite` and creates sample accounts only if that database is empty:

| Role | Email | Local demo password |
| --- | --- | --- |
| Admin | `admin@worklane.co` | `WorklaneDemo!2026` |
| Employee | `olivia@worklane.co` | `WorklaneDemo!2026` |

These known credentials are for the local demo only. Existing database accounts are not overwritten. `npm run demo` always selects SQLite, even if `.env` selects MySQL. Do not use this mode or these credentials for the MySQL assessment setup or deployment.

`npm run local` opens the separate persistent `worklane.local.sqlite` database without seeding it. It is intended for previously provisioned local accounts, not a fresh install. Its generated token secret is kept in the ignored `.local-secret` file if `.env` does not supply one.

## Windows launchers for an already configured machine

- `start-project.cmd`: checks MySQL, API and frontend, opens missing services in separate CMD windows, and verifies the frontend proxy.
- `start-backend.cmd`: runs the MySQL-backed API.
- `start-frontend.cmd`: runs Vite.
- `start-demo-backend.cmd`: starts the separate SQLite demo API.
- `connect-mysql.cmd`: opens the MySQL command line and prompts for the password.
- `start-mysql.cmd`: starts the local MySQL 8.4 instance at `%LOCALAPPDATA%\Worklane\mysql-data` if not already running.

The MySQL launchers expect binaries at `C:\Program Files\MySQL\MySQL Server 8.4`. They do not install MySQL or initialize a new data directory. On a fresh machine, use the setup steps above and your installed MySQL service, or adjust the launchers to your installation.

Keep service windows open while using the app. Stop each with Ctrl+C and answer `Y` if CMD asks to terminate the batch job. The parent repository folder has no `package.json`; run package commands inside the correct folder or use `npm --prefix` as shown above.

## Troubleshooting

- **Login returns 502/503:** open `http://127.0.0.1:5173/api/health`. If it fails and Vite reports `ECONNREFUSED 127.0.0.1:4000`, start the backend and read its startup errors. A running frontend alone cannot authenticate users.
- **Login returns 401 after changing `.env.example`:** example files are not loaded. `.env` supplies configuration, and existing credentials are read from the database. Reseeding does not replace them.
- **Another Vite process/port in use:** use the existing frontend URL or stop its terminal before restarting. No lock bypass is needed.
- **MySQL public-key error:** set `DB_SERVER_PUBLIC_KEY` to the trusted `public_key.pem` generated by your own server. The project does not enable unverified public-key retrieval.
- **Employee edits are slow:** pending transactions in a MySQL CMD/Workbench session can hold row locks. Finish the transaction in that same session: use `COMMIT` if its changes are intended, or `ROLLBACK` to discard them. Account activation has a dedicated update path that avoids rewriting profile data.
- **Task creation waits or returns a transaction conflict:** task assignment must lock/check the active employee and satisfy its foreign key. Another SQL session can block this by leaving employee edits uncommitted. Finish that transaction in its original window, then retry. Write transactions now stop waiting after `DB_LOCK_WAIT_TIMEOUT` seconds (default 3), roll back, and return a clear HTTP 409 instead of waiting for MySQL's usual long timeout and returning a generic 500. The app does not commit or discard changes owned by another SQL session.
- **`mysql` is not recognized:** add your MySQL `bin` directory to PATH or invoke its `mysql.exe` using the full installation path.

## Decisions and remaining limitations

- Required task comments UI is absent by request, although authorized comment endpoints and storage remain. This is the known base-assessment gap.
- Public registration is absent. Admin provisioning uses the seed command, and admins create employee accounts.
- Employee deletion is soft deactivation. Task deletion permanently removes the task and cascades its comments after UI confirmation.
- The user role column is named `type`, and task assignment is named `employee_id`. These implement the same relationships as the brief's suggested `role` and `assigned_to` names. Employee name/email/status/creation date live in the linked user record.
- There is no historical task-change audit log. Dashboard trends group current tasks by due date. Audit logging is an optional challenge in the brief.
- Sorting by due date/priority, transactions and API integration tests are included. CSV export covers the currently displayed page.
- Password recovery, email delivery, refresh tokens and department administration are not implemented.
- Real credentials, JWT secrets, data files, node_modules and build output are excluded from Git. The schema is structure-only, and example configurations use placeholders.
