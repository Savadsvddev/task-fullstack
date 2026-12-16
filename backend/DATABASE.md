# MySQL schema and seeding

The assessment schema is [schema.sql](schema.sql). It creates `worklane` and the `users`, `employees`, `tasks`, and `task_comments` tables. It is a structure-only SQL deliverable: no credentials, hashes, or real records are included.

## Relationships

```mermaid
erDiagram
  users ||--o| employees : "employee profile"
  employees ||--o{ tasks : "assigned work"
  tasks ||--o{ task_comments : "comments"
  users ||--o{ task_comments : "author"
```

| Table | Key fields | Relationships and constraints |
| --- | --- | --- |
| `users` | `id`, `name`, `email`, `password_hash`, `type`, `status`, `created_at` | Unique email. Type is admin/employee. Status is Active/Inactive. |
| `employees` | `id`, `user_id`, `phone`, `department` | One profile per user. Name/email/status/creation date come from `users`. |
| `tasks` | `id`, `title`, `description`, `employee_id`, `priority`, `status`, `due_date`, `created_at` | Assignee references an employee. Priority/status use CHECK constraints. |
| `task_comments` | `id`, `task_id`, `user_id`, `comment`, `created_at` | References a task and author. Task deletion cascades comments. |

All tables use InnoDB. Foreign keys prevent orphan records, and checks reject unsupported roles/statuses/priorities. The controllers additionally validate inputs and reject new assignments to inactive employees; that cross-table business rule is enforced in a transaction rather than a CHECK constraint.

The schema indexes unique email, the one-to-one employee user link, user type/status, task assignee/status, task due date/status, and comment task/id. MySQL also provides indexes needed by foreign keys. Queries use bound values. Contains searches use `LIKE '%search%'`; ordinary B-tree indexes do not accelerate arbitrary substring matching.

## Recommended initialization

Configure `backend/.env`, start MySQL Server, and run from `backend`:

```bat
npm ci
npm run db:init
npm run seed
```

`db:init` honors `DB_NAME`, validates its identifier, and creates missing tables. Manual CMD import uses the fixed `worklane` name in the SQL file:

```bat
mysql -h 127.0.0.1 -P 3306 -u root -p < schema.sql
```

For Workbench, open the file through **File -> Open SQL Script**, execute the complete script, and refresh Schemas. Inspect it with:

```sql
USE worklane;
SHOW TABLES;
SHOW CREATE TABLE users;
SHOW CREATE TABLE employees;
SHOW CREATE TABLE tasks;
SHOW CREATE TABLE task_comments;
SHOW INDEX FROM tasks;
```

No DROP or TRUNCATE statements appear in the submission schema. `CREATE IF NOT EXISTS` preserves existing tables and records, but does not migrate or add constraints/indexes to tables already present. Use a separate database when validating a fresh installation. Do not delete or rebuild an existing application database just to apply this file.

## Seed configuration and behavior

Set these in `.env` before seeding an empty database:

```env
ADMIN_NAME=Your Admin Name
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-strong-admin-password
EMPLOYEE_PASSWORD=replace-with-a-strong-employee-password
```

Replace both password placeholders with values of at least 10 characters. Run:

```bat
npm run seed
```

The command creates one admin, 12 sample employees (10 active), 36 tasks, and one comment in a transaction. Admin/employee passwords are hashed with bcrypt cost 12. On a nonempty `users` table, it skips safely before requiring seed passwords. It never overwrites an account or appends sample data to a used database.

After the first seed, sign in using the configured admin email and password. Changing the seed environment variables or running the command again does not update that saved account. Employee creation and optional password updates are available to authenticated admins through the app/API.

## Optional preview and tests

[schema.sqlite.sql](schema.sqlite.sql) is a separate equivalent schema for the explicitly selected SQLite demo and in-memory tests. The normal API uses MySQL. Keeping the schemas separate avoids translating MySQL SQL through string substitutions.

Run the same API integration suite against real MySQL:

```bat
npm run test:mysql
```

This creates a uniquely named `worklane_test_...` database using `schema.sql`, runs the tests, and drops only that generated database. The configured application database is not changed. The MySQL account used for this test needs permission to create and drop databases.
